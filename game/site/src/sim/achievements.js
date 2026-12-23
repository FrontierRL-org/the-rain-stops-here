import { ACHIEVEMENTS } from '../content/world.js';

function ledgerEvents(state) {
  return state.film?.ledger || [];
}

export function hasEvent(state, type) {
  return ledgerEvents(state).some((event) => event.type === type);
}

export function countEvents(state, type) {
  return ledgerEvents(state).filter((event) => event.type === type).length;
}

function countDays(state, predicate) {
  return new Set(ledgerEvents(state).filter(predicate).map((e) => e.day)).size;
}

const STATE_RULES = {
  cup_first: (s) => s.plant.firstCause === 'cup',
  gutter_first: (s) => s.plant.firstCause === 'gutter',
  kettle_heated: (s) => s.station.kettleHeated,
  shared_meal_two: (s) => s.home.sharedMeals > 0,
  rain_full_tank: (s) => s.farm.fullTankFromRain,
  seven_flags: (s) => countDays(s, (e) => ['flag_raised', 'salute_raise'].includes(e.type)) >= 7,
  six_recipes: (s) => Object.values(s.station.recipesServed).filter((n) => n > 0).length >= 6,
  quiet_return: (s) => s.station.quietReturn,
  ten_dry_ingredients: (s) => Object.values(s.inventory.dryStorage).filter((n) => n > 0).length >= 10,
  same_favourite_twice: (s) => hasEvent(s, 'same_favourite_twice'),
  lamplit_return: (s) => s.station.lamplitReturn,
  ilex_relief: (s) => hasEvent(s, 'ilex_relief'),
  archive_sprout: (s) => hasEvent(s, 'archive_sprout') || Boolean(s.orchard.displayChoices?.length),
  four_crops_bed: (s) => Object.values(s.farm.cropsHarvestedToday || {}).some((arr) => arr.length >= 4),
  lost_pepper: (s) => hasEvent(s, 'lost_pepper'),
  pollinator_harvest: (s) => hasEvent(s, 'pollinator_harvest'),
  storm_pea_cooked: (s) => hasEvent(s, 'storm_pea_cooked'),
  warm_pepper: (s) => hasEvent(s, 'warm_pepper'),
  gravity_twelve: (s) => (s.plots.filter((p) => p.wateredByGravity).length >= 12) || hasEvent(s, 'gravity_twelve'),
  stable_graft_seed: (s) => s.farm.graftSeeds.length > 0,
  salt_pear: (s) => hasEvent(s, 'salt_pear'),
  homegrown_ink: (s) => hasEvent(s, 'homegrown_ink'),
  three_casts: (s) => s.inventory.archive.casts >= 3,
  return_to_stand: (s) => hasEvent(s, 'return_to_stand'),
  bridle_lifts: (s) => hasEvent(s, 'bridle_lifts') || s.migration.outcome !== null,
  awl_trust: (s) => hasEvent(s, 'awl_trust'),
  sailback_ride: (s) => hasEvent(s, 'sailback_ride'),
  crab_exchange: (s) => hasEvent(s, 'crab_exchange'),
  beetle_breakfast: (s) => hasEvent(s, 'beetle_breakfast'),
  migration_count_quiet: (s) => hasEvent(s, 'migration_count_quiet') || s.migration.count === 'quiet',
  moth_shelter: (s) => hasEvent(s, 'moth_shelter'),
  snail_path: (s) => hasEvent(s, 'snail_path'),
  nursery_hatch: (s) => hasEvent(s, 'nursery_hatch'),
  family_through: (s) => hasEvent(s, 'family_through') || s.migration.outcome === 'survived',
  rear_guard_return: (s) => hasEvent(s, 'rear_guard_return'),
  five_species_day: (s) => Object.values(s.farm.cropsHarvestedToday || {}).some((v) => v.length >= 5) || hasEvent(s, 'five_species_day'),
  best_strike: (s) => s.lungworks.bestStrike,
  three_gust_gates: (s) => s.lungworks.ventGustsSurvived >= 3,
  coin_sky: (s) => hasEvent(s, 'coin_sky'),
  redirect_charge: (s) => hasEvent(s, 'redirect_charge'),
  weighted_knock: (s) => hasEvent(s, 'weighted_knock'),
  echo_arch: (s) => s.salt.echoSolved,
  mosaic_swimmer: (s) => s.salt.mosaicComplete,
  chair_eleven: (s) => s.salt.chairInspected,
  turnover_witnessed: (s) => s.invariant.turnoverWitnessed,
  human_measure: (s) => s.clues.gateCastSolved,
  frontier_eight_return: (s) => s.frontier.bestRing >= 8 && s.frontier.returnedFrom.includes('frontier'),
  nine_grammars: (s) => s.frontier.grammarsSeen.length >= 9,
  fen_landing: (s) => s.mantle.fenLandingBuilt || ['landing', 'window', 'outdoor'].includes(s.mantle.fenArrangement),
  two_stone_pledge: (s) => s.clues.twoStonePledge,
  supper_saved: (s) => s.mantle.supperChoice === 'meal' || s.mantle.supperChoice === 'invitations',
  traveling_custody: (s) => s.mantle.custody === 'traveling',
  three_services: (s) => new Set(s.home.servicesActive.filter((id) => ['kitchen', 'ferry_pier', 'raised_bridge', 'school', 'pavilion', 'signal_house', 'public_garden'].includes(id))).size >= 3,
  courier_high_path: (s) => hasEvent(s, 'courier_high_path'),
  guest_bed_night: (s) => s.calendar.sleeps > 0 && s.residents.fen.state === 'resident',
  late_reply_bench: (s) => s.stationBench.lateReplyAchieved,
  oru_shade: (s) => s.clues.oruShadeEarned,
  oru_altered_pattern: (s) => s.clues.oruLearned && Boolean(s.clues.oruPattern?.source === 'player'),
  gallery_envelope: (s) => s.clues.envelopeSetDown,
  resident_project: (s) => s.home.projects.some((p) => p.completed),
  three_lit_homes: (s) => s.home.inhabited >= 3 && s.home.lampsLit >= 3,
  seasonal_crossing: (s) => Boolean(s.home.structures.some((b) => b.planId === 'raised_bridge' && b.active) || s.migration.plan === 'seasonal'),
  elevated_service: (s) => s.engine.service === 'elevated' || Boolean(s.home.structures.some((b) => b.planId === 'raised_bridge' && b.active)),
  policy_stairs: (s) => s.engine.waterPolicy === 'stairs',
  policy_rain: (s) => s.engine.waterPolicy === 'rain',
  policy_sky: (s) => s.engine.waterPolicy === 'sky',
  ending_rest: (s) => s.engine.finalAction === 'rest' && s.engine.finalCommitted,
  living_ending: (s) => s.engine.finalCommitted && ['I', 'II', 'III', 'IV', 'V'].every((id) => s.story[id].cursor >= 5),
  full_screening: (s) => s.film.fullScreening,
  two_seed_responses: (s) => {
    const evidence = s.achievements.profileEvidence || [];
    const responses = new Set(evidence.filter((e) => e.completed).map((e) => `${e.seed}:${e.reply}`));
    const seeds = new Set(evidence.filter((e) => e.completed).map((e) => e.seed));
    return seeds.size >= 2 && new Set(evidence.map((e) => e.reply)).size >= 2 && responses.size >= 2;
  },
  oneway_ending: (s) => s.mode === 'oneWay' && s.engine.finalCommitted,
  postscript_care: (s) => hasEvent(s, 'postscript_care'),
};

const DIRECT_EVENT_KEYS = new Set([
  'grammar_seen', 'pollinator_harvest', 'lost_pepper', 'homegrown_ink', 'salt_pear',
  'awl_trust', 'sailback_ride', 'crab_exchange', 'beetle_breakfast', 'moth_shelter',
  'snail_path', 'nursery_hatch', 'rear_guard_return', 'coin_sky', 'redirect_charge',
  'weighted_knock', 'courier_high_path', 'postscript_care',
]);

export function achievementMet(state, achievement) {
  const rule = STATE_RULES[achievement.key];
  if (rule) return Boolean(rule(state));
  if (DIRECT_EVENT_KEYS.has(achievement.key)) return hasEvent(state, achievement.key);
  return hasEvent(state, achievement.key);
}

export function evaluateAchievements(state) {
  const now = state.achievements;
  const earned = new Set([...(now.run || []), ...(now.profile || [])]);
  const newly = [];
  const events = [];
  for (const achievement of ACHIEVEMENTS) {
    if (earned.has(achievement.id)) continue;
    if (!achievementMet(state, achievement)) continue;
    earned.add(achievement.id);
    now.run = [...new Set([...(now.run || []), achievement.id])];
    now.profile = [...new Set([...(now.profile || []), achievement.id])];
    newly.push(achievement.id);
    events.push({ type: 'achievement', id: achievement.id, name: achievement.name, category: achievement.category });
  }
  now.evaluatedThroughEvent = ledgerEvents(state).length;
  return { newly, events };
}

export function achievementViews(state, includeSpoilers = false) {
  const earned = new Set(state.achievements.run || []);
  return ACHIEVEMENTS.map((achievement) => {
    const got = earned.has(achievement.id);
    const concealed = achievement.hidden && !got && !includeSpoilers;
    return {
      ...achievement,
      earned: got,
      displayName: concealed ? 'A sealed brass ticket' : achievement.name,
      criteria: concealed ? 'Keep walking. This impression has not been stamped yet.' : criteriaText(achievement.key),
    };
  });
}

export function criteriaText(key) {
  return {
    cup_first: 'Deliver the first water to the roof plant with the cup.',
    gutter_first: 'Let the cleared gutter open the first plant.',
    kettle_heated: 'Seat the nut, join the pipe and heat the kettle with Ilex.',
    shared_meal_two: 'Share a home-cooked serving at two occupied seats.',
    rain_full_tank: 'Fill the station tank entirely from catchment rain.',
    seven_flags: 'Raise the flag on seven different evenings.',
    six_recipes: 'Serve six learned recipes across the household.',
    quiet_return: 'Return after dark without waking a sleeping guest.',
    ten_dry_ingredients: 'Keep ten different ingredients in dry storage.',
    same_favourite_twice: 'Share the same favourite twice with one guest.',
    lamplit_return: 'Arrive from the wild to find a resident’s lamp lit.',
    ilex_relief: 'Train a consenting guest to take Ilex’s shift.',
    archive_sprout: 'Bring an ordinary archive accession into growth.',
    four_crops_bed: 'Harvest four distinct crops in one day.',
    lost_pepper: 'Restore a lost pepper’s light cycle and recover it.',
    pollinator_harvest: 'Harvest a bed after a beneficial pollinator visit.',
    storm_pea_cooked: 'Open a storm pea and cook with it.',
    warm_pepper: 'Ripen a bell pepper over a waste heat line.',
    gravity_twelve: 'Irrigate twelve occupied beds by flowing water.',
    stable_graft_seed: 'Grow stable seed from a compatible graft.',
    salt_pear: 'Grow a salt-tolerant light pear.',
    homegrown_ink: 'Use homegrown ink to record a frontier discovery.',
    three_casts: 'Seat all three organic feeding casts.',
    return_to_stand: 'Return to the Last Bell on a later morning after choosing its care.',
    bridle_lifts: 'See the living canopy bridge raise itself.',
    awl_trust: 'Leave an escape, free the trapped limb and meet the awl again.',
    sailback_ride: 'Accept a trusted Sailback’s offered back.',
    crab_exchange: 'Trade a glazed shard for an object a tile crab borrowed.',
    beetle_breakfast: 'Follow the first-pancake route and feed the cuff beetles.',
    migration_count_quiet: 'Complete the migration report without injuring an animal.',
    moth_shelter: 'Let a mirror moth follow lamplight home in rain.',
    snail_path: 'Let a cartographer snail uncover a path you had not walked.',
    nursery_hatch: 'Stay beneath the milky leaves for the first hatch.',
    family_through: 'Keep the migrating family together through the crossing.',
    rear_guard_return: 'Bring the separated juvenile back to its herd.',
    five_species_day: 'Host five distinct wild species in the household on one day.',
    best_strike: 'Split a Lungworks vein on its best contact point.',
    three_gust_gates: 'Cross three distinct Lungworks gust gates unharmed.',
    coin_sky: 'Look up from the bottom of the hollow chimney.',
    redirect_charge: 'Use hook or line to turn a charge toward soft ground.',
    weighted_knock: 'Let a hunter investigate a weighted knock instead of you.',
    echo_arch: 'Match the delayed Salt arch by sound or its luminous trace.',
    mosaic_swimmer: 'Complete the deep-end mosaic and compare its proportions to the pool.',
    chair_eleven: 'Count both rows and the repaired eleventh seat in the Invariant plan.',
    turnover_witnessed: 'Watch one complete Invariant turnover.',
    human_measure: 'Compare the mismatched human handles with the drawing and tracks.',
    frontier_eight_return: 'Walk beyond the eighth frontier ring and come back to a known anchor.',
    nine_grammars: 'Meet all nine distinct frontier room grammars.',
    fen_landing: 'Prepare a route Fen uses freely without help.',
    two_stone_pledge: 'Exchange the two black pebbles, one with a window-like inclusion.',
    supper_saved: 'Save the meal, invitations or cloth when a storm takes the table.',
    traveling_custody: 'Open a loop key that travels between households.',
    three_services: 'Keep three distinct public services working over connected routes.',
    courier_high_path: 'Receive a courier delivery along a repaired high path.',
    guest_bed_night: 'Give a traveler a bed and sleep through a night.',
    late_reply_bench: 'Obtain a deliberately late reply at the I3 teaching bench.',
    oru_shade: 'Learn a three-exchange pattern and earn Oru’s patch of shade.',
    oru_altered_pattern: 'Let Oru learn a variation the player actually invented.',
    gallery_envelope: 'Set the invitation envelope down at the far gallery.',
    resident_project: 'Finish a resident-proposed public project.',
    three_lit_homes: 'Light every window in a settlement of at least three households.',
    seasonal_crossing: 'Build or test a seasonal crossing with a clear interval.',
    elevated_service: 'Keep an elevated span above the migration route.',
    policy_stairs: 'Commit the rising-water policy at the last evening.',
    policy_rain: 'Commit the moving-reservoir policy.',
    policy_sky: 'Commit the high-basin policy.',
    ending_rest: 'Choose to sit for the final inspection gesture.',
    living_ending: 'Record all five thread dispositions in one closing evening.',
    full_screening: 'Finish an uninterrupted first film screening.',
    two_seed_responses: 'Complete two distinct seeds with different far-bank replies.',
    oneway_ending: 'Reach a living ending on a One-Way Ticket.',
    postscript_care: 'Perform one ordinary act of care after the film.',
  }[key] || 'A real act in the valley leaves this impression.';
}
