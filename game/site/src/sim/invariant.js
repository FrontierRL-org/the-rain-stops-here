import { SIGNAL_MINUTE } from '../content/world.js';

export const INVARIANT_TICKS_PER_LOOP = 3600;
export const INVARIANT_RATE_HZ = 60;
export const INVARIANT_SAMPLES_48K = 2_880_000;

export const INVARIANT_EVENTS = [
  { at: 0.0, id: 'start', caption: 'Second hand vertical. The clock reads 18:11.' },
  { at: 3.2, id: 'hum', caption: 'A fluorescent hum settles down a minor third.' },
  { at: 7.5, id: 'dust', caption: 'Dust enters a small triangular shaft.' },
  { at: 11.8, id: 'drop', caption: 'A drop falls and divides on the lower lip.' },
  { at: 15.0, id: 'bus', caption: 'A green bus crosses left to right.' },
  { at: 21.25, id: 'handle', caption: 'Someone tests the east handle once.' },
  { at: 26.4, id: 'bird', caption: 'A brown bird lands beside the paper cup.' },
  { at: 31.0, id: 'hops', caption: 'Two hops. Its shadow falls the wrong way.' },
  { at: 37.8, id: 'laugh', caption: 'A soft two-note laugh behind the door.' },
  { at: 42.1, id: 'leaves', caption: 'The bird leaves. A faint grid shows in the wood.' },
  { at: 49.0, id: 'brakes', caption: 'Brake lights turn the cup briefly orange.' },
  { at: 55.6, id: 'pressure', caption: 'A pressure sound like a kettle about to whistle.' },
  { at: 59.9, id: 'last-light', caption: 'The second hand approaches vertical.' },
];

export function minuteFrame(tick) {
  if (!Number.isFinite(tick)) return 0;
  const whole = Math.trunc(tick) % INVARIANT_TICKS_PER_LOOP;
  return whole < 0 ? whole + INVARIANT_TICKS_PER_LOOP : whole;
}

export function invariantAt(tick) {
  const frame = minuteFrame(tick);
  const t = frame / INVARIANT_RATE_HZ;
  const smooth = (a, b, x) => {
    const f = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return f * f * (3 - 2 * f);
  };
  const drop = t < 11.8 ? 0.86 - 0.02 * Math.sin(t * 2.7) : Math.min(1, 0.86 + (t - 11.8) * 0.45);
  const busProgress = smooth(14.7, 19.2, t) * 2 - 1;
  const handleTest = Math.sin(Math.max(0, Math.min(1, (t - 21.0) / 0.9)) * Math.PI);
  const birdVisible = t >= 26.4 && t < 42.1;
  const birdHop = t < 31.0 ? 0 : (t < 31.8 ? Math.abs(Math.sin((t - 31) * Math.PI / 0.8)) : 0);
  const birdTilt = t >= 37.8 && t < 42.1 ? smooth(37.8, 38.6, t) : 0;
  const birdOff = t >= 42.1 ? Math.min(1, (t - 42.1) / 1.2) : 0;
  const sleeve = t < 49.0 ? 1 - 0.1 * smooth(7.3, 8.2, t) * (1 - smooth(8.2, 9.3, t)) : 0.72 - smooth(49, 50, t) * 0.65;
  const brake = t >= 48.6 && t < 51.2 ? Math.sin((t - 48.6) / 2.6 * Math.PI) : 0;
  const hum = 0.55 + 0.45 * smooth(2.8, 3.6, t) + 0.06 * Math.sin(t * 2.1);
  const clockSecond = (t * 1) % 60;
  const secondHandAngle = clockSecond * Math.PI / 30;
  const minuteHandAngle = (-35 + t / 60 * 1) * Math.PI / 30;
  const activeEvent =
    [...INVARIANT_EVENTS].reverse().find((event) => t >= event.at) || INVARIANT_EVENTS[0];
  return {
    frame, t, secondHandAngle, minuteHandAngle,
    dropY: drop,
    busProgress, busVisible: t >= 14.6 && t <= 19.4,
    handleTest,
    birdVisible, birdHop, birdTilt, birdOff,
    sleeve, brake, hum,
    dust: t >= 7.5 && t < 13 ? 1 : 0,
    warmShift: t >= 48.6 && t < 51.2 ? brake : 0,
    activeEvent,
    turnover: t >= 59.9 ? 1 : 0,
  };
}

export function invariantEventsBetween(fromTick, toTick) {
  const a = minuteFrame(fromTick);
  const b = minuteFrame(toTick);
  const total = toTick - fromTick;
  const events = [];
  if (total >= INVARIANT_TICKS_PER_LOOP) {
    return INVARIANT_EVENTS.map((event) => ({ ...event, crossed: true }));
  }
  for (const event of INVARIANT_EVENTS) {
    const frame = Math.round(event.at * INVARIANT_RATE_HZ);
    const crossed = b >= a ? (frame > a && frame <= b) : (frame > a || frame <= b);
    if (crossed) events.push({ ...event, crossed: true });
  }
  return events;
}

// Observational counters are analytic; no accumulated particles or random
// state are used, so saved phase reproduces exactly.
export function invariantTrace(tick) {
  const s = invariantAt(tick);
  return {
    frame: s.frame,
    clock: `${SIGNAL_MINUTE < 0 ? '18:11' : '18:11'}:${String(Math.floor(s.t)).padStart(2, '0')}`,
    birdVisible: s.birdVisible,
    busVisible: s.busVisible,
    laughPassed: s.t >= 37.8,
    turnover: s.turnover === 1,
    event: s.activeEvent.id,
  };
}

export function resetEnteringInvariant(state) {
  state.invariant.phaseTicks = 0;
  state.invariant.entered = true;
  state.invariant.loops = 0;
  state.invariant.completed = false;
  return 0;
}

export function advanceInvariant(state, ticks) {
  if (!(ticks > 0)) return [];
  const before = minuteFrame(state.invariant.phaseTicks || 0);
  const beforeLoops = Math.floor((state.invariant.phaseTicks || 0) / INVARIANT_TICKS_PER_LOOP);
  const total = (state.invariant.phaseTicks || 0) + ticks;
  const crossed = invariantEventsBetween(state.invariant.phaseTicks || 0, total);
  state.invariant.phaseTicks = total;
  const loops = Math.floor(total / INVARIANT_TICKS_PER_LOOP);
  const events = [];
  for (const event of crossed) {
    events.push({ type: 'invariant-event', ...event });
  }
  if (loops > beforeLoops && loops > (state.invariant.latchedLoops || 0)) {
    state.invariant.loops = loops;
    state.invariant.latchedLoops = loops;
    state.invariant.turnoverWitnessed = true;
    state.invariant.completed = true;
    events.push({
      type: 'invariant-event', id: 'turnover', at: 60,
      caption: 'At 18:12 the hand crosses twelve, the room ticks once and returns to 18:11.',
    });
    events.push({ type: 'invariant-complete', loops });
  }
  state.invariant.currentFrame = before;
  return events;
}
