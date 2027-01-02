import Decimal from 'break_infinity.js';
import { AGENTS, type AgentEffect, type AgentRole } from './agents';
import { CONFIG } from './config';
import { PLUGIN_BY_ID, PLUGIN_IDS, PLUGINS, type Effect, type PluginId } from './plugins';
import { newGame, noPlugins, type GameState } from './state';
import { TECH_BY_ID, type TechEffect, type TechId } from './techs';

function pluginMultiplier(s: GameState, kind: 'keyMult' | 'codeMult'): Decimal {
  return PLUGINS.reduce(
    (total, { id, effect }) =>
      effect.kind === kind ? total.mul(Decimal.pow(effect.perLevel, s.plugins[id])) : total,
    new Decimal(1),
  );
}

type EffectOf<K extends TechEffect['kind']> = Extract<TechEffect, { kind: K }>;

/** Effects of this kind among the technologies owned. */
function techEffects<K extends TechEffect['kind']>(s: GameState, kind: K): EffectOf<K>[] {
  return s.techs
    .map((id) => TECH_BY_ID[id].effect)
    .filter((effect): effect is EffectOf<K> => effect.kind === kind);
}

/** Production multiplier for a project with this many submitted lines. */
function multiplierAt(lines: Decimal): Decimal {
  if (lines.lt(CONFIG.featureLines)) return new Decimal(1);
  const multiplier = lines
    .div(CONFIG.featureLines)
    .pow(CONFIG.featureExponent)
    .mul(CONFIG.featureStep);
  return Decimal.min(multiplier, CONFIG.featureMaxMultiplier);
}

/** The reverse: lines a project must submit to reach this multiplier, if it can. */
function linesFor(multiplier: Decimal): Decimal {
  if (multiplier.gt(CONFIG.featureMaxMultiplier)) return new Decimal(Infinity);
  return multiplier
    .div(CONFIG.featureStep)
    .pow(1 / CONFIG.featureExponent)
    .mul(CONFIG.featureLines);
}

/** One multiplier from all the lines submitted: small features do not stack up. */
export function featureMultiplier(s: GameState): Decimal {
  return multiplierAt(s.submittedLines).mul(1 + agentTotal(s, 'featureBonus'));
}

export function hasAgents(s: GameState): boolean {
  return techEffects(s, 'agents').length > 0;
}

/** Sum of what the hired agents of this kind bring. */
function agentTotal(s: GameState, kind: Exclude<AgentEffect['kind'], 'fewerBugs'>): number {
  return AGENTS.reduce(
    (total, { id, effect }) =>
      effect.kind === kind && 'perAgent' in effect ? total + effect.perAgent * s.agents[id] : total,
    0,
  );
}

export function agentCount(s: GameState): number {
  return AGENTS.reduce((n, { id }) => n + s.agents[id], 0);
}

export function agentCapacity(s: GameState): number {
  return hasAgents(s) ? CONFIG.agentCapacity + s.features : 0;
}

/** Prices are whole cents. */
function price(base: number, level: number): Decimal {
  return Decimal.pow(CONFIG.costGrowth, level).mul(base * 100).round().div(100);
}

/** The same for every role, so that the choice is only about the team. */
export function agentCost(s: GameState): Decimal {
  return price(CONFIG.agentCost, agentCount(s));
}

export function canHire(s: GameState): boolean {
  return agentCount(s) < agentCapacity(s) && s.money.mul(1 + 1e-9).gte(agentCost(s));
}

export function hire(s: GameState, role: AgentRole): GameState {
  if (!canHire(s)) return s;
  return {
    ...s,
    money: Decimal.max(0, s.money.sub(agentCost(s))),
    agents: { ...s.agents, [role]: s.agents[role] + 1 },
  };
}

/** Sum over plugins of this kind of level × `value(effect)`. */
function pluginTotal<K extends Effect['kind']>(
  s: GameState,
  kind: K,
  value: (effect: Extract<Effect, { kind: K }>) => number,
): number {
  return PLUGINS.reduce(
    (total, { id, effect }) =>
      effect.kind === kind
        ? total + s.plugins[id] * value(effect as Extract<Effect, { kind: K }>)
        : total,
    0,
  );
}

/** What the current typing streak multiplies keystrokes by. */
export function comboMultiplier(s: GameState): number {
  const full = pluginTotal(s, 'combo', (e) => e.perLevel);
  return 1 + (full * s.combo) / CONFIG.comboKeys;
}

/** Everything that multiplies code, typed or automated. */
function codeMultiplier(s: GameState): Decimal {
  const levels = PLUGIN_IDS.reduce((n, id) => n + s.plugins[id], 0);
  return pluginMultiplier(s, 'codeMult')
    .mul(1 + levels * pluginTotal(s, 'perPluginLevel', (e) => e.perLevel))
    .mul(1 + agentTotal(s, 'code'))
    .mul(featureMultiplier(s));
}

/** The prompt needs an AI to read it. */
export function hasPrompt(s: GameState): boolean {
  return s.plugins.aigen > 0;
}

/** `prompting`: the player types in the prompt rather than in the editor. */
export function codePerKey(s: GameState, prompting = false): Decimal {
  const macro = codePerSecond(s).mul(pluginTotal(s, 'macro', (e) => e.seconds));
  return pluginMultiplier(s, 'keyMult')
    .mul(codeMultiplier(s))
    .add(macro)
    .mul(comboMultiplier(s))
    .mul(prompting && hasPrompt(s) ? CONFIG.promptMultiplier : 1);
}

/** Automated code only; typing comes on top. */
export function codePerSecond(s: GameState): Decimal {
  let total = new Decimal(0);
  for (const { id, effect } of PLUGINS) {
    const level = s.plugins[id];
    if (effect.kind !== 'passive' || level === 0) continue;
    total = total.add(Decimal.pow(effect.perLevel, level - 1).mul(effect.base));
  }
  return total.mul(codeMultiplier(s));
}

/** Bugs only bother project managers: the first project stays simple. */
export function hasBugs(s: GameState): boolean {
  return hasProjectManagement(s);
}

/** What the debugger and the test agents divide the number of bugs by. */
function bugDivisor(s: GameState): number {
  let divisor = 1;
  for (const { id, effect } of PLUGINS) {
    if (effect.kind === 'fewerBugs') divisor *= effect.divisor ** s.plugins[id];
  }
  for (const { id, effect } of AGENTS) {
    if (effect.kind === 'fewerBugs') divisor *= effect.divisor ** s.agents[id];
  }
  return divisor;
}

/** Automated lines, in the current feature, that bring the nth bug to the player. */
function linesForBug(s: GameState, n: number): Decimal {
  // Relative to what is submitted: pushing a feature too far is what makes it buggy.
  const first = Decimal.max(CONFIG.featureLines, s.submittedLines).mul(CONFIG.bugShare);
  return Decimal.pow(n * bugDivisor(s), 1 / CONFIG.bugExponent).mul(first);
}

/** Bugs that got past the debugger and the test agents, fixed by hand or not. */
function bugsFound(s: GameState): number {
  if (!hasBugs(s)) return 0;
  const ratio = s.autoLines.div(linesForBug(s, 1)).mul(1 + 1e-9);
  return Math.floor(Decimal.min(ratio.pow(CONFIG.bugExponent), 1e15).toNumber());
}

export function openBugs(s: GameState): number {
  return Math.max(0, bugsFound(s) - s.fixedBugs);
}

/** Paid for a bug fixed by hand, at the income of the moment, bugs included. */
export function bugReward(s: GameState): Decimal {
  return moneyPerSecond(s).mul(CONFIG.bugRewardSeconds);
}

/** One bug less until the feature is submitted. Easy at first, hopeless once output explodes. */
export function fixBug(s: GameState): GameState {
  if (openBugs(s) === 0) return s;
  const reward = bugReward(s);
  return {
    ...s,
    money: s.money.add(reward),
    runMoney: s.runMoney.add(reward),
    fixedBugs: s.fixedBugs + 1,
  };
}

/** Share of the income lost to bugs. */
export function bugLoss(s: GameState): number {
  return Math.min(CONFIG.bugMaxLoss, openBugs(s) * CONFIG.bugLoss);
}

/** Every open file earns the full income: that is multitasking. */
export function openFiles(s: GameState): number {
  return PLUGINS.reduce((n, p) => n + (p.effect.kind === 'openFile' ? s.plugins[p.id] : 0), 1);
}

export function ticketValue(s: GameState): Decimal {
  return techEffects(s, 'moneyMult')
    .reduce(
      (total, { factor }) => total.mul(factor),
      new Decimal(CONFIG.ticketValue * openFiles(s)),
    )
    .mul(1 + agentTotal(s, 'money'))
    .mul(1 - bugLoss(s));
}

/** Tickets progressing side by side: they all finish together. */
export function parallelTickets(s: GameState): number {
  return 1 + techEffects(s, 'parallelTicket').length;
}

export function ticketsPerSecond(s: GameState): Decimal {
  return codePerSecond(s).div(CONFIG.ticketCost).mul(parallelTickets(s));
}

export function moneyPerSecond(s: GameState): Decimal {
  return ticketsPerSecond(s).mul(ticketValue(s));
}

/**
 * Spends lines of code on tickets. Money comes in with every line, so the first keystroke
 * already pays; tickets are counted in bulk, never simulated one by one.
 */
function workOnTickets(s: GameState, code: Decimal): GameState {
  const cost = CONFIG.ticketCost;
  const work = s.ticketProgress.add(code);
  // The epsilon keeps rounding from holding back a ticket that is really finished.
  const rounds = work.div(cost).add(1e-9).floor();
  const progress = Decimal.max(0, work.sub(rounds.mul(cost)));
  const finished = rounds.mul(parallelTickets(s));
  const earned = code.div(cost).mul(parallelTickets(s)).mul(ticketValue(s));
  return {
    ...s,
    // Past ~1e16 the remainder is only rounding noise.
    ticketProgress: progress.lt(cost) ? progress : new Decimal(0),
    money: s.money.add(earned),
    featureLines: s.featureLines.add(code),
    runMoney: s.runMoney.add(earned),
    runTickets: s.runTickets.add(finished),
    jobsAutomated: s.jobsAutomated.add(finished),
  };
}

/** Every keystroke moves the current ticket at once. */
export function typeKey(s: GameState, prompting = false): GameState {
  const combo = Math.min(CONFIG.comboKeys, s.combo + 1);
  return workOnTickets({ ...s, combo, comboLeft: CONFIG.comboSeconds }, codePerKey(s, prompting));
}

/** Lets time pass at the current rates. */
function produce(s: GameState, seconds: number): GameState {
  const code = codePerSecond(s).mul(seconds);
  const comboLeft = Math.max(0, s.comboLeft - seconds);
  const next = code.gt(0) ? workOnTickets(s, code) : s;
  return {
    ...next,
    autoLines: s.autoLines.add(code),
    combo: comboLeft > 0 ? s.combo : 0,
    comboLeft,
  };
}

/** Shorter steps than this are pointless; it also bounds the work of a long absence. */
const MIN_STEP = 1e-6;

/**
 * Advance the automated part of the simulation. Rates are constant between purchases, so the
 * step is only cut where a rate changes: the frame rate never changes the outcome.
 */
export function tick(s: GameState, seconds: number): GameState {
  if (!(seconds > 0)) return s;
  let state = automate(s);
  for (let left = seconds; left > 0; ) {
    const step = Math.min(left, Math.max(MIN_STEP, secondsToNextAction(state)));
    if (codePerSecond(state).lte(0) && state.comboLeft === 0) break;
    state = automate(produce(state, step));
    left -= step;
  }
  return state;
}

/** Multiplier that automation waits for before submitting. */
function autoSubmitTarget(s: GameState, step: number): Decimal {
  const current = featureMultiplier(s);
  const target = current.mul(step);
  if (isProjectReady(s)) return target;
  // Near the end a full step could be out of reach: aim for what finishes the project.
  const finish = Decimal.max(CONFIG.projectMultiplier, current.mul(CONFIG.featureStep));
  return Decimal.min(target, finish);
}

function cheapestPlugin(s: GameState): PluginId {
  const cost = (id: PluginId) => pluginCost(id, s.plugins[id]);
  return PLUGIN_IDS.filter((id) => isUnlocked(s, id) && !isMaxed(s, id)).reduce((a, b) =>
    cost(b).lt(cost(a)) ? b : a,
  );
}

/** Does everything the owned technologies can do right now. */
function automate(s: GameState): GameState {
  let state = s;
  const [submit] = techEffects(s, 'autoSubmit');
  // Forgive rounding: the last line really is written.
  const reached = nextFeatureMultiplier(s).mul(1 + 1e-9);
  if (submit && reached.gte(autoSubmitTarget(s, submit.step))) state = submitFeature(state);
  if (techEffects(s, 'autoBuy').length === 0) return state;
  for (;;) {
    const next = buy(state, cheapestPlugin(state));
    if (next === state) return state;
    state = next;
  }
}

/** Until something changes the rates by itself; Infinity when nothing will. */
function secondsToNextAction(s: GameState): number {
  let seconds = Infinity;
  const wait = (missing: Decimal, rate: Decimal) => {
    if (rate.gt(0)) seconds = Math.min(seconds, missing.div(rate).toNumber());
  };
  if (techEffects(s, 'autoBuy').length > 0) {
    const id = cheapestPlugin(s);
    wait(pluginCost(id, s.plugins[id]).sub(s.money), moneyPerSecond(s));
  }
  const [submit] = techEffects(s, 'autoSubmit');
  if (submit) {
    const target = autoSubmitTarget(s, submit.step).div(1 + agentTotal(s, 'featureBonus'));
    wait(linesFor(target).sub(projectLines(s)), codePerSecond(s));
  }
  // Past the maximum loss, or below what is already fixed, one more bug changes nothing.
  if (hasBugs(s) && bugLoss(s) < CONFIG.bugMaxLoss) {
    const next = Math.max(bugsFound(s), s.fixedBugs) + 1;
    wait(linesForBug(s, next).sub(s.autoLines), codePerSecond(s));
  }
  return seconds;
}

export function pluginCost(id: PluginId, level: number): Decimal {
  const { baseCost, firstCost = baseCost } = PLUGIN_BY_ID[id];
  return level === 0 ? price(firstCost, 0) : price(baseCost, level);
}

export function isUnlocked(s: GameState, id: PluginId): boolean {
  const { unlockedBy, unlockedAt = CONFIG.unlockLevel, effect } = PLUGIN_BY_ID[id];
  if (effect.kind === 'fewerBugs' && !hasBugs(s)) return false;
  return !unlockedBy || s.plugins[unlockedBy] >= unlockedAt;
}

export function isMaxed(s: GameState, id: PluginId): boolean {
  return s.plugins[id] >= (PLUGIN_BY_ID[id].maxLevel ?? Infinity);
}

export function canBuy(s: GameState, id: PluginId): boolean {
  // Ten times $0.001 is a hair below $0.01: forgive rounding.
  const affordable = s.money.mul(1 + 1e-9).gte(pluginCost(id, s.plugins[id]));
  return affordable && isUnlocked(s, id) && !isMaxed(s, id);
}

export function buy(s: GameState, id: PluginId): GameState {
  if (!canBuy(s, id)) return s;
  const level = s.plugins[id];
  return {
    ...s,
    money: Decimal.max(0, s.money.sub(pluginCost(id, level))),
    plugins: { ...s.plugins, [id]: level + 1 },
  };
}

/** The technology can be bought once those before it are owned. */
export function isTechOpen(s: GameState, id: TechId): boolean {
  return (TECH_BY_ID[id].requires ?? []).every((required) => s.techs.includes(required));
}

export function canResearch(s: GameState, id: TechId): boolean {
  return !s.techs.includes(id) && isTechOpen(s, id) && s.projectPoints.gte(TECH_BY_ID[id].cost);
}

export function research(s: GameState, id: TechId): GameState {
  if (!canResearch(s, id)) return s;
  const next = {
    ...s,
    projectPoints: s.projectPoints.sub(TECH_BY_ID[id].cost),
    techs: [...s.techs, id],
  };
  // Points are spent right after a project starts: its starting money must not come too late.
  return { ...next, money: s.money.add(startMoney(next).sub(startMoney(s))) };
}

/** Lines written since the project started, all features included. */
export function projectLines(s: GameState): Decimal {
  return s.submittedLines.add(s.featureLines);
}

/** Multiplier the project would have if the feature were submitted now. */
export function nextFeatureMultiplier(s: GameState): Decimal {
  return multiplierAt(projectLines(s)).mul(1 + agentTotal(s, 'featureBonus'));
}

/** How many times faster submitting now would make production. */
function featureGain(s: GameState): Decimal {
  // Forgive rounding: the last line really is written.
  return nextFeatureMultiplier(s).div(featureMultiplier(s)).mul(1 + 1e-9);
}

/** Lines the project must reach before the next feature can be submitted. */
export function featureTarget(s: GameState): Decimal {
  return linesFor(multiplierAt(s.submittedLines).mul(CONFIG.featureStep));
}

export function canSubmitFeature(s: GameState): boolean {
  return featureGain(s).gte(CONFIG.featureStep);
}

/** The small reset: money, plugins and bugs go, production is multiplied until the project ships. */
export function submitFeature(s: GameState): GameState {
  if (!canSubmitFeature(s)) return s;
  const plugins = noPlugins();
  for (const effect of techEffects(s, 'keepPlugins')) {
    for (const id of effect.plugins) plugins[id] = s.plugins[id];
  }
  return {
    ...s,
    money: startMoney(s),
    ticketProgress: new Decimal(0),
    featureLines: new Decimal(0),
    autoLines: new Decimal(0),
    fixedBugs: 0,
    plugins,
    submittedLines: projectLines(s),
    features: s.features + 1,
  };
}

/** The first shipped project turns the developer into a Project Manager. */
export function hasProjectManagement(s: GameState): boolean {
  return s.prestiges > 0;
}

export interface ProjectSize {
  /** 0 for the normal size: its features are enough. */
  lines: number;
  points: number;
}

/** Sizes the project can ship at, smallest first. */
export function projectSizes(s: GameState): ProjectSize[] {
  return [
    { lines: 0, points: 1 },
    ...techEffects(s, 'projectSize').map(({ lines, points }) => ({ lines, points })),
  ].sort((a, b) => a.lines - b.lines);
}

/** The project can ship: its features multiply production enough. */
export function isProjectReady(s: GameState): boolean {
  // Automation submits right at the limit: forgive a bit more rounding than it does.
  return featureMultiplier(s).mul(1 + 1e-8).gte(CONFIG.projectMultiplier);
}

/** Project Points for shipping now; going past the last size gives nothing more. */
export function prestigeGain(s: GameState): number {
  if (!isProjectReady(s)) return 0;
  const lines = projectLines(s);
  return projectSizes(s).reduce((gain, size) => (lines.gte(size.lines) ? size.points : gain), 0);
}

export function startMoney(s: GameState): Decimal {
  return new Decimal(techEffects(s, 'startMoney').reduce((n, { amount }) => n + amount, 0));
}

/** Resets the project; everything listed below survives. */
export function prestige(s: GameState): GameState {
  const gain = prestigeGain(s);
  if (gain < 1) return s;
  return {
    ...newGame(),
    money: startMoney(s),
    projectPoints: s.projectPoints.add(gain),
    techs: s.techs,
    jobsAutomated: s.jobsAutomated,
    prestiges: s.prestiges + 1,
    seenViews: s.seenViews,
  };
}

export interface OfflineReport {
  seconds: number;
  money: Decimal;
  tickets: Decimal;
}

export function applyOffline(
  s: GameState,
  awaySeconds: number,
): { state: GameState; report: OfflineReport } {
  const seconds = Math.min(Math.max(0, awaySeconds), CONFIG.offlineCapSeconds);
  const state = tick(s, seconds * CONFIG.offlineEfficiency);
  return {
    state,
    report: {
      seconds,
      money: state.money.sub(s.money),
      tickets: state.runTickets.sub(s.runTickets),
    },
  };
}
