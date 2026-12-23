import {
  REGIONS, REGION_ORDER, MODES, CROPS, RECIPES, BUILDINGS, MATERIALS, TOOLS,
  SPECIES, RESIDENTS, OPTIONAL_QUESTS, ACHIEVEMENTS, SHOP_MATERIALS, SMALL_STORIES,
} from '../content/world.js';
import { activeLeads, endingInvitationStatus, summitChecklist, allThreadsComplete } from '../sim/story.js';
import { plotPreview, canCook } from '../sim/agronomy.js';
import { achievementViews } from '../sim/achievements.js';
import { buildFilmEdit, validateEdit } from '../sim/film-model.js';
import { formatClock, weatherAt, nextSignalAbsolute, dayFromAbsolute, minuteFromAbsolute } from '../sim/clock.js';
import { generateValidatedCell } from '../sim/frontier.js';
import { onboardingHint } from '../sim/state.js';
import { icon, TOOL_ICON, TOOL_SHORT } from './icons.js';
import { isTouchLayout } from './touch.js';

export function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

const PANEL_TABS = [
  ['leads', 'Leads'],
  ['garden', 'Garden & bag'],
  ['home', 'Home & plans'],
  ['recipes', 'Kitchen'],
  ['field', 'Field guide'],
  ['tickets', 'Brass tickets'],
  ['film', 'Film room'],
  ['settings', 'Settings'],
];

const MAP_POS = {
  station: [48, 55], ward: [22, 68], canopy: [29, 26], lungworks: [58, 21],
  salt: [78, 39], orchard: [79, 20], engine: [72, 72],
  sound: [14, 44], northIce: [17, 8], southCoast: [85, 84],
};

const MAP_LINKS = [
  ['station', 'ward'], ['station', 'canopy'], ['station', 'lungworks'],
  ['ward', 'canopy'], ['ward', 'lungworks'], ['ward', 'salt'],
  ['canopy', 'lungworks'], ['canopy', 'orchard'], ['lungworks', 'salt'],
  ['salt', 'orchard'], ['salt', 'engine'], ['orchard', 'engine'],
  ['ward', 'sound'], ['ward', 'northIce'], ['ward', 'southCoast'],
];

export function journalTabs(state, active) {
  return `<button class="panel-tab tab-with-icon" data-qa="map" data-panel-action="open-map">${icon('map')} Map</button>` + PANEL_TABS.map(([id, label]) =>
    `<button class="panel-tab" role="tab" aria-selected="${active === id}" data-journal-tab="${id}">${label}</button>`,
  ).join('');
}

export function renderJournal(app, tab = 'leads') {
  const state = app.state;
  const content = {
    leads: renderLeads(state),
    garden: renderGarden(state),
    home: renderHome(state),
    recipes: renderRecipes(state),
    field: renderField(state),
    tickets: renderTickets(state),
    film: renderFilmTab(state),
    settings: renderSettings(state),
  }[tab] || renderLeads(state);
  return {
    kicker: `FIELD BOOK • ${formatClock(state.calendar.minute)}`,
    title: panelTitle(tab),
    tabs: journalTabs(state, tab),
    content,
    footer: `<span class="fact-stamp">${esc(state.home.name)} • ${esc(weatherAt(state).name)}</span><button class="btn btn-small" data-qa="back" data-panel-action="close">Return to the platform</button>`,
    tab,
  };
}

function panelTitle(tab) {
  return {
    leads: 'The route board', garden: 'What is growing', home: 'A house made of choices',
    recipes: 'The kitchen ledger', field: 'Field notes from the valley',
    tickets: 'A collection of little brass tickets', film: 'The living film',
    settings: 'How the valley meets you',
  }[tab] || 'Field book';
}

function renderLeads(state) {
  const leads = activeLeads(state);
  const invitation = endingInvitationStatus(state);
  const threadCards = leads.map((lead) => {
    if (lead.complete) {
      return `<div class="lead-card complete">
        <span class="lead-thread-mark" style="background:${lead.color}">${lead.thread.id}</span>
        <div><strong>${esc(lead.threadName)}</strong><small>All five observations are recorded.</small></div>
        <span class="lead-region">complete</span>
      </div>`;
    }
    const region = REGIONS[lead.scene.region];
    const canGo = state.world.unlocked.includes(lead.scene.region);
    return `<button class="lead-card ${lead.ready ? 'current' : ''}" data-lead-scene="${lead.scene.id}" data-travel-region="${lead.scene.region}">
      <span class="lead-thread-mark" style="background:${lead.color}">${lead.thread.id}</span>
      <div>
        <strong>${lead.scene.id} • ${esc(lead.scene.title)}</strong>
        <small>${esc(lead.scene.hint)}</small>
        ${lead.ready ? '' : `<span class="blocked">${esc(lead.reason)}</span>`}
      </div>
      <span class="lead-region">${esc(region?.name || lead.scene.region)}${canGo ? ' →' : ' • locked'}</span>
    </button>`;
  }).join('');

  const clueItems = [];
  if (state.plant.firstCause) clueItems.push(`First plant: ${state.plant.firstCause === 'cup' ? 'the cup' : 'the cleared gutter'} • day ${state.plant.day}`);
  if (state.station.gutterCleared) clueItems.push('Gutter flowing');
  if (state.station.kettleHeated) clueItems.push('Kettle warm');
  if (state.clues.liftedPin) clueItems.push('Painted-over lift pin');
  if (state.clues.drawings.length) clueItems.push(...state.clues.drawings.map((d) => `Drawing: ${d}`));
  if (state.clues.echoArch) clueItems.push('Salt echo: right arch');
  if (state.clues.invitation) clueItems.push('Unfinished brass invitation');
  if (state.invariant.turnoverWitnessed) clueItems.push('One-minute turnover witnessed');
  if (state.migration.outcome) clueItems.push(`Migration: ${state.migration.outcome.replace(/([A-Z])/g, ' $1')}`);
  if (state.orchard.disposition) clueItems.push(`Last Bell: ${state.orchard.disposition}`);
  if (state.engine.waterPolicy) clueItems.push(`Water policy: ${state.engine.waterPolicy}`);
  const recent = state.film.ledger.slice(-5).reverse().map((e) => {
    const label = e.type.replaceAll('_', ' ');
    return `<div class="route-item"><strong>${esc(label)}</strong>Day ${e.day} • ${formatClock(e.minute)} • ${esc(REGIONS[e.region]?.name || e.region)}</div>`;
  }).join('');

  return `<div class="journal-grid">
    <div>
      <section class="journal-section">
        <h3>The five living threads <small>${leads.filter((l) => l.complete).length}/5 complete</small></h3>
        ${threadCards}
      </section>
      <section class="journal-section">
        <h3>Recently written</h3>
        <div class="route-list">${recent || '<div class="route-item">Nothing has been stamped yet. Look around the platform.</div>'}</div>
      </section>
    </div>
    <div>
      <section class="journal-section">
        <div class="sketch-card">
          <span class="panel-kicker">A POSSIBLE NEXT ACTION</span>
          <h4>${invitation.ready ? 'The summit invitation is open' : 'The route home is still being made'}</h4>
          <p>${esc(leads.find((l) => !l.complete && l.ready)?.scene?.hint || invitation.reason)}</p>
          <div class="stamp-row" style="margin-top:12px">
            ${leads.filter((l) => !l.complete && l.ready).slice(0, 3).map((l) => `<span class="fact-stamp">${l.scene.id} ready</span>`).join('')}
          </div>
        </div>
      </section>
      <section class="journal-section">
        <h3>What the valley has shown</h3>
        <div class="stamp-row">${clueItems.map((c) => `<span class="fact-stamp">${esc(c)}</span>`).join('') || '<span class="fact-stamp">Only rain, so far</span>'}</div>
      </section>
      <section class="journal-section">
        <h3>Small skills <small>practiced by doing</small></h3>
        <div class="progress-list">
          ${Object.entries(state.skills).map(([id, skill]) => `<div class="progress-item ${skill.level > 1 ? 'done' : ''}"><span class="num">${skill.level}</span><span>${esc(id[0].toUpperCase() + id.slice(1))}</span><small>${skill.points} useful actions</small></div>`).join('')}
        </div>
      </section>
    </div>
  </div>`;
}

function renderGarden(state) {
  const previews = state.plots.map((p) => plotPreview(state, p.id));
  const selected = state.inventory.selectedSeed || Object.keys(state.inventory.seeds).find((k) => state.inventory.seeds[k] > 0) || 'pocket_bean';
  const seedButtons = Object.entries(state.inventory.seeds).map(([id, count]) =>
    `<button class="seed-btn ${selected === id ? 'selected' : ''}" data-select-seed="${id}">
      <strong>${esc(CROPS[id]?.name || id)}</strong>${count} in packet • ${CROPS[id]?.targetHours}h
    </button>`,
  ).join('');
  const rows = state.plots.map((p, i) => {
    const v = previews[i];
    const moisture = Math.round(v.moisture * 100);
    const fit = v.fit == null ? '' : `<span class="tag ${v.fit > 0.9 ? '' : 'warn'}">${v.fit > 0.9 ? 'in band' : 'needs care'}</span>`;
    return `<tr class="${selected && p.unlocked ? '' : 'selected'}">
      <td data-label="Square"><span class="plot-swatch" style="background:${p.plant ? '#36776b' : '#936444'}">${i + 1}</span></td>
      <td data-label="Plant & stage"><strong>${esc(v.cropName)}</strong><br><span class="tag">${esc(v.stage)}</span>${p.heat ? '<span class="tag">warm</span>' : ''}${fit}</td>
      <td data-label="Moisture → next hour">${p.unlocked ? `<span class="moisture-bar"><i style="width:${moisture}%"></i></span>${moisture}%` : 'locked'}</td>
      <td data-label="Growth">${p.unlocked ? `${Math.round(v.growth * 100)}%` : '—'}</td>
      <td data-label="Nutrient">${p.unlocked ? `${Math.round(v.nutrients * 100)}%` : '—'}</td>
      <td data-label="Care">${p.unlocked ? `<button class="btn btn-small" data-plot-action="${v.state === 'ripe' ? 'harvest' : p.plant ? 'water' : 'plant'}" data-plot-id="${p.id}">${v.state === 'ripe' ? 'Harvest' : p.plant ? 'Water' : 'Plant'}</button>` : '—'}</td>
    </tr>`;
  }).join('');
  const inventory = Object.entries(state.inventory.ingredients).filter(([, n]) => n > 0).map(([id, n]) => `<span class="fact-stamp">${esc(CROPS[id]?.name || id)} × ${n}</span>`).join('') || '<span class="fact-stamp">No harvested ingredients yet</span>';
  const meals = Object.entries(state.inventory.meals).filter(([, n]) => n > 0).map(([id, n]) => `<span class="fact-stamp">${esc(RECIPES[id]?.name || id)} × ${n}</span>`).join('') || '<span class="fact-stamp">Nothing cooked yet</span>';
  return `<div class="journal-grid">
    <div>
      <section class="journal-section">
        <h3>Garden squares <small>1.25 m each • next-hour moisture preview</small></h3>
        <table class="garden-table">
          <thead><tr><th>#</th><th>Plant & stage</th><th>Moisture → next hour</th><th>Growth</th><th>Nutrient</th><th>Care</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
        <p class="field-note" style="margin-top:12px">${esc(state.plots.slice(0, 4).map((p, i) => `Square ${i + 1}: ${p.plant ? CROPS[p.plant.cropId].look : 'furrowed and open'}.`).join(' '))}</p>
      </section>
      <section class="journal-section">
        <h3>Ingredients in dry storage <small>${Object.values(state.inventory.dryStorage).filter((n) => n > 0).length}/10 varieties for a brass ticket</small></h3>
        <div class="stamp-row">${inventory}</div>
      </section>
      <section class="journal-section">
        <h3>Cooked dishes</h3>
        <div class="stamp-row">${meals}</div>
      </section>
      <section class="journal-section">
        <h3>Graft bench <small>two parents • two distinct inherited traits</small></h3>
        ${(() => {
          const have = Object.entries(state.inventory.ingredients).filter(([, n]) => n > 0).map(([id]) => id);
          if (have.length < 2) return '<div class="route-item">Harvest two different specimens to open the graft bench. No crop ever crosses with the Last Bell.</div>';
          return `<div class="form-row">
            <div class="form-field"><label for="graft-a">First specimen</label><select id="graft-a">${have.map((id) => `<option value="${id}">${esc(CROPS[id]?.name || id)}</option>`).join('')}</select></div>
            <div class="form-field"><label for="graft-b">Second specimen</label><select id="graft-b">${have.slice(1).concat(have.slice(0, 1)).map((id) => `<option value="${id}">${esc(CROPS[id]?.name || id)}</option>`).join('')}</select></div>
          </div>
          <button class="btn btn-small" data-panel-action="graft">Join a stable graft</button>
          <p class="field-note" style="margin-top:8px">Preview: one salinity, bloom-time or fiber trait may carry from each parent. Repeated improvements cap at the two-trait budget; a second cycle stabilises it.</p>`;
        })()}
      </section>
    </div>
    <div>
      <section class="journal-section">
        <div class="sketch-card">
          <span class="panel-kicker">THE DRY SEED DRAWER</span>
          <h4>${esc(CROPS[selected]?.name || 'Choose a seed')}</h4>
          <p>${esc(CROPS[selected]?.look || '')} Water band ${CROPS[selected]?.water?.join('–')}, prefers ${CROPS[selected]?.light}. Base yield ${CROPS[selected]?.yield}.</p>
        </div>
        <div class="seed-grid">${seedButtons}</div>
        <div class="notice">The nearest empty square can be planted with the selected seed. ${isTouchLayout(state) ? 'Use the Water button on one square, or drag across the bed to water an affordable run.' : 'Use the can on one square with E, or drag across the bed to water an affordable run.'}</div>
      </section>
      <section class="journal-section">
        <h3>Water & weather</h3>
        <div class="progress-list">
          <div class="progress-item"><span class="num">${state.player.water}</span><span>Charges in the can</span><small>of 2</small></div>
          <div class="progress-item"><span class="num">${Math.floor(state.inventory.tank.charge)}</span><span>Rain tank</span><small>${Math.floor(state.inventory.tank.charge)}/${state.inventory.tank.capacity} pours</small></div>
          <div class="progress-item"><span class="num">${Math.round((weatherAt(state).rain || 0) * 1000)}</span><span>${esc(weatherAt(state).name)}</span><small>rain per game hour</small></div>
        </div>
      </section>
    </div>
  </div>`;
}

function renderHome(state) {
  const phaseNames = ['Cold bench', 'Shelter', 'Home', 'Civilization'];
  const structureRows = state.home.structures.map((b) => {
    const plan = BUILDINGS[b.planId];
    return `<div class="route-item"><strong>${esc(plan?.name || b.planId)} ${b.loaned ? '• loaned' : ''}</strong>${plan?.service ? 'Public service • ' : ''}at ${b.x.toFixed(1)}, ${b.z.toFixed(1)} • placed day ${b.builtDay}</div>`;
  }).join('') || '<div class="route-item">No large building has been placed yet.</div>';
  const checklist = [
    ['A shared or packed meal', state.home.sharedMeals + state.home.packedMeals > 0],
    ['Two fertile squares', state.home.twoFertilePlots],
    ['One repaired route', state.home.repairedRoutes.includes('lift-glass') || state.home.repairedRoutes.includes('lift-cloth')],
    ['Gutter utility flowing', state.home.utilities.gutter],
    ['Warm pipe circuit restored', state.home.utilities.heat],
    ['Survey drum recovered', state.lungworks.drumRecovered],
    ['Assembly table ready', state.home.assemblyTable],
    ['One active public service', Boolean(state.home.publicService)],
  ];
  return `<div class="journal-grid">
    <div>
      <section class="journal-section">
        <h3>${esc(state.home.name)} <small>phase ${state.home.phase} • ${phaseNames[state.home.phase]}</small></h3>
        <div class="progress-list">
          ${checklist.map(([label, done]) => `<div class="progress-item ${done ? 'done' : ''}"><span class="num">${done ? '✓' : '·'}</span><span>${esc(label)}</span><small>${done ? 'recorded' : 'open'}</small></div>`).join('')}
        </div>
      </section>
      <section class="journal-section">
        <h3>Built rooms & services</h3>
        <div class="route-list">${structureRows}</div>
      </section>
    </div>
    <div>
      <section class="journal-section">
        <h3>Building plans <small>0.625 m snapping • room for a door and dry route</small></h3>
        <div class="plan-grid">
          ${Object.entries(BUILDINGS).map(([id, b]) => {
            const unlocked = state.home.phase >= b.phase;
            return `<button class="plan-card ${unlocked ? '' : 'locked'}" data-plan="${id}" ${unlocked ? '' : 'disabled'}>
              <h4>${esc(b.name)}</h4>
              <p>${esc(b.desc)}</p>
              <div class="plan-meta"><span>${b.w} × ${b.d}</span><span>phase ${b.phase}</span>${Object.entries(b.cost).map(([k, n]) => `<span>${n} ${esc(k)}</span>`).join('')}${b.loan ? '<span>loaner reserve</span>' : ''}</div>
            </button>`;
          }).join('')}
        </div>
      </section>
      <section class="journal-section">
        <div class="sketch-card">
          <span class="panel-kicker">THE THREE HOUSEHOLD FAMILIES</span>
          <h4>Glass-and-fan • reed-and-resin • raft-and-violet-skin</h4>
          <p>Every plan can be given one of three material families in play. Functional cost is identical; roofline, supports, window shape and interior change with the family.</p>
        </div>
      </section>
    </div>
  </div>`;
}

function renderRecipes(state) {
  return `<div class="notice">Meals restore hunger and one named modifier. The latest meal with the same modifier replaces its own timer. Every recipe has a vegetarian route.</div>
    <div class="recipe-grid">${Object.entries(RECIPES).map(([id, r]) => {
      const check = canCook(state, id);
      return `<article class="recipe-card">
        <span class="panel-kicker">${r.hunger} HUNGER • ${esc(r.effect)}</span>
        <h4>${esc(r.name)}</h4>
        <p>${esc(r.desc)}</p>
        <div class="plan-meta">${Object.entries(r.inputs).map(([k, n]) => `<span>${n} ${esc(CROPS[k]?.name || k.replaceAll('_', ' '))}</span>`).join('')}</div>
        <button class="btn btn-small" data-cook="${id}" ${check.ok ? '' : 'disabled'} style="margin-top:10px">${check.ok ? 'Cook one' : esc(check.reason)}</button>
        ${(state.inventory.meals[id] || 0) > 0 ? `<button class="btn btn-small" data-serve="${id}" style="margin-top:10px">Serve two seats (${state.inventory.meals[id]})</button>` : ''}
      </article>`;
    }).join('')}</div>`;
}

function renderField(state) {
  const speciesCards = Object.entries(SPECIES).map(([id, s]) => `<article class="field-card">
    <span class="panel-kicker">${state.world.speciesSeen?.[id] ? 'SEEN' : 'NOT YET MET'}</span>
    <h4>${esc(s.name)}</h4>
    <p><strong>Tell:</strong> ${esc(s.tell)}</p>
    <p><strong>How it lives:</strong> ${esc(s.link)}</p>
    <div class="plan-meta"><span>${esc(s.habitat)}</span></div>
  </article>`).join('');
  const people = Object.values(RESIDENTS).map((r) => `<div class="route-item">
    <strong>${esc(r.name)} • ${esc(r.role)}</strong>${esc(r.silhouette)}<br><small>Wants: ${esc(r.wants)} Fears: ${esc(r.fear)}</small>
  </div>`).join('');
  const optional = Object.entries(OPTIONAL_QUESTS).map(([id, q]) => `<div class="route-item">
    <strong>${esc(q.name)} • ${esc(REGIONS[q.region].name)}</strong>${esc(q.steps.join(' → '))}<br><small>${esc(q.reward)}</small>
  </div>`).join('');
  return `<div class="journal-section"><h3>Twelve neighbours</h3><div class="field-grid">${speciesCards}</div></div>
    <div class="journal-grid two-equal">
      <section class="journal-section"><h3>People you may know</h3><div class="route-list">${people}</div></section>
      <section class="journal-section"><h3>Three expeditions at the edge of the map</h3><div class="route-list">${optional}</div></section>
    </div>`;
}

function renderTickets(state) {
  const views = achievementViews(state, state.achievements.spoilers);
  const earned = views.filter((v) => v.earned).length;
  const catColors = { rust: '#b95a3f', jade: '#428c72', saffron: '#c7a32e', cobalt: '#4c65a0', copper: '#a85e45', night: '#3c426a' };
  return `<div class="ticket-progress">
      <div><span class="panel-kicker">${earned} OF 72 STAMPED ON THIS JOURNEY</span><p class="field-note" style="margin:5px 0 0">A silent stamp, never a quest popup. Eighteen marked tickets keep their names hidden until earned.</p></div>
      <label class="inline-check"><input type="checkbox" data-setting="spoilers" ${state.achievements.spoilers ? 'checked' : ''}> Reveal hidden names</label>
    </div>
    <div class="ticket-grid">${views.map((a) => `<article class="ticket ${a.earned ? 'earned' : ''}">
      <span class="badge-cat" style="background:${catColors[a.category] || '#888'}"></span>
      <span class="ticket-num">${a.id}</span>
      <strong>${esc(a.earned ? a.name : a.displayName)}</strong>
      <small>${esc(a.earned ? a.criteria : (a.hidden ? 'Sealed until earned.' : a.criteria))}</small>
      ${a.earned ? '<span class="earned-stamp">STAMPED</span>' : ''}
    </article>`).join('')}</div>`;
}

function renderFilmTab(state) {
  const hasFilm = Boolean(state.engine.finalCommitted);
  if (!hasFilm) {
    return `<div class="empty-state">
      <strong>The film room opens its curtains at the last evening</strong>
      <p>The living film is built from this journey’s real decisions: the first water, who answered, the path the family used, what happened to the Last Bell, and where the stairs went. No stock ending will be substituted.</p>
      <div class="stamp-row" style="justify-content:center">
        <span class="fact-stamp">350 seconds</span><span class="fact-stamp">36 fixed slots</span><span class="fact-stamp">24 fps</span><span class="fact-stamp">48 kHz stereo</span>
      </div>
    </div>`;
  }
  const edit = buildFilmEdit(state);
  const check = validateEdit(edit);
  return `<div class="journal-grid">
    <div>
      <section class="journal-section">
        <div class="sketch-card">
          <span class="panel-kicker">${check.ok ? 'READY TO SCREEN' : 'EDIT HAS A PROBLEM'} • ${edit.id}</span>
          <h4>${esc(edit.subtitle)}</h4>
          <p>${esc(edit.summary.actionLine)} ${esc(edit.summary.replyLine)} ${esc(edit.summary.policyLine)}</p>
          <div class="btn-row" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:14px">
            <button class="btn btn-primary" data-film-action="play">Play the film</button>
            <button class="btn btn-small" data-film-action="credit">Choose credit</button>
            <button class="btn btn-small" data-film-action="export">Export package</button>
          </div>
        </div>
      </section>
      <section class="journal-section">
        <h3>Thirty-six living shots</h3>
        <div class="route-list">${edit.slots.map((s) => `<div class="route-item"><strong>${String(Math.floor(s.start / 60)).padStart(2, '0')}:${String(s.start % 60).padStart(2, '0')}–${String(Math.floor(s.end / 60)).padStart(2, '0')}:${String(s.end % 60).padStart(2, '0')} • ${esc(s.title)}</strong>${esc(s.caption)}</div>`).join('')}</div>
      </section>
    </div>
    <div>
      <section class="journal-section">
        <div class="sketch-card">
          <span class="panel-kicker">PUBLIC DESCRIPTION</span>
          <h4>${esc(edit.metadata.title)}</h4>
          <p style="white-space:pre-line">${esc(edit.metadata.description)}</p>
        </div>
      </section>
      <section class="journal-section">
        <h3>Credit and privacy</h3>
        <p class="field-note">${esc(edit.credit)}. Anonymous is the default. A named credit stays local until you choose an export, and changing it rebuilds the edit ID, credit frames, captions and public metadata.</p>
        <div class="stamp-row">
          <span class="fact-stamp">${edit.voiceCues.length} cleared voice windows</span>
          <span class="fact-stamp">${edit.frames} frames</span>
          <span class="fact-stamp">${edit.audioFrames.toLocaleString()} audio samples</span>
        </div>
      </section>
    </div>
  </div>`;
}

export function settingsSections(s) {
  return `
    <section>
      <h3 class="panel-section-heading">Reading & senses</h3>
      <div class="setting-row"><div><label for="set-text">Text size</label><small>80–200 percent; panels reflow.</small></div><input id="set-text" data-setting="textScale" type="range" min="0.8" max="2" step="0.1" value="${s.textScale}"></div>
      <div class="setting-row"><div><span class="setting-label">Button labels</span><small>Words under the round buttons so every icon is named.</small></div><label class="toggle"><input data-setting="showButtonLabels" type="checkbox" ${s.showButtonLabels !== false ? 'checked' : ''}><span></span></label></div>
      <div class="setting-row"><div><span class="setting-label">High contrast</span><small>Stronger outlines and solid panels.</small></div><label class="toggle"><input data-setting="highContrast" type="checkbox" ${s.highContrast ? 'checked' : ''}><span></span></label></div>
      <div class="setting-row"><div><span class="setting-label">Reduced motion</span><small>Gentle framing cuts and shorter effects.</small></div><label class="toggle"><input data-setting="reducedMotion" type="checkbox" ${s.reducedMotion ? 'checked' : ''}><span></span></label></div>
      <div class="setting-row"><div><span class="setting-label">Reduced flashes</span><small>Clamps bright pulses and light contrast.</small></div><label class="toggle"><input data-setting="reducedFlashes" type="checkbox" ${s.reducedFlashes ? 'checked' : ''}><span></span></label></div>
      <div class="setting-row"><div><span class="setting-label">Captions</span><small>Speaker and direction for significant sound.</small></div><label class="toggle"><input data-setting="captions" type="checkbox" ${s.captions ? 'checked' : ''}><span></span></label></div>
      <div class="setting-row"><div><span class="setting-label">Sound descriptions</span><small>Adds concise descriptions in brackets.</small></div><label class="toggle"><input data-setting="soundDescriptions" type="checkbox" ${s.soundDescriptions ? 'checked' : ''}><span></span></label></div>
    </section>
    <section>
      <h3 class="panel-section-heading">Controls & assistance</h3>
      <div class="setting-row"><div><label for="set-hand">Touch handedness</label><small>Mirrors the virtual stick and action cluster.</small></div><select id="set-hand" data-setting="handedness"><option value="right" ${s.handedness === 'right' ? 'selected' : ''}>Left stick / right actions</option><option value="left" ${s.handedness === 'left' ? 'selected' : ''}>Right stick / left actions</option></select></div>
      <div class="setting-row"><div><span class="setting-label">Touch controls</span><small>Show on coarse pointers and small viewports.</small></div><label class="toggle"><input data-setting="touchControls" type="checkbox" ${s.touchControls ? 'checked' : ''}><span></span></label></div>
      <div class="setting-row"><div><span class="setting-label">Hold to charge</span><small>Off uses tap/toggle for heavy actions.</small></div><label class="toggle"><input data-setting="holdToCharge" type="checkbox" ${s.holdToCharge ? 'checked' : ''}><span></span></label></div>
      <div class="setting-row"><div><span class="setting-label">Timing assist</span><small>Widens safe intervals and offers equal alternatives.</small></div><label class="toggle"><input data-setting="timingAssist" type="checkbox" ${s.timingAssist ? 'checked' : ''}><span></span></label></div>
      <div class="setting-row"><div><span class="setting-label">Aim assist</span><small>Snaps to valid fracture faces and contacts.</small></div><label class="toggle"><input data-setting="aimAssist" type="checkbox" ${s.aimAssist ? 'checked' : ''}><span></span></label></div>
      <div class="setting-row"><div><span class="setting-label">Warning assist</span><small>Adds a rest-until-safe option to hazard fronts.</small></div><label class="toggle"><input data-setting="warningAssist" type="checkbox" ${s.warningAssist ? 'checked' : ''}><span></span></label></div>
      <div class="setting-row"><div><label for="set-quality">Art quality</label><small>Resolution, rain density and shadow map.</small></div><select id="set-quality" data-setting="quality"><option value="low" ${s.quality === 'low' ? 'selected' : ''}>Low</option><option value="medium" ${s.quality === 'medium' ? 'selected' : ''}>Medium</option><option value="high" ${s.quality === 'high' ? 'selected' : ''}>High</option><option value="ultra" ${s.quality === 'ultra' ? 'selected' : ''}>Ultra</option></select></div>
    </section>
    <section>
      <h3 class="panel-section-heading">Mix</h3>
      ${['master', 'music', 'effects', 'ambience', 'voice'].map((k) => `<div class="setting-row"><div><label for="vol-${k}">${k[0].toUpperCase() + k.slice(1)} volume</label><small>${k === 'voice' ? 'Only consented local takes; none are shipped.' : 'Procedural sound, no recording required.'}</small></div><input id="vol-${k}" data-setting="volume.${k}" type="range" min="0" max="1" step="0.05" value="${s.volume[k]}"></div>`).join('')}
    </section>`;
}

export function renderTitleSettings(settings) {
  return {
    kicker: 'SETTINGS • THIS DEVICE',
    title: 'How the valley meets you',
    tabs: '',
    content: `<div class="settings-grid">${settingsSections(settings || {})}</div>
      <p class="field-note" style="margin-top:14px">These settings stay on this device and apply to every journey. They are not tied to a new ticket.</p>`,
    footer: `<button class="btn btn-primary" data-panel-action="close">Back to title</button>`,
  };
}

export function renderSettings(state) {
  const s = state.settings;
  return `<div class="settings-grid">${settingsSections(s)}
    <section>
      <h3 class="panel-section-heading">Save & session</h3>
      <p class="field-note">${esc(state.home.name)} • seed ${state.seed} • ${esc(MODES[state.mode].name)} • revision ${state.revision}</p>
      <div class="kbd-row"><span><kbd>WASD</kbd>move</span><span><kbd>Shift</kbd>run</span><span><kbd>E</kbd>use / pour</span><span><kbd>Q</kbd>tools</span><span><kbd>C</kbd>inspect</span><span><kbd>Space</kbd>evade</span><span><kbd>J</kbd>journal</span><span><kbd>M</kbd>map</span></div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px">
        <button class="btn btn-small" data-panel-action="save-now">Save now</button>
        <button class="btn btn-small" data-panel-action="export-save">Export journey JSON</button>
        <button class="btn btn-small" data-panel-action="import-save">Import journey</button>
        <button class="btn btn-small" data-panel-action="to-title">Return to ticket desk</button>
      </div>
      <div class="notice">Saves live in this browser’s IndexedDB on this device. Clearing site data, private windows or storage eviction can remove them. No account or upload exists.</div>
    </section>
  </div>`;
}

export function renderMap(app, selectedRegion = null) {
  const s = app.state;
  const selId = selectedRegion || s.player.region;
  const sel = REGIONS[selId];
  const unlocked = new Set(s.world.unlocked);
  const links = MAP_LINKS.map(([a, b]) => {
    const pa = MAP_POS[a], pb = MAP_POS[b];
    const open = unlocked.has(a) && unlocked.has(b);
    return `<line x1="${pa[0]}%" y1="${pa[1]}%" x2="${pb[0]}%" y2="${pb[1]}%" stroke="${open ? '#9f6046' : '#6d7069'}" stroke-width="${open ? 2 : 1.2}" stroke-dasharray="${open ? '6 5' : '3 7'}" opacity="${open ? 0.72 : 0.34}"/>`;
  }).join('');
  const nodes = REGION_ORDER.map((id) => {
    const r = REGIONS[id], p = MAP_POS[id];
    const isUnlocked = unlocked.has(id);
    return `<button class="map-node ${selId === id ? 'current' : ''} ${isUnlocked ? '' : 'locked'}" style="left:${p[0]}%;top:${p[1]}%" data-map-region="${id}">
      <strong>${esc(r.name)}</strong><small>${isUnlocked ? `${s.world.visited.includes(id) ? 'visited' : 'open'} • ${r.dayMinutes} min day` : 'route not yet open'}</small>
    </button>`;
  }).join('');
  const leads = activeLeads(s).filter((l) => l.scene?.region === selId && !l.complete);
  const leadHtml = leads.map((l) => `<div class="route-item"><strong>${l.scene.id} • ${esc(l.scene.title)}</strong>${esc(l.scene.hint)}${!l.ready ? `<br><small>${esc(l.reason)}</small>` : ''}</div>`).join('') || '<div class="route-item">No active thread begins here. The place still keeps its own life.</div>';
  const canGo = unlocked.has(selId) && s.player.region !== selId;
  return {
    kicker: 'RAILWAY ATLAS • LOOPBACK TRAVEL',
    title: 'Where the paths meet',
    tabs: '',
    content: `<div class="map-layout">
      <div class="map-board" aria-label="Map of the seven districts and three frontier places">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${links}</svg>
        ${nodes}
      </div>
      <aside class="map-detail">
        <span class="map-tag">${sel.chapter === 'frontier' ? 'FRONTIER EXPEDITION' : `CHAPTER ${sel.chapter}`} • ${sel.dayMinutes} REAL MIN PER DAY</span>
        <h3>${esc(sel.name)}</h3>
        <p><strong>${esc(sel.tagline)}.</strong> ${esc(sel.blurb)}</p>
        <div class="palette-strip">${sel.palette.map((c) => `<i style="background:${c}"></i>`).join('')}</div>
        <div class="sketch-card">
          <span class="panel-kicker">ACTIVE LEADS HERE</span>
          <div class="route-list" style="margin-top:8px">${leadHtml}</div>
        </div>
        <div class="notice">${unlocked.has(selId) ? 'Loopback travel moves the same world and calendar. No quest arrow is added; the journal keeps the next real step.' : 'This route is not safe or powered yet. Look at the blocked thread in the journal for the physical cause.'}</div>
        <button class="btn btn-primary" data-travel-go="${selId}" ${canGo ? '' : 'disabled'}>${s.player.region === selId ? 'You are here' : canGo ? `Travel to ${esc(sel.name)}` : 'Route not open'}</button>
        <div class="route-list" style="margin-top:14px">
          <div class="route-item"><strong>Three water policies stay separate</strong>Lift the sky, give back the stairs, or follow the rain; each is chosen at the Weather Engine.</div>
          <div class="route-item"><strong>Frontier recalls are free</strong>Return to any known district after either polar or ocean survey.</div>
        </div>
      </aside>
    </div>`,
    footer: `<span class="fact-stamp">${s.world.unlocked.length} routes open • ${s.world.visited.length} visited</span>${app.mapParent === 'journal'
      ? `<button class="btn btn-small" data-qa="back" data-panel-action="map-back">Back to journal</button>`
      : `<button class="btn btn-small" data-qa="back" data-panel-action="close">Close atlas</button>`}`,
  };
}

export function renderWheel(app, previewTool) {
  const s = app.state;
  const preview = previewTool || s.tools.selected;
  const owned = new Set(s.tools.owned);
  const pos = [[50, 9], [86, 31], [86, 69], [50, 91], [14, 69], [14, 31]];
  const tools = TOOLS.map((tool, i) => `<button class="wheel-tool ${preview === tool.id ? 'previewed' : ''} ${owned.has(tool.id) ? '' : 'locked'}" ${['pick', 'can'].includes(tool.id) ? `data-qa="${tool.id}"` : ''} style="left:${pos[i][0]}%;top:${pos[i][1]}%" data-wheel-tool="${tool.id}">
    <span class="wheel-icon">${icon(TOOL_ICON[tool.id] || 'spark')}</span><small>${esc(TOOL_SHORT[tool.id] || tool.name)}</small>
  </button>`).join('');
  const selected = TOOLS.find((t) => t.id === preview) || TOOLS[0];
  return {
    kicker: 'TOOL KIT • SIX FIXED POSITIONS',
    title: 'Choose by shape',
    tabs: '',
    content: `<div class="wheel-stage">
      <div class="tool-wheel">
        ${tools}
        <button class="wheel-center" data-wheel-equip="${preview}">
          <span class="wheel-center-copy">${icon(TOOL_ICON[selected.id] || 'spark', 'ui-icon wheel-center-icon')}<strong>${esc(selected.name)}</strong><small>${owned.has(preview) ? 'Tap to equip' : 'Not in the kit yet'}</small></span>
        </button>
      </div>
      <p class="wheel-help">${esc(selected.desc)} ${preview === s.tools.selected ? 'This is already equipped.' : 'Preview does not spend or cast anything.'}</p>
    </div>`,
    footer: `<button class="btn btn-small" data-qa="back" data-panel-action="close">Cancel <kbd>Esc</kbd></button>
      <button class="btn btn-primary" data-qa="equip" data-wheel-equip="${preview}">Equip ${esc(selected.name)} <kbd>E</kbd></button>`,
    preview,
  };
}

export function renderBuild(app, selectedPlan = null, buildMode = null) {
  const s = app.state;
  const touch = isTouchLayout(s);
  const available = Object.entries(BUILDINGS).filter(([, b]) => s.home.phase >= b.phase);
  const cards = Object.entries(BUILDINGS).map(([id, b]) => {
    const locked = s.home.phase < b.phase;
    return `<button class="plan-card ${selectedPlan === id ? 'selected' : ''}" data-plan="${id}" ${locked ? 'disabled' : ''}>
      <h4>${esc(b.name)}</h4><p>${esc(b.desc)}</p>
      <div class="plan-meta"><span>${b.w} × ${b.d} squares</span>${Object.entries(b.cost).map(([k, n]) => `<span>${n} ${esc(k)}</span>`).join('')}${b.loan ? '<span>loaner reserve</span>' : ''}</div>
    </button>`;
  }).join('');
  const chosen = selectedPlan ? BUILDINGS[selectedPlan] : null;
  return {
    kicker: `SETTLEMENT PLANNING • PHASE ${s.home.phase}`,
    title: chosen ? `Place ${chosen.name}` : 'A building should change a verb',
    tabs: '',
    content: `<div class="notice">Planning pauses time. The ghost snaps to 0.625 m. A door needs a clear square and a dry route behind it; undoing returns the exact cost once.</div>
      <div class="plan-grid">${cards}</div>
      ${chosen ? `<div class="sketch-card" style="margin-top:18px">
        <span class="panel-kicker">${buildMode ? 'GHOST READY' : 'PLAN SELECTED'}</span>
        <h4>${esc(chosen.name)}</h4><p>${esc(chosen.desc)} ${buildMode ? (touch ? 'Tap or drag the ground to move the ghost, rotate with the Rotate button, and confirm with Place.' : 'Move the ghost with the pointer or arrow keys, rotate with R / triggers, and confirm with Place.') : 'Choose this plan to put a transparent footprint into the world.'}</p>
        <div class="plan-meta">${Object.entries(chosen.cost).map(([k, n]) => `<span>${n} ${esc(k)}</span>`).join('')}</div>
      </div>` : ''}`,
    footer: buildMode
      ? `<span class="fact-stamp">Position ${buildMode.x.toFixed(3)}, ${buildMode.z.toFixed(3)} • rotation ${Math.round(buildMode.rotation * 180 / Math.PI)}°</span>
         <div style="display:flex;gap:8px"><button class="btn btn-small" data-build-action="rotate">Rotate${touch ? '' : ' R'}</button><button class="btn btn-small" data-build-action="cancel">Cancel</button><button class="btn btn-primary" data-build-action="place">Place</button></div>`
      : chosen
        ? `<button class="btn btn-small" data-panel-action="close">Cancel</button><button class="btn btn-primary" data-build-action="begin">Put the ghost in the world</button>`
        : `<span class="fact-stamp">${available.length} plans open • ${s.home.phase < 3 ? 'phase three opens three terraces' : 'three linked terraces open'}</span><button class="btn btn-small" data-panel-action="close">Close</button>`,
  };
}

export function renderNewJourney(app) {
  const choice = app.newJourneyDraft || { mode: 'wanderer', seed: String(612 + Math.floor(Date.now() % 1000)), slot: `slot-${Date.now().toString(36)}`, custom: {} };
  const advanced = Boolean(app.newJourneyAdvancedOpen);
  const modes = Object.entries(MODES).map(([id, m]) => `<button class="mode-card ${choice.mode === id ? 'selected' : ''} ${id === 'oneWay' ? 'oneway' : ''}" data-new-mode="${id}">
    <div class="mode-head"><h4>${esc(m.name)}</h4><span class="mode-factor">${id === 'oneWay' ? 'IRREVERSIBLE' : id === 'hearth' ? 'PATIENT' : id === 'wild' ? 'BOLDER' : id === 'custom' ? 'TUNABLE' : 'INTENDED'}</span></div>
    <p>${esc(m.blurb)}</p>
  </button>`).join('');
  const oneWayNotice = choice.mode === 'oneWay'
    ? `<div class="notice"><strong>One life.</strong> Death ends this journey permanently. No respawn, voluntary reload, backup import or conversion between ticket types. Accessibility, reading, controls and presentation settings remain available. Other journeys stay untouched.</div>
       <label class="inline-check"><input id="oneway-confirm" type="checkbox"> I understand that this journey cannot be rewound or replayed after a fatal defeat.</label>`
    : '';
  const custom = choice.mode === 'custom' ? `<div class="form-row">
      <div class="form-field"><label>Aggression 0–1.7</label><input type="range" min="0" max="1.7" step="0.05" value="${choice.custom.aggression ?? 1}" data-new-custom="aggression"></div>
      <div class="form-field"><label>Damage 0–1.8</label><input type="range" min="0" max="1.8" step="0.05" value="${choice.custom.damage ?? 1}" data-new-custom="damage"></div>
      <div class="form-field"><label>Drops 0.7–2</label><input type="range" min="0.7" max="2" step="0.05" value="${choice.custom.drops ?? 1}" data-new-custom="drops"></div>
      <div class="form-field"><label>Hunger 0–1.6</label><input type="range" min="0" max="1.6" step="0.05" value="${choice.custom.hunger ?? 1}" data-new-custom="hunger"></div>
      <div class="form-field"><label>Day speed 0.5–1.6</label><input type="range" min="0.5" max="1.6" step="0.05" value="${choice.custom.daySpeed ?? 1}" data-new-custom="daySpeed"></div>
      <div class="form-field"><label>Common loss 0–40%</label><input type="range" min="0" max="0.4" step="0.02" value="${choice.custom.loss ?? 0.2}" data-new-custom="loss"></div>
    </div>` : '';
  const advancedBlock = advanced ? `<div class="advanced-options" id="new-advanced">
      <div class="form-row">
        <div class="form-field"><label for="new-seed">World seed <small style="font-weight:400;text-transform:none">optional text or integer</small></label><input id="new-seed" type="text" value="${esc(choice.seed)}" autocomplete="off" maxlength="64"></div>
        <div class="form-field"><label for="new-slot">Local slot name</label><input id="new-slot" type="text" value="${esc(choice.slot)}" maxlength="48"></div>
      </div>
      ${custom}
    </div>` : '';
  return {
    kicker: 'TICKET DESK • FRESH EXPEDITION',
    title: 'Choose one way to arrive',
    tabs: '',
    content: `<div class="notice">This starts a clean local journey. Existing saves are never overwritten without confirmation. The first 18:12 begins only after active control is available.</div>
      <div class="mode-grid">${modes}</div>
      ${oneWayNotice}
      <button class="btn btn-small advanced-toggle" data-panel-action="toggle-advanced" aria-expanded="${advanced}">${advanced ? 'Hide advanced options' : 'Advanced options'}</button>
      ${advancedBlock}
      <p class="field-note">Text size, comfort and the other reading settings live in Settings and apply to every journey.</p>`,
    footer: `<button class="btn btn-small" data-panel-action="close">Back to ticket desk</button><button class="btn btn-primary" data-new-start>Punch this ticket</button>`,
  };
}

export function renderMemorials(app) {
  const memorials = (app.slots || []).filter((s) => s.status === 'memorial');
  return {
    kicker: 'MEMORIAL LEDGER • LOCAL ONLY',
    title: 'Journeys that ended away',
    tabs: '',
    content: memorials.length ? `<div class="route-list">${memorials.map((m) => `<div class="route-item"><strong>${esc(m.name)} • ${esc(MODES[m.mode]?.name || m.mode)}</strong>Day ${m.day} • seed ${m.seed} • revision ${m.revision}<br><small>A memorial world is frozen. Its film can be revisited, but the canonical journey cannot resume or branch.</small></div>`).join('')}</div>` : `<div class="empty-state"><strong>No memorial tickets</strong><p>A One-Way Ticket leaves one here if a journey ends fatally. Ordinary journeys recover at a safe shelter.</p></div>`,
    footer: `<button class="btn btn-small" data-panel-action="close">Close ledger</button>`,
  };
}

export function renderSummitPanel(app) {
  const s = app.state;
  const c = summitChecklist(s);
  const clearance = s.engine.service ? requireClearanceText(s) : 'Choose a service first.';
  const witnessOptions = [
    `<button class="seed-btn ${s.engine.witness === 'none' ? 'selected' : ''}" data-summit="witness:none"><strong>No far witness</strong>Keep the latch red and the signal unanswered.</button>`,
    `<button class="seed-btn ${s.engine.witness === 'oru' ? 'selected' : ''}" data-summit="witness:oru"><strong>Oru</strong>Requires a learned pattern, clear-lens practice and lens or manual shutters.</button>`,
    `<button class="seed-btn ${s.engine.witness === 'graduate' ? 'selected' : ''}" data-summit="witness:graduate"><strong>Trained far inspector</strong>Requires two graduates and a clear inspection result.</button>`,
  ].join('');
  const serviceOptions = [
    ['elevated', 'Elevated service', 'Permanent raised span above the herd route.'],
    ['seasonal', 'Seasonal service', 'A tested gate opens only in a clear interval.'],
    ['ferry', 'Closed railway + ferry', 'No train tonight; the ferry carries households.'],
  ].map(([id, n, d]) => `<button class="seed-btn ${s.engine.service === id ? 'selected' : ''}" data-summit="service:${id}"><strong>${n}</strong>${d}</button>`).join('');
  const waterOptions = [
    ['sky', 'Lift the sky', 'High basin holds storms; low pools clear.'],
    ['stairs', 'Give back the stairs', 'Lower Ward floods; homes move to terraces.'],
    ['rain', 'Follow the rain', 'Moving reservoirs and rotating routes.'],
  ].map(([id, n, d]) => `<button class="seed-btn ${s.engine.waterPolicy === id ? 'selected' : ''}" data-summit="water:${id}"><strong>${n}</strong>${d}</button>`).join('');
  return {
    kicker: 'SUMMIT INSPECTION • THREE SEPARATE QUESTIONS',
    title: 'The line is yours',
    tabs: '',
    content: `<div class="notice">${c.invitation.ready ? 'The five threads meet here.' : esc(c.invitation.reason)} ${c.pending.length ? `First finish: ${esc(c.pending.join('; '))}.` : ''}</div>
      <div class="journal-grid two-equal">
        <section class="journal-section">
          <h3>1 • Track support & habitat</h3>
          <p class="field-note">${esc(clearance)}</p>
          <div class="seed-grid">${serviceOptions}</div>
          <button class="btn btn-small" data-summit="clearance" style="margin-top:10px">Test high-water clearance</button>
          <div class="stamp-row" style="margin-top:10px"><span class="fact-stamp">${s.engine.inspectionClear === true ? 'route passes' : s.engine.inspectionClear === false ? 'route blocked' : 'not tested yet'}</span></div>
        </section>
        <section class="journal-section">
          <h3>2 • Is a second witness available?</h3>
          <div class="seed-grid">${witnessOptions}</div>
          <p class="field-note">A friendly wave is not clearance. A weighted rig can turn water, never impersonate an inspector.</p>
        </section>
        <section class="journal-section">
          <h3>3 • What happens to the water?</h3>
          <div class="seed-grid">${waterOptions}</div>
          <button class="btn btn-small" data-panel-action="open-model" style="margin-top:10px">Open the small hydraulic model</button>
        </section>
        <section class="journal-section">
          <h3>The last evening</h3>
          <p class="field-note">Nothing below commits until you choose “Begin the last evening.” You can still travel, inspect and change each answer separately.</p>
          <div class="progress-list">
            ${[['Invitation', c.invitation.ready], ['II5 right of entry', !c.pending.some((p) => p.startsWith('II5'))], ['III5 migration report', !c.pending.some((p) => p.startsWith('III5'))], ['Water policy', Boolean(c.water)], ['Service', Boolean(c.service)], ['Clearance tested', c.clear === true], ['Far witness chosen', Boolean(c.witness)]].map(([label, done]) => `<div class="progress-item ${done ? 'done' : ''}"><span class="num">${done ? '✓' : '·'}</span><span>${label}</span><small>${done ? 'ready' : 'open'}</small></div>`).join('')}
          </div>
          <button class="btn btn-primary" data-summit="begin" ${c.readyToBegin ? '' : 'disabled'} style="margin-top:12px">Begin the last evening</button>
        </section>
      </div>`,
    footer: `<span class="fact-stamp">${c.readyToBegin ? 'all questions resolved' : 'some questions remain open'}</span><button class="btn btn-small" data-panel-action="close">Return to the Engine</button>`,
  };
}

function requireClearanceText(state) {
  const s = state.engine;
  if (s.inspectionClear === true) return 'The last preview passed: supports hold above the high-water mark and a dry route remains. Recheck after changing water policy or packed service.';
  if (s.inspectionClear === false) return 'The last preview failed. Repair the span, open the tested gate, or choose the ferry where appropriate.';
  return 'Test the current service and water policy against the high-water preview.';
}

export function renderCreditPanel(state, draftMode = state.film.credit.mode, draftText = state.film.credit.text) {
  const c = state.film.credit;
  const mode = draftMode === 'named' ? 'named' : 'anonymous';
  const text = draftText ?? c.text;
  return {
    kicker: 'FILM ROOM • PRESENTATION SETTING',
    title: 'How would you like to be remembered?',
    tabs: '',
    content: `<div class="notice">Credit is separate from the event ledger. Changing it creates a new edit ID and invalidates old credit frames, captions and public data. Delivered files already outside the game stay unchanged.</div>
      <div class="mode-grid">
        <button class="mode-card ${mode === 'anonymous' ? 'selected' : ''}" data-credit-mode="anonymous"><h4>Anonymously</h4><p>Uses “An anonymous expedition.” No local name enters the film or public files.</p></button>
        <button class="mode-card ${mode === 'named' ? 'selected' : ''}" data-credit-mode="named"><h4>My name or handle</h4><p>Stores a local display credit only and uses “An expedition by …”. Control characters are removed.</p></button>
      </div>
      <div class="form-field" style="margin-top:15px"><label for="credit-text">Local display credit <small style="text-transform:none;font-weight:400">optional, 32 visible characters in the film</small></label><input id="credit-text" type="text" maxlength="64" value="${esc(text)}" ${mode !== 'named' ? 'disabled' : ''}></div>`,
    footer: `<button class="btn btn-small" data-panel-action="close">Cancel</button><button class="btn btn-primary" data-panel-action="save-credit">Save credit & rebuild edit</button>`,
  };
}

export function renderBenchPanel() {
  return {
    kicker: 'I3 • TWO-CONTACT TEACHING BENCH',
    title: 'A reply can come back too soon',
    tabs: '',
    content: `<div class="notice">The pole meets one footprint; a distant socket waits for the second. Ask Ilex to wait, lengthen the pendulum arm, or let a snagging cord delay the return. This drawer can teach the rhythm, but a rig cannot certify a real crossing.</div>
      <div class="tuner-grid">
        <div class="tuner-field"><label for="bench-delay">Return delay <b id="bench-delay-val">1.00 s</b></label><input id="bench-delay" type="range" min="0.1" max="2" step="0.05" value="1.00"><small>The pawl opens the drawer for a reply between 0.6 and 1.8 seconds. Too early or too late teaches something too.</small></div>
        <div class="tuner-field"><label for="bench-mode">What carries the second contact?</label><select id="bench-mode"><option value="cord">A snagged trip cord</option><option value="pendulum">A longer pendulum weight arm</option><option value="ilex">Ilex, asked to wait</option></select><small>Each has the same adjustable timing. No dexterity gate.</small></div>
      </div>
      <label class="inline-check"><input id="bench-snag" type="checkbox"> Deliberately let the cord snag once (a late reply can reveal the interval)</label>`,
    footer: `<button class="btn btn-small" data-panel-action="close">Step away</button><button class="btn btn-primary" data-special="bench-submit">Release the contact</button>`,
  };
}

export function renderGaugePanel() {
  return {
    kicker: 'V2 • RETURN POSTAGE',
    title: 'Align one brass aperture with two gauges',
    tabs: '',
    content: `<div class="notice">A straight human cut runs through the cliff. A second line curls upward to a small calibration approach. Fit the invitation to both before expecting a route.</div>
      <div class="tuner-grid">
        <div class="tuner-field"><label>Straight line</label><label class="inline-check"><input id="gauge-straight" type="checkbox"> Line up the human cut and its two rail gauges</label><small>It ends cleanly at the closed gate drawing.</small></div>
        <div class="tuner-field"><label>Curling approach</label><label class="inline-check"><input id="gauge-curling" type="checkbox"> Align the painted interval that rises toward the chamber</label><small>The slot for the calibration vane points outward.</small></div>
      </div>`,
    footer: `<button class="btn btn-small" data-panel-action="close">Not yet</button><button class="btn btn-primary" data-special="gauge-submit">Seat the aperture</button>`,
  };
}

export function renderCastPanel() {
  return {
    kicker: 'I4 • THE CLOSED GATE',
    title: 'One latch on the outside; none on the inner face',
    tabs: '',
    content: `<div class="notice">Through the drawer’s lens, the cast lines up with the gate drawing. A groove on the outside reaches a thumb latch at Purl’s height. On the inner face the latch was never cut. Choose what happens to the old uniform.</div>
      <div class="seed-grid">
        <button class="seed-btn" data-special-choice="mend"><strong>Mend the old uniform</strong>Purl can wear the repaired coat; a tiny brass key will sit on its cuff at supper.</button>
        <button class="seed-btn" data-special-choice="bag"><strong>Adapt it into an everyday bag</strong>Keep the seam and the two oversized pocket flaps; carry it openly.</button>
        <button class="seed-btn" data-special-choice="hang"><strong>Hang it beside the station door</strong>Let the empty sleeves keep watch where everyone can see them.</button>
      </div>
      <input id="special-choice-value" type="hidden" value="hang">`,
    footer: `<button class="btn btn-small" data-panel-action="close">Come back later</button><button class="btn btn-primary" data-special="cast-submit">Choose this</button>`,
  };
}

export function renderSupperPanel() {
  const choices = [
    ['meal', 'Save the meal', 'Let the cloth go. Three bowls stay hot under a lamp; chairs gather close.'],
    ['invitations', 'Save the paper invitations', 'The names stay dry. The supper cools a little and the room grows louder.'],
    ['cloth', 'Save the patched cloth', 'Rill catches the bowls if present. The cloth enters the room as a permanent roof scar.'],
  ];
  return {
    kicker: 'II4 • THREE BOWLS TOO MANY',
    title: 'The storm takes one end of the cloth',
    tabs: '',
    content: `<div class="notice">A roof supper is underway when a front from the Ward lifts the cloth. Choose what survives. If Rill is present, a second thing may be caught; no choice costs a relationship.</div>
      <div class="seed-grid">${choices.map(([id, name, desc]) => `<button class="seed-btn" data-special-choice="${id}"><strong>${name}</strong>${desc}</button>`).join('')}</div>
      <input id="special-choice-value" type="hidden" value="meal">`,
    footer: `<button class="btn btn-small" data-panel-action="close">Not tonight</button><button class="btn btn-primary" data-special="supper-submit">Reach into the gust</button>`,
  };
}

export function renderTunerPanel() {
  return {
    kicker: 'IV2 • A BETTER SPRING',
    title: 'Tune the archive for one long dark interval',
    tabs: '',
    content: `<div class="notice">The archive lends one pan, shutter, hand pump and filtered fill. Set warmth, clean water, darkness and the pitch where the leaves lean. Choosing “Run the dark interval” advances 24 game hours through the same calendar and soil tick as sleep; no offline losses.</div>
      <div class="tuner-grid">
        <div class="tuner-field"><label for="tuner-damper">Ceramic damper</label><select id="tuner-damper"><option value="cold">Cold edge</option><option value="ceramic-mid" selected>Middle warmth mark</option><option value="hot">Overheated lip</option></select><small>The blade leans away from both extremes.</small></div>
        <div class="tuner-field"><label>Water circuit</label><label class="inline-check"><input id="tuner-filtered" type="checkbox" checked> Add the single filtered fill and keep the loan pump circling</label><small>Brackish overflow would raise salt at the roots.</small></div>
        <div class="tuner-field"><label>Shutter</label><label class="inline-check"><input id="tuner-shutter" type="checkbox" checked> Close the shutter for the dark interval</label><small>Night insects leave the casing quiet.</small></div>
        <div class="tuner-field"><label for="tuner-pitch">Pump pitch <b id="tuner-pitch-val">0.53</b></label><input id="tuner-pitch" type="range" min="0.1" max="1" step="0.01" value="0.53"><small>Listen, read the waveform, or follow the leaf tilt. The useful band is near the middle.</small></div>
      </div>
      <div class="progress-item"><span class="num">24</span><span>hours under the shutter</span><small>event preview: next 18:12 passes during the interval</small></div>`,
    footer: `<button class="btn btn-small" data-panel-action="close">Wait for later</button><button class="btn btn-primary" data-special="tuner-submit">Run the 24-hour dark interval</button>`,
  };
}

export function renderModelPanel(state) {
  const policy = state.engine.waterPolicy;
  const cards = [
    ['sky', 'Lift the sky', 'High basin holds peak storms. The orchard and archive keep their water; lower pools clear. Fewer low pools, young born farther out.'],
    ['stairs', 'Give back the stairs', 'Let the lower Ward keep its water. Move the stop, walkways and belongings to terraces. The herd can pass through the dry hall.'],
    ['rain', 'Follow the rain', 'The reservoir travels with each front. Walkways rotate between households and couriers take the long way home.'],
  ];
  return {
    kicker: 'WEATHER ENGINE • SMALL HYDRAULIC MODEL',
    title: 'Move three basins, count the water',
    tabs: '',
    content: `<div class="notice">The model is fed by the real garden tank. Household and wild minimums are marked before any surplus moves. All three policies keep everyone alive; the railway decision stays separate.</div>
      <div class="seed-grid">${cards.map(([id, name, desc]) => `<button class="seed-btn ${policy === id ? 'selected' : ''}" data-special-choice="${id}" data-special-kind="model"><strong>${name}</strong>${desc}</button>`).join('')}</div>
      <input id="special-choice-value" type="hidden" value="${esc(policy || 'sky')}">
      <div class="palette-strip" style="height:14px;margin-top:16px"><i style="background:#5cb6d3"></i><i style="background:#7dbb7e"></i><i style="background:#df8452"></i><i style="background:#6b6e9d"></i></div>
      <p class="field-note">${policy === 'stairs' ? 'Preview: lower water rises; a dry route remains to every critical object.' : policy === 'rain' ? 'Preview: routes shift next season; the platform stays still while its reflection moves.' : policy === 'sky' ? 'Preview: low pools clear while the orchard channel keeps a marked minimum.' : 'Choose a basin movement to see who receives the surplus.'}</p>`,
    footer: `<button class="btn btn-small" data-panel-action="close">Close model</button><button class="btn btn-primary" data-special="model-submit">Confirm this preview</button>`,
  };
}

export function renderOruPulsePanel(app, phase = 1) {
  const pattern = app.pulsePattern || [];
  const dots = pattern.map((v) => `<i class="gap" style="width:${Math.round(10 + v * 18)}px"></i>`).join('');
  return {
    kicker: phase === 1 ? 'V3 • A PLACE IN THE SHADE' : 'V3 • REPEAT YOUR OWN PATTERN',
    title: phase === 1 ? 'Three pads. No correct interval.' : 'Oru makes room for a pause',
    tabs: '',
    content: `<div class="notice">Tap the three pads in any rhythm. There is no right answer. You will repeat the same pattern once; Oru remembers both the pauses and your variation. Three accepted exchanges teach the response.</div>
      <div class="pulse-pad">
        <button class="pulse-key" data-pulse-key="0">First</button>
        <button class="pulse-key" data-pulse-key="1">Second</button>
        <button class="pulse-key" data-pulse-key="2">Third</button>
      </div>
      <div class="pulse-readout" id="pulse-readout">${dots || '<span style="font-size:.76rem;color:#655d54">The pads are listening.</span>'}</div>
      <p class="field-note">${phase === 1 ? 'After three stamps, ask Oru to repeat them.' : 'Now tap three pads to reproduce your own gaps. A little change is welcome; Oru learns the version you actually make.'}</p>`,
    footer: phase === 1
      ? `<button class="btn btn-small" data-special="oru-even">Use three even pulses</button><button class="btn btn-small" data-panel-action="close">Step back</button><button class="btn btn-primary" data-special="oru-ask" ${app.pulseTaps?.length >= 3 ? '' : 'disabled'}>Ask Oru to repeat</button>`
      : `<button class="btn btn-small" data-special="oru-reset">Try a new pattern</button><button class="btn btn-primary" data-special="oru-confirm" ${app.pulseTaps?.length >= 3 ? '' : 'disabled'}>Repeat this pattern</button>`,
  };
}

export function renderPausePanel(state) {
  const touch = isTouchLayout(state);
  const hint = onboardingHint(state, touch);
  const lead = activeLeads(state).find((l) => !l.complete) || null;
  const next = hint
    ? { title: hint.title, text: hint.text }
    : lead
      ? { title: lead.scene.title, text: lead.ready ? lead.scene.hint : (lead.reason || lead.scene.hint) }
      : null;
  return {
    kicker: 'PAUSED • NOTHING MOVES UNTIL YOU DO',
    title: 'The platform waits',
    tabs: '',
    content: `<div class="journal-grid two-equal">
      <section class="journal-section">
        <h3>Current afternoon</h3>
        <p class="field-note">${formatClock(state.calendar.minute)} • day ${state.calendar.day} • ${esc(state.home.name)} • ${esc(weatherAt(state).name)}</p>
        <div class="stamp-row"><span class="fact-stamp">${state.calendar.activeSeconds.toFixed(1)} active seconds</span><span class="fact-stamp">revision ${state.revision}</span><span class="fact-stamp">${esc(MODES[state.mode].name)}</span></div>
        ${next ? `<div class="sketch-card" style="margin-top:14px"><span class="panel-kicker">NEXT</span><h4>${esc(next.title)}</h4><p>${esc(next.text)}</p></div>` : ''}
      </section>
      <section class="journal-section">
        <h3>${touch ? 'Touch controls' : 'Keys &amp; touch'}</h3>
        ${touch ? '' : `<div class="kbd-row"><span><kbd>WASD</kbd>move</span><span><kbd>Shift</kbd>run</span><span><kbd>E</kbd>use</span><span><kbd>Q</kbd>tools</span><span><kbd>C</kbd>inspect</span><span><kbd>Space</kbd>evade</span><span><kbd>J</kbd>journal</span><span><kbd>M</kbd>map</span><span><kbd>Esc</kbd>pause</span></div>`}
        <p class="field-note" style="margin-top:10px">${touch ? 'Drag the left ring to walk (push it to the edge to run), tap the ground to walk there, and tap the buttons on the right to act. No controller is needed.' : 'Mouse or keyboard: click the ground to walk, click a glowing object to use it. Touch: drag the left ring to walk (push it to the edge to run) and tap the buttons on the right. No controller is needed.'}</p>
        <p class="field-note">Dialogue, bags, planning, maps and the Invariant also suspend time. Weather cannot hurt someone reading.</p>
      </section>
    </div>`,
    footer: `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn btn-small" data-panel-action="open-journal">Open journal</button><button class="btn btn-small" data-panel-action="open-settings">Settings</button><button class="btn btn-small" data-panel-action="save-now">Save now</button><button class="btn btn-small" data-panel-action="to-title">Save & return to ticket desk</button></div><button class="btn btn-primary" data-panel-action="close">Resume play</button>`,
  };
}

export function renderShop(app, tab = 'seeds') {
  const s = app.state;
  const tabs = [['seeds', 'Seed library'], ['materials', 'Repair counter'], ['sell', 'Sell harvest'], ['labor', 'Labor board']]
    .map(([id, label]) => `<button class="panel-tab" aria-selected="${tab === id}" data-shop-tab="${id}">${label}</button>`).join('');
  let content = '';
  if (tab === 'seeds') {
    content = `<div class="notice">Seed prices sit below base return. Every staple has a renewable packet. The Last Bell is never for sale. First morning packets restock at dawn; an empty purse can always ask for a pocket bean.</div>
      <div class="plan-grid">${Object.entries(CROPS).filter(([id, c]) => id !== 'last_bell' && !c.story).map(([id, c]) => {
        const price = Math.max(1, Math.ceil(c.seedPrice || 2));
        return `<article class="plan-card">
          <span class="panel-kicker">${c.family.toUpperCase()} • ${c.targetHours} GAME HOURS</span>
          <h4>${esc(c.name)}</h4><p>${esc(c.look)}</p>
          <div class="plan-meta"><span>water ${c.water.join('–')}</span><span>${esc(c.light)}</span><span>yield ${c.yield}</span><span>sell ${c.price}</span></div>
          <div style="display:flex;align-items:center;justify-content:space-between;margin-top:9px"><strong>${price} washers</strong><span class="tag">packet ${s.inventory.seeds[id] || 0}</span></div>
          <button class="btn btn-small" data-shop-buy-seed="${id}" style="margin-top:8px">Buy one packet</button>
        </article>`;
      }).join('')}</div>`;
  } else if (tab === 'materials') {
    content = `<div class="notice">A brace is two scrap and a rope; glass is two sand and a heat station; a lens is glass and a salt chip. Ready-made parts here save time without changing any building's cost.</div>
      <div class="plan-grid">${Object.entries(SHOP_MATERIALS).map(([id, m]) => `<article class="plan-card">
        <h4>${esc(m.name)}</h4><p>${esc(materialNote(id))}</p><div class="plan-meta"><span>${m.price} washers</span><span>have ${s.inventory.items[id] || 0}</span></div>
        <button class="btn btn-small" data-shop-buy-material="${id}" style="margin-top:8px">Buy one</button>
      </article>`).join('')}</div>`;
  } else if (tab === 'sell') {
    const items = Object.entries(s.inventory.ingredients).filter(([, n]) => n > 0);
    content = `<div class="notice">Prices vary by local need. A trader never buys the same unit back for more than they paid in one restock. Story specimens and the Last Bell are protected.</div>
      <div class="route-list">${items.length ? items.map(([id, n]) => `<div class="route-item" style="display:flex;align-items:center;justify-content:space-between;gap:12px"><span><strong>${esc(CROPS[id]?.name || id)} × ${n}</strong>base price ${CROPS[id]?.price || 1} washers</span><button class="btn btn-small" data-shop-sell="${id}">Sell one</button></div>`).join('') : '<div class="empty-item">Dry storage is empty. Harvest a ripe square first.</div>'}</div>`;
  } else {
    content = `<div class="notice">No work here requires rapid tapping or a payment. One steady ten-second pulley shift pays four washers each day. If the purse is nearly empty and no pocket-bean packet remains, the library lends one.</div>
      <div class="seed-grid">
        <button class="seed-btn" data-shop-action="labor_shift"><strong>Ten-second pulley shift</strong>Once per day • +4 washers • no dexterity gate.</button>
        <button class="seed-btn" data-shop-action="free_seed"><strong>Ask the seed library</strong>Available when washers are below 3 and no pocket-bean packet remains.</button>
        <button class="seed-btn" data-shop-action="lost_pepper"><strong>Restore the lost pepper light strip</strong>Costs 8 washers • two lit hours, one dark hour • ordinary bell pepper, never the Last Bell.</button>
      </div>`;
  }
  return {
    kicker: `SEED LIBRARY & TRADE COUNTER • ${s.inventory.washers} GLAZED WASHERS`,
    title: 'A small economy with a back door',
    tabs,
    content,
    footer: `<span class="fact-stamp">${s.inventory.washers} washers • ${s.plots.filter((p) => p.unlocked).length}/8 station squares open</span><button class="btn btn-small" data-panel-action="close">Close counter</button>`,
    shopTab: tab,
  };
}

function materialNote(id) {
  return {
    rope: 'Two reeds, twisted until the bends remember.', brace: 'Structural joint for walls, bridges and piers.',
    glass: 'Roof pane, nursery wall or lift dial.', lens: 'Inspection-grade lens or pressure glass.',
    filter: 'Cress and gravel; extends a low-risk water route.', pump: 'Two braces, lens and filter in one spare unit.',
    wick: 'Two fibres for a night-light or guest loft.', cloth: 'Decorative or repair cloth with a warm edge.',
    roof_ornament: 'A roof ornament from the late trade counter.', sand: 'Two clean sand make one glass with heat.',
    salt_chip: 'Glass plus a salt chip makes a pressure lens.', gravel: 'A filter begins with gravel and cress.',
    scrap: 'Two scrap plus a rope makes a milled brace.', clay: 'Fired flap for a heat station.',
    hot_stone: 'Keeps a shared roast at the table.', air_bladder: 'Reusable loaner companion for deep pressure work.',
  }[id] || '';
}

export function renderFrontier(app) {
  const s = app.state;
  const cursor = s.frontier.cursor || { cx: 0, cz: 0 };
  const cell = generateValidatedCell(s.seed, cursor.cx, cursor.cz);
  const dirs = ['east', 'north', 'west', 'south'];
  const open = dirs.filter((d) => cell.openEdges?.[d] || (Array.isArray(cell.openEdges) && cell.openEdges.includes(d)));
  const pt = (p) => Array.isArray(p) ? p : [p.x ?? p[0] ?? 0, p.z ?? p[1] ?? 0];
  const corridors = (cell.corridors || []).map((c) => `<polyline points="${(c.points || []).map(pt).map(([x, z]) => `${x},${z}`).join(' ')}" fill="none" stroke="${c.role === 'port' ? '#36776b' : '#a65e3f'}" stroke-width="${Math.max(1.3, (c.width || 2) * 0.72)}" stroke-linecap="butt" stroke-linejoin="round" opacity=".76"/>`).join('');
  const grid = Array.from({ length: 11 }, (_, i) => `<path d="M ${i * 5} 0V50 M 0 ${i * 5}H50"/>`).join('');
  const nodes = (cell.nodes || []).map((n) => {
    const [x, z] = pt(n.local || [25, 25]);
    const labelX = Math.max(7.0, Math.min(43.0, x));
    const labelY = Math.max(5.2, Math.min(47.0, z - 4.1));
    return `<circle cx="${x}" cy="${z}" r="${n.kind === 'apron' ? 3.2 : 1.5}" fill="${n.kind === 'apron' ? '#e2ac52' : '#f2dfbb'}" stroke="#25324c" stroke-width=".7"/><text x="${labelX}" y="${labelY}" text-anchor="middle" font-size="1.9" fill="#27334c" paint-order="stroke" stroke="#f1e5c8" stroke-width=".8" stroke-linejoin="round">${esc(n.kind)}</text>`;
  }).join('');
  const visited = Object.keys(s.frontier.cells || {}).length;
  const grammars = s.frontier.grammarsSeen || [];
  const moveButtons = dirs.map((d) => `<button class="btn btn-small" data-frontier-move="${d}" ${open.includes(d) ? '' : 'disabled'}>Walk ${d[0].toUpperCase() + d.slice(1)}${open.includes(d) ? '' : ' • closed'}</button>`).join('');
  return {
    kicker: `FRONTIER SURVEY • CELL ${cursor.cx}, ${cursor.cz} • RING ${cell.ring ?? 0}`,
    title: 'A place the map has not finished',
    tabs: '',
    content: `<div class="map-layout">
      <div class="map-board frontier-board">
        <svg viewBox="-2 -2 54 54" role="img" aria-label="Generated frontier cell schematic">
          <g fill="none" stroke="#59695e" stroke-width=".25" opacity=".3">${grid}</g>
          ${corridors}${nodes}
          <text x="25" y="3.2" text-anchor="middle" font-size="1.75" fill="#27334c">N ↑  •  0.625 m samples  •  50 m cell edge</text>
        </svg>
      </div>
      <aside class="map-detail">
        <span class="map-tag">${esc(cell.grammar?.id || 'frontier')} • ${esc(cell.grammar?.arrangement || 'maintenance gallery')}</span>
        <h3>${esc(cell.biome?.name || cell.biome?.id || 'Unnamed frontier')}</h3>
        <p><strong>${esc(ROOM_BLURB[cell.grammar?.id] || 'A traversable fragment beyond the authored belt.')}</strong></p>
        <div class="stamp-row">
          <span class="fact-stamp">${open.length} matching ports</span>
          <span class="fact-stamp">${cell.fallback ? 'maintenance fallback' : 'primary layout'}</span>
          <span class="fact-stamp">${cell.validation?.ok === false ? 'validation failed' : 'validated'}</span>
          <span class="fact-stamp">${visited} cells surveyed</span>
          <span class="fact-stamp">${grammars.length}/9 grammars</span>
        </div>
        <div class="route-list" style="margin-top:12px">
          <div class="route-item"><strong>Ports agree in either load order</strong>Position, height, water direction and path type come from a shared unordered edge key.</div>
          <div class="route-item"><strong>Guaranteed return</strong>The spanning backbone always connects back to the outbound apron; a dry maintenance gallery repairs a failed candidate.</div>
          <div class="route-item"><strong>Why it stays navigable</strong>Clear width ≥ 1.6 m, step ≤ 0.26 m, head clearance ≥ 1.4 m and a 2.5 m refuge landing are checked before the cell is admitted.</div>
        </div>
        <div class="seed-grid" style="margin-top:14px">${moveButtons}</div>
        <button class="btn btn-primary" data-frontier-return style="margin-top:12px">Return to the last dry anchor</button>
        <p class="field-note" style="margin-top:10px">Seed ${s.seed} • generator v${cell.version}. Returning is always free; an unfamiliar edge never traps Purl.</p>
      </aside>
    </div>`,
    footer: `<span class="fact-stamp">frontier generation v${cell.version} • best ring ${s.frontier.bestRing}/8</span><button class="btn btn-small" data-panel-action="close">Fold the survey ledger</button>`,
  };
}

const ROOM_BLURB = {
  crossing: 'A safe exit waits in view across a gap; raft tow, counterweight and a resting Bridle give three answers.',
  pursuit: 'Columns split a scent bed; a hunter must take the side while a small animal takes the centre drain.',
  husbandry: 'Three dry troughs wait around an old nursery tree. Water one first and the next return reveals who came.',
  acoustic: 'Hanging lids, two shadows and a deep line ask for the quatrain interval rather than a fast tap.',
  'garden-ruin': 'Four square beds, one already overtaken. Replant, sample, or invite a pollinator to what remains.',
  'fallen-conduit': 'A cable feeds a lift, a brood lamp and a mill. Two can run at once; a bypass or social answer serves the third.',
  'moving-shelter': 'Canopy shadows slide on an old rail. Anchor it, follow it, and keep a permanent chamber at the far end.',
  'service-station': 'A forgotten household left a pump and a tool rack. Match the worn outlines to earn a remote connection.',
  'high-access': 'An updraft opens the horizon. Repair the sight tube, ride the cage, or release a kite to map what is below.',
};

export function renderSmallStories(app) {
  const s = app.state;
  const start = s.seed % SMALL_STORIES.length;
  const selected = Array.from({ length: 8 }, (_, i) => SMALL_STORIES[(start + i) % SMALL_STORIES.length]);
  const cards = selected.map((story) => {
    const done = s.smallStories.done.includes(story.id);
    return `<article class="plan-card ${done ? 'selected' : ''}">
      <span class="panel-kicker">${esc(story.place).toUpperCase()} DETOUR • ${done ? 'IN THE ROUTINE' : 'SEEDED AVAILABLE'}</span>
      <h4>${esc(story.name)}</h4><p>${esc(story.line)}</p>
      ${done ? `<span class="tag">${esc(story.result)}</span>` : `<button class="btn btn-small" data-small-story="${story.id}">${esc(story.action)}</button>`}
      ${story.id === 'unnamed_fruit' && !done ? `<input id="small-nickname" type="text" maxlength="30" placeholder="A private local nickname" style="width:100%;min-height:40px;margin-top:8px;border:1px solid #927255;background:#fff9e9;padding:7px;border-radius:4px 10px 4px 10px">` : ''}
    </article>`;
  }).join('');
  return {
    kicker: `TWELVE SMALL DETOURS • EIGHT SEEDED HERE • ${s.smallStories.done.length} SET IN THE ROUTINE`,
    title: 'The moments between chapters',
    tabs: '',
    content: `<div class="notice">These are optional household, water, field and late situations. The seed chooses eight; every one keeps a visible change, a small line or gesture, and no moral score. A few also supply routes to brass tickets.</div><div class="plan-grid">${cards}</div>`,
    footer: `<span class="fact-stamp">local nickname in journal only: ${esc(s.smallStories.nicknames.at(-1)?.name || 'none yet')}</span><button class="btn btn-small" data-panel-action="close">Close board</button>`,
  };
}
