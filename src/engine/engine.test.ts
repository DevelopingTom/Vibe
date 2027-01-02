import Decimal from 'break_infinity.js';
import { describe, expect, it } from 'vitest';
import { CONFIG } from './config';
import { AGENT_ROLES } from './agents';
import { format, formatMoney } from './format';
import * as g from './game';
import { PLUGIN_IDS, type PluginId } from './plugins';
import { deserialize, serialize } from './save';
import { newGame, noAgents, noPlugins, type GameState } from './state';
import { TECH_BY_ID, TECHS, type TechId } from './techs';

const D = (v: number | string) => new Decimal(v);
/** Line counts below are written for features of 10 000 lines. */
const L = (lines: number) => D(lines).mul(CONFIG.featureLines / 10_000);
const make = (over: Partial<GameState> = {}): GameState => ({ ...newGame(), ...over });

describe('production', () => {
  it('pays every keystroke at once and finishes a ticket after 4500 keys', () => {
    let s = newGame();
    for (let i = 1; i <= 10; i++) {
      s = g.typeKey(s);
      expect(s.ticketProgress.toNumber()).toBeCloseTo(i / 100, 6);
      expect(s.money.toNumber()).toBeCloseTo(i / 1500, 6);
    }
    expect(g.canBuy(s, 'typing')).toBe(false);
    for (let i = 10; i < 149; i++) s = g.typeKey(s);
    expect(g.canBuy(s, 'typing')).toBe(false);
    s = g.typeKey(s);
    expect(g.canBuy(s, 'typing')).toBe(true);
    for (let i = 150; i < 4499; i++) s = g.typeKey(s);
    expect(s.runTickets.toNumber()).toBe(0);
    s = g.typeKey(s);
    expect(s.runTickets.toNumber()).toBe(1);
    expect(s.money.toNumber()).toBeCloseTo(CONFIG.ticketValue);
  });

  it('gives the same result for one long tick and many short ones', () => {
    const start = make({ plugins: { ...noPlugins(), autocomplete: 2, snippets: 1 } });
    let short = start;
    for (let i = 0; i < 1000; i++) short = g.tick(short, 0.1);
    const long = g.tick(start, 100);
    expect(short.money.toNumber()).toBeCloseTo(long.money.toNumber(), 4);
    expect(short.ticketProgress.toNumber()).toBeCloseTo(long.ticketProgress.toNumber(), 4);
  });

  it('multiplies income by the number of open files', () => {
    const at = (multifile: number) =>
      g.moneyPerSecond(make({ plugins: { ...noPlugins(), autocomplete: 1, multifile } })).toNumber();
    expect(at(1)).toBeCloseTo(at(0) * 2);
    expect(at(4)).toBeCloseTo(at(0) * 5);
  });

  it('stays finite far beyond the Number range', () => {
    const s = g.tick(make({ plugins: { ...noPlugins(), snippets: 3000, autocomplete: 1 } }), 1);
    expect(s.money.gt('1e398')).toBe(true);
    expect(s.ticketProgress.lt(CONFIG.ticketCost)).toBe(true);
  });

  it('ignores zero, negative and NaN deltas', () => {
    const s = make({ plugins: { ...noPlugins(), autocomplete: 1 } });
    for (const dt of [0, -5, NaN]) expect(g.tick(s, dt)).toBe(s);
  });
});

describe('plugins', () => {
  it('costs ten times more at each level', () => {
    const prices = [0, 1, 2, 3, 12].map((level) => g.pluginCost('typing', level).toNumber());
    expect(prices).toEqual([0.1, 1, 10, 100, 1e11]);
    const s = g.buy(make({ money: D(0.2) }), 'typing');
    expect(s.money.toNumber()).toBeCloseTo(0.1);
    expect(g.codePerKey(s).toNumber()).toBeCloseTo(0.04);
    expect(g.buy(make({ money: D(0.099) }), 'typing').plugins.typing).toBe(0);
  });

  it('unlocks a plugin only once the previous one reaches the right level', () => {
    const at = (typing: number) =>
      make({ money: D(1e9), plugins: { ...noPlugins(), typing } });
    expect(g.canBuy(at(1), 'autocomplete')).toBe(false);
    expect(g.canBuy(at(2), 'autocomplete')).toBe(true);
    expect(g.canBuy(at(3), 'snippets')).toBe(false);
  });
});

describe('special plugins', () => {
  const owned = (over: Partial<Record<PluginId, number>>) =>
    make({ plugins: { ...noPlugins(), autocomplete: 1, ...over } });

  it('unlocks Code Snippets before the first $10 purchase', () => {
    const at = (autocomplete: number) => ({ ...owned({ typing: 3, autocomplete }), money: D(1e9) });
    expect(g.canBuy(at(1), 'snippets')).toBe(false);
    expect(g.canBuy(at(2), 'snippets')).toBe(true);
    expect(g.canBuy(at(2), 'hotreload')).toBe(false);
  });

  it('unlocks side plugins without blocking the main ones, and stops at the last level', () => {
    const s = { ...owned({ typing: 3, autocomplete: 3 }), money: D(1e9) };
    expect(g.canBuy(s, 'hotreload')).toBe(true);
    expect(g.canBuy(s, 'snippets')).toBe(true);
    expect(g.canBuy({ ...s, plugins: { ...s.plugins, hotreload: 4 } }, 'hotreload')).toBe(false);
  });

  it('builds a combo that lasts only while typing, and leaves automation alone', () => {
    let s = owned({ hotreload: 4 });
    const alone = g.codePerSecond(s).toNumber();
    const key = g.codePerKey(s).toNumber();
    for (let i = 0; i < 80; i++) s = g.tick(g.typeKey(s), 0.1);
    expect(g.codePerKey(s).toNumber()).toBeCloseTo(key * 2);
    expect(g.codePerSecond(s).toNumber()).toBeCloseTo(alone);
    expect(g.comboMultiplier(g.tick(s, 1))).toBe(2);
    expect(g.comboMultiplier(g.tick(s, 10))).toBe(1);
  });

  it('makes keystrokes worth ten times more in the prompt, once there is an AI', () => {
    const without = owned({});
    expect(g.codePerKey(without, true).eq(g.codePerKey(without))).toBe(true);
    const s = owned({ aigen: 1, macros: 2 });
    expect(g.codePerKey(s, true).div(g.codePerKey(s)).toNumber()).toBeCloseTo(10);
    expect(g.typeKey(s, true).featureLines.eq(g.codePerKey(g.typeKey(s), true))).toBe(true);
  });

  it('makes typing matter less and less as the game automates itself', () => {
    // Share that 6 keys a second add to the automated output, with every typing bonus.
    const typing = { typing: 3, hotreload: 4, macros: 5 };
    const share = (autocomplete: number, aigen: number, prompting = false) => {
      const s = { ...owned({ ...typing, autocomplete, aigen }), combo: CONFIG.comboKeys };
      return g.codePerKey(s, prompting).mul(6).div(g.codePerSecond(s)).toNumber();
    };
    expect(share(4, 0)).toBeGreaterThan(1);
    expect(share(8, 4)).toBeLessThan(0.3);
    expect(share(8, 4, true)).toBeLessThan(3);
  });

  it('adds automated output to keystrokes and rewards every level', () => {
    const plain = g.codePerKey(owned({})).toNumber();
    expect(g.codePerKey(owned({ macros: 2 })).toNumber()).toBeCloseTo(plain + 0.75 * 0.006);
    // Four levels in all, Package Manager included.
    const s = owned({ typing: 2, packages: 1 });
    expect(g.codePerSecond(s).toNumber()).toBeCloseTo(0.75 * 1.2);
  });
});

describe('bugs', () => {
  const at = (autoLines: number, over: Partial<GameState> = {}) =>
    make({ prestiges: 1, autoLines: L(autoLines), ...over });

  it('come from pushing a feature, and cost income up to a limit', () => {
    expect([0, 999, 1000, 4000, 1e5, 1e7].map((n) => g.openBugs(at(n)))).toEqual([0, 0, 1, 2, 10, 100]);
    expect(g.openBugs(at(1e5, { submittedLines: L(1e6) }))).toBe(1);
    expect(g.ticketValue(at(1e5)).toNumber()).toBeCloseTo(CONFIG.ticketValue * 0.6);
    expect(g.bugLoss(at(1e30))).toBe(CONFIG.bugMaxLoss);
  });

  it('spare the first project and go away with the feature', () => {
    expect(g.openBugs({ ...at(1e5), prestiges: 0 })).toBe(0);
    expect(g.openBugs(g.submitFeature(at(1e5, { featureLines: D(1e5) })))).toBe(0);
  });

  it('are divided by the debugger and test agents', () => {
    const plugins = { ...noPlugins(), debugger: 2 };
    expect(g.openBugs(at(1e7, { plugins }))).toBe(44);
    expect(g.openBugs(at(1e7, { plugins, agents: { ...noAgents(), test: 1 } }))).toBe(14);
    expect(g.openBugs(at(1e7, { agents: { ...noAgents(), test: 9 } }))).toBe(0);
  });

  it('pay a few seconds of income when fixed by hand', () => {
    const s = at(1e5, { money: D(7), plugins: { ...noPlugins(), autocomplete: 3 } });
    const paid = g.fixBug(s).money.sub(7).toNumber();
    expect(paid).toBeCloseTo(g.moneyPerSecond(s).toNumber() * CONFIG.bugRewardSeconds);
    const clean = { ...s, autoLines: D(0) };
    expect(g.fixBug(clean)).toBe(clean);
  });

  it('can be fixed by hand, one at a time, until the feature is submitted', () => {
    let s = at(4000, { featureLines: D(CONFIG.featureLines) });
    s = g.fixBug(s);
    expect(g.openBugs(s)).toBe(1);
    expect(g.ticketValue(s).toNumber()).toBeCloseTo(CONFIG.ticketValue * 0.96);
    s = g.fixBug(s);
    expect(g.fixBug(s)).toBe(s);
    expect(g.openBugs({ ...s, autoLines: L(9000) })).toBe(1);
    expect(g.submitFeature(s).fixedBugs).toBe(0);
    expect(deserialize(serialize(s, 1)).state.fixedBugs).toBe(2);
  });

  it('cost the same for one long tick and many short ones', () => {
    const start = at(0, { plugins: { ...noPlugins(), autocomplete: 5 } });
    let short = start;
    for (let i = 0; i < 1000; i++) short = g.tick(short, 0.1);
    const long = g.tick(start, 100);
    expect(g.openBugs(long)).toBeGreaterThan(1);
    expect(short.money.div(long.money).toNumber()).toBeCloseTo(1, 6);
  });
});

describe('agents', () => {
  const start = make({ money: D(1e6), techs: ['orchestrator'] });

  it('need the orchestrator, money and room', () => {
    expect(g.hire(make({ money: D(1e6) }), 'dev').agents.dev).toBe(0);
    let s = start;
    for (const role of AGENT_ROLES) s = g.hire(s, role);
    expect(s.agents).toEqual({ dev: 1, test: 1, perf: 1, deploy: 0 });
    expect(s.money.toNumber()).toBe(1e6 - 5 - 50 - 500);
    expect(g.hire({ ...s, features: 1 }, 'deploy').agents.deploy).toBe(1);
  });

  it('bring what they promise', () => {
    const before = { ...start, submittedLines: D(CONFIG.featureLines) };
    const dev = g.hire(before, 'dev');
    expect(g.codePerKey(dev).div(g.codePerKey(before)).toNumber()).toBeCloseTo(1.5);
    const perf = g.hire(before, 'perf');
    expect(g.ticketValue(perf).div(g.ticketValue(before)).toNumber()).toBeCloseTo(1.75);
    expect(g.featureMultiplier(g.hire(before, 'deploy')).toNumber()).toBeCloseTo(2.5);
  });

  it('stay after a feature and leave with the project', () => {
    const s = g.submitFeature({ ...g.hire(start, 'dev'), featureLines: D(1e12) });
    expect(s.agents.dev).toBe(1);
    expect(g.prestige(s).agents).toEqual(noAgents());
  });
});

describe('features', () => {
  const after = (lines: number, over: Partial<GameState> = {}) =>
    g.submitFeature(make({ featureLines: D(lines), ...over }));

  it('multiplies all production, from ×2 to a limit of ×1000', () => {
    const base = { plugins: { ...noPlugins(), typing: 1 } };
    const mult = (lines: number) => g.featureMultiplier(after(lines, base)).toNumber();
    expect(mult(CONFIG.featureLines)).toBeCloseTo(2);
    expect(mult(CONFIG.featureLines * 100)).toBeCloseTo(7.96, 2);
    expect(mult(CONFIG.featureLines * 1e9)).toBe(1000);
    expect(mult(CONFIG.featureLines * 1e12)).toBe(1000);
    const s = { ...after(CONFIG.featureLines), plugins: { ...noPlugins(), autocomplete: 1 } };
    expect(g.codePerKey(s).toNumber()).toBeCloseTo(0.02);
    expect(g.codePerSecond(s).toNumber()).toBeCloseTo(1.5);
  });

  it('resets money and plugins but not the project', () => {
    const s = after(CONFIG.featureLines, {
      money: D(500),
      plugins: { ...noPlugins(), typing: 4 },
      projectPoints: D(3),
    });
    expect(s.money.toNumber()).toBe(0);
    expect(s.plugins).toEqual(noPlugins());
    expect(g.projectLines(s).toNumber()).toBe(CONFIG.featureLines);
    expect(s.features).toBe(1);
    expect(s.projectPoints.toNumber()).toBe(3);
  });

  it('needs each feature to double production, whatever the way there', () => {
    const early = make({ featureLines: D(CONFIG.featureLines - 0.01) });
    expect(g.submitFeature(early)).toBe(early);
    const first = after(CONFIG.featureLines);
    const small = { ...first, featureLines: D(CONFIG.featureLines) };
    expect(g.submitFeature(small)).toBe(small);
    const target = g.featureTarget(first);
    const second = g.submitFeature({ ...first, featureLines: target.sub(first.submittedLines) });
    expect(g.featureMultiplier(second).toNumber()).toBeCloseTo(4);
    // Two features or a single big one: same multiplier for the same lines.
    expect(g.featureMultiplier(after(target.toNumber())).toNumber()).toBeCloseTo(4);
  });

  it('stops once the multiplier is at its limit', () => {
    const s = { ...after(CONFIG.featureLines * 1e9), featureLines: D(1e30) };
    expect(g.canSubmitFeature(s)).toBe(false);
  });
});

describe('prestige', () => {
  it('does nothing until the project is finished', () => {
    // Lines alone are not enough: their features must be submitted.
    const s = make({ submittedLines: L(1e9), featureLines: D(1e30) });
    expect(g.prestige(s)).toBe(s);
    expect(g.prestigeGain(g.submitFeature(s))).toBe(1);
  });

  it('gives a single point however far the project went, and resets the rest', () => {
    const s = make({
      money: D(5),
      submittedLines: D(1e13),
      features: 4,
      plugins: { ...noPlugins(), aigen: 4 },
      projectPoints: D(2),
    });
    expect(g.prestige(s)).toEqual(
      make({ projectPoints: D(3), prestiges: 1 }),
    );
  });

  it('gives more points for bigger projects once they are researched', () => {
    const techs: TechId[] = ['roadmap', 'enterprise'];
    const gain = (lines: number) => g.prestigeGain(make({ techs, submittedLines: L(lines) }));
    expect([9e11, 1e12, 5e13, 1.5e16, 1e30].map(gain)).toEqual([0, 1, 3, 10, 10]);
  });
});

describe('technologies', () => {
  it('are unique and follow the tree', () => {
    const start = make({ projectPoints: D(10) });
    expect(g.research(start, 'library')).toBe(start);
    const s = g.research(g.research(start, 'templates'), 'library');
    expect(s.techs).toEqual(['templates', 'library']);
    expect(s.projectPoints.toNumber()).toBe(7);
    expect(g.research(s, 'library')).toBe(s);
    const poor = make({ projectPoints: D(1) });
    expect(g.research(poor, 'autoinstall')).toBe(poor);
    expect(g.isTechOpen(make({ techs: ['orchestrator'] }), 'autosubmit')).toBe(false);
    expect(g.isTechOpen(make({ techs: ['orchestrator', 'templates'] }), 'autosubmit')).toBe(true);
  });

  it('gives starting money at once, then after every feature and project', () => {
    const s = g.research(make({ projectPoints: D(1), money: D(5) }), 'templates');
    expect(s.money.toNumber()).toBe(15);
    const submitted = g.submitFeature({ ...s, featureLines: D(1e12) });
    expect(submitted.money.toNumber()).toBe(10);
    expect(g.prestige(submitted).money.toNumber()).toBe(10);
  });

  it('keeps library plugins after a feature, not after a project', () => {
    const s = make({
      techs: ['templates', 'library'],
      featureLines: D(1e12),
      plugins: { ...noPlugins(), typing: 5, autocomplete: 4, snippets: 3, multifile: 2, aigen: 1 },
    });
    const submitted = g.submitFeature(s);
    expect(submitted.plugins).toEqual({ ...noPlugins(), typing: 5, autocomplete: 4 });
    expect(g.prestige(submitted).plugins).toEqual(noPlugins());
  });

  it('pays more per ticket and finishes them in parallel', () => {
    const s = make({ techs: ['qa', 'sprints'], ticketProgress: D(CONFIG.ticketCost - 0.01) });
    expect(g.ticketValue(s).toNumber()).toBe(2 * CONFIG.ticketValue);
    expect(g.typeKey(s).runTickets.toNumber()).toBe(2);
  });

  it('finishes a project by itself, even close to the multiplier limit', () => {
    const s = make({
      techs: ['templates', 'autoinstall', 'autosubmit'],
      submittedLines: D(CONFIG.featureLines * 200 ** (1 / CONFIG.featureExponent)),
      money: D(1000),
    });
    expect(g.featureMultiplier(s).toNumber()).toBeCloseTo(400);
    expect(g.prestigeGain(g.tick(s, 3600))).toBe(1);
  });

  it('automates the same way for one long tick and many short ones', () => {
    const start = make({
      techs: ['templates', 'autoinstall', 'autosubmit'],
      plugins: { ...noPlugins(), typing: 3, autocomplete: 2 },
    });
    let short = start;
    for (let i = 0; i < 9000; i++) short = g.tick(short, 0.1);
    const long = g.tick(start, 900);
    expect(long.features).toBeGreaterThan(0);
    // Nobody types, yet production restarts after each feature.
    expect(g.codePerSecond(long).gt(0)).toBe(true);
    expect(short.features).toBe(long.features);
    expect(short.plugins).toEqual(long.plugins);
    expect(short.money.div(long.money).toNumber()).toBeCloseTo(1, 4);
  });

  it('survives a long absence with everything automated', () => {
    const s = make({ techs: TECHS.map((t) => t.id), money: D(1000), featureLines: D(1e30) });
    const startedAt = performance.now();
    const { state } = g.applyOffline(s, 1e9);
    expect(performance.now() - startedAt).toBeLessThan(1000);
    expect(Number.isFinite(state.money.exponent)).toBe(true);
  });
});

describe('offline', () => {
  it('caps the time away and applies the efficiency', () => {
    const s = make({ plugins: { ...noPlugins(), autocomplete: 1 } });
    const { state, report } = g.applyOffline(s, 1e9);
    expect(report.seconds).toBe(CONFIG.offlineCapSeconds);
    const codeMade = g.codePerSecond(s).toNumber() * CONFIG.offlineCapSeconds * CONFIG.offlineEfficiency;
    expect(state.runTickets.toNumber()).toBe(Math.floor(codeMade / CONFIG.ticketCost));
  });

  it('gives nothing when the clock went backwards', () => {
    const s = make({ plugins: { ...noPlugins(), autocomplete: 1 } });
    expect(g.applyOffline(s, -500).state).toBe(s);
  });
});

describe('save', () => {
  it('round-trips a game, huge numbers included', () => {
    const s = make({
      money: D('1.2345e500'),
      techs: ['templates', 'qa'],
      agents: { ...noAgents(), test: 2 },
      autoLines: D(12),
      submittedLines: D(3e6),
      features: 3,
      ticketProgress: D(9.5),
      plugins: { ...noPlugins(), snippets: 3 },
      prestiges: 2,
    });
    const text = serialize(s, 1234);
    const loaded = deserialize(text);
    expect(loaded.savedAt).toBe(1234);
    expect(serialize(loaded.state, 1234)).toBe(text);
    expect(loaded.state.money.eq('1.2345e500')).toBe(true);
  });

  it('restarts older saves with one point per shipped project', () => {
    const saved = make({ money: D(9e9), projectPoints: D(700), prestiges: 7 });
    const { seenViews: _, techs: __, ...old } = JSON.parse(serialize(saved, 5));
    const expected = make({ projectPoints: D(7), prestiges: 7 });
    const plugins = { autocomplete: 40, typing: 9 };
    const v4 = { ...JSON.parse(serialize(saved, 5)), version: 4 };
    delete v4.agents;
    delete v4.autoLines;
    const cheaper = { ...saved, money: D(9e7) };
    expect(deserialize(JSON.stringify(v4)).state).toEqual(cheaper);
    // Jobs Automated was dropped since.
    const v5 = { ...JSON.parse(serialize(saved, 5)), version: 5, jobsAutomated: '50' };
    expect(deserialize(JSON.stringify(v5)).state).toEqual(cheaper);
    const v1 = deserialize(JSON.stringify({ ...old, version: 1, plugins }));
    expect(v1.state).toEqual(expected);
    const techs = { value: 3, qa: 1 };
    const v3 = deserialize(JSON.stringify({ ...old, version: 3, plugins, techs, seenViews: ['editor'] }));
    expect(v3.state).toEqual(expected);
  });

  it('keeps the value of older saves when line counts shrink', () => {
    const text = (typing: number) =>
      JSON.stringify({
        ...JSON.parse(serialize(make({ submittedLines: D(10_000), money: D(5) }), 1)),
        version: 6,
        plugins: { typing, autocomplete: 2 },
      });
    const { state } = deserialize(text(3));
    expect(g.featureMultiplier(state).toNumber()).toBeCloseTo(2);
    expect(state.money.toNumber()).toBe(5);
    expect(state.plugins).toEqual({ ...noPlugins(), typing: 2, autocomplete: 2 });
    expect([0, 1, 6].map((n) => deserialize(text(n)).state.plugins.typing)).toEqual([0, 0, 3]);
  });

  it('keeps the multiplier of older projects now that it asks for more lines', () => {
    const load = (submitted: number, feature: number) => {
      const saved = make({ submittedLines: D(submitted), featureLines: D(feature), autoLines: D(feature) });
      return deserialize(JSON.stringify({ ...JSON.parse(serialize(saved, 1)), version: 7 })).state;
    };
    const s = load(150 * 100, 150 * 300);
    expect(g.featureMultiplier(s).toNumber()).toBeCloseTo(2 * 100 ** 0.45);
    expect(g.nextFeatureMultiplier(s).toNumber()).toBeCloseTo(2 * 400 ** 0.45);
    expect(s.autoLines.div(s.submittedLines).toNumber()).toBeCloseTo(3);
    expect(load(100, 20).featureLines.toNumber()).toBe(20);
    // A converted project must not reach a bigger size for free.
    expect(g.featureMultiplier(load(1e10, 0)).toNumber()).toBeCloseTo(1000);
    expect(g.projectLines(load(1e10, 0)).toNumber()).toBeCloseTo(1.5e11);
    expect(g.projectLines(load(1e12, 0)).toNumber()).toBe(1e12);
  });

  it('rejects corrupt, tampered and future saves', () => {
    const good = JSON.parse(serialize(newGame(), 1));
    expect(() => deserialize('{oops')).toThrow();
    expect(() => deserialize('null')).toThrow();
    expect(() => deserialize(JSON.stringify({ ...good, money: 'abc' }))).toThrow();
    expect(() => deserialize(JSON.stringify({ ...good, money: '-5' }))).toThrow();
    expect(() => deserialize(JSON.stringify({ ...good, plugins: { typing: 1.5 } }))).toThrow();
    expect(() => deserialize(JSON.stringify({ ...good, techs: { qa: 1 } }))).toThrow();
    expect(() => deserialize(JSON.stringify({ ...good, version: 99 }))).toThrow();
  });
});

describe('format', () => {
  it.each([
    [0, '0'],
    [0.01, '0.01'],
    [0.756, '0.75'],
    [12.5, '12.5'],
    [999.99, '999'],
    [1000, '1.00K'],
    [12345, '12.3K'],
    [999999, '999K'],
    [1.5e6, '1.50M'],
    [3.71e14, '371T'],
    [1e15, '1.00e15'],
  ])('%s → %s', (value, text) => expect(format(value)).toBe(text));

  it.each([
    [0, '$0.00'],
    [0.01, '$0.01'],
    [0.0999, '$0.09'],
    [12.5, '$12.50'],
    [100, '$100'],
    [1234, '$1.23K'],
  ])('money %s → %s', (value, text) => expect(formatMoney(value)).toBe(text));
});

describe('balance', () => {
  /** Types 8 keys/s for two minutes then 2 keys/s, buys the cheapest plugin, submits features worth `step`. */
  function playProject(start: GameState, step = 3, seconds = 3600) {
    let s = start;
    let autocompleteAt = Infinity;
    const goal = g.projectSizes(s).at(-1)!.points;
    for (let t = 1; t < seconds; t++) {
      const keys = t < 120 ? 8 : 2;
      for (let i = 0; i < keys; i++) s = g.tick(g.typeKey(s), 1 / keys);
      s = g.hire(s, AGENT_ROLES[g.agentCount(s) % AGENT_ROLES.length]!);
      const cost = (id: PluginId) => g.pluginCost(id, s.plugins[id]);
      const open = PLUGIN_IDS.filter((id) => g.isUnlocked(s, id) && !g.isMaxed(s, id));
      if (open.includes('autocomplete')) autocompleteAt = Math.min(autocompleteAt, t / 60);
      s = g.buy(s, open.reduce((a, b) => (cost(b).lt(cost(a)) ? b : a)));
      if (g.nextFeatureMultiplier(s).gte(g.featureMultiplier(s).mul(step))) s = g.submitFeature(s);
      else if (g.nextFeatureMultiplier(s).gte(CONFIG.projectMultiplier)) s = g.submitFeature(s);
      if (g.prestigeGain(s) >= goal) return { minutes: t / 60, features: s.features, autocompleteAt, goal, end: s };
    }
    throw new Error('The project never ends');
  }

  it('paces the first project, then speeds up without exploding', () => {
    const order: TechId[] = ['templates', 'autoinstall', 'roadmap', 'library', 'orchestrator', 'autosubmit', 'qa', 'enterprise', 'sprints'];
    const runs = [];
    let s = newGame();
    while (s.techs.length < order.length) {
      expect(runs.length).toBeLessThan(30);
      const run = playProject(s);
      runs.push(run);
      s = g.prestige(run.end);
      for (const id of order) {
        if (s.techs.includes(id)) continue;
        if (s.projectPoints.lt(TECH_BY_ID[id].cost)) break;
        s = g.research(s, id);
      }
    }
    runs.push(playProject(s));
    console.log('balance', runs.map((r) => `${r.goal}pt ${r.minutes.toFixed(1)}m/${r.features}f`).join(', '));
    const [first, second] = runs;
    expect(first!.autocompleteAt).toBeLessThan(2);
    expect(first!.minutes).toBeGreaterThan(8);
    expect(first!.minutes).toBeLessThan(25);
    expect(first!.features).toBeGreaterThanOrEqual(4);
    expect(first!.features).toBeLessThanOrEqual(7);
    // Shipping with a single huge feature is a bad plan: it takes more than twice as long.
    expect(() => playProject(newGame(), 1e9, first!.minutes * 2 * 60)).toThrow('never ends');
    // The very first technology must be felt.
    expect(second!.minutes).toBeLessThan(first!.minutes * 0.8);
    for (const run of runs) {
      expect(run.minutes).toBeGreaterThan(1.2);
      expect(run.minutes).toBeLessThan(25);
    }
  });
});
