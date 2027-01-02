import Decimal from 'break_infinity.js';
import { AGENT_ROLES } from './agents';
import { PLUGIN_BY_ID, PLUGIN_IDS } from './plugins';
import { newGame, noAgents, noPlugins, type GameState } from './state';
import { TECH_IDS } from './techs';

export const SAVE_VERSION = 8;
/** Saves older than this had their current project restarted. */
export const RESTARTED_BEFORE = 4;

const DECIMAL_FIELDS = [
  'money',
  'ticketProgress',
  'featureLines',
  'autoLines',
  'submittedLines',
  'runMoney',
  'runTickets',
  'projectPoints',
] as const satisfies readonly (keyof GameState)[];

type RawSave = Record<string, unknown>;

/** MIGRATIONS[n] turns a version n save into version n + 1. */
const MIGRATIONS: Record<number, (raw: RawSave) => RawSave> = {
  // v2 changed every price and effect: v1 levels would be absurdly strong. Restart the run only.
  1: (raw) => ({
    ...raw,
    money: '0',
    code: '0',
    ticketProgress: '0',
    runMoney: '0',
    runTickets: '0',
    plugins: {},
    seenViews: ['editor'],
  }),
  // v3 dropped the code queue and made Project Points spendable on technologies.
  2: (raw) => ({ ...raw, techs: {} }),
  // v4 added features, made technologies unique and a project worth one point. Older points came
  // by the hundreds: give one per shipped project and start a fresh one.
  3: (raw) => ({
    ...raw,
    money: '0',
    ticketProgress: '0',
    featureLines: '0',
    submittedLines: '0',
    features: 0,
    runMoney: '0',
    runTickets: '0',
    plugins: {},
    projectPoints: String(count(raw.prestiges)),
    techs: [],
  }),
  // v5 added bugs and hired agents.
  4: (raw) => ({ ...raw, autoLines: '0', agents: {} }),
  // v6 divided every price and income by 100.
  5: (raw) => ({
    ...raw,
    money: quantity(raw.money).div(100).toString(),
    runMoney: quantity(raw.runMoney).div(100).toString(),
  }),
  // v7 counts fewer lines for the same work, and dropped the first level of Manual Typing.
  6: (raw) => {
    const plugins = raw.plugins as RawSave | undefined;
    const lines = (field: string) => quantity(raw[field]).mul(0.015).toString();
    return {
      ...raw,
      ticketProgress: lines('ticketProgress'),
      featureLines: lines('featureLines'),
      autoLines: lines('autoLines'),
      submittedLines: lines('submittedLines'),
      plugins: { ...plugins, typing: Math.max(0, count(plugins?.typing) - 1) },
    };
  },
  // v8 asks for more lines to reach the same multiplier: give them, so that no project goes back.
  7: (raw) => {
    const convert = (lines: Decimal) => {
      if (lines.lt(150)) return lines;
      // Up to what ×1000 takes: past it, lines only count for the size of the project.
      return Decimal.max(lines, Decimal.min(lines.div(150).pow(1.5).mul(150), 1.5e11));
    };
    const submitted = quantity(raw.submittedLines);
    const total = submitted.add(quantity(raw.featureLines));
    const converted = convert(submitted);
    // Bugs depend on automated lines relative to the submitted ones.
    const growth = submitted.gt(0) ? converted.div(submitted) : new Decimal(1);
    return {
      ...raw,
      submittedLines: converted.toString(),
      featureLines: Decimal.max(0, convert(total).sub(converted)).toString(),
      autoLines: quantity(raw.autoLines).mul(growth).toString(),
    };
  },
};

export function serialize(s: GameState, savedAt: number): string {
  const decimals = Object.fromEntries(DECIMAL_FIELDS.map((f) => [f, s[f].toString()]));
  return JSON.stringify({
    version: SAVE_VERSION,
    savedAt,
    ...decimals,
    plugins: s.plugins,
    features: s.features,
    fixedBugs: s.fixedBugs,
    agents: s.agents,
    techs: s.techs,
    prestiges: s.prestiges,
    seenViews: s.seenViews,
  });
}

function count(value: unknown): number {
  if (value === undefined) return 0;
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0) {
    throw new Error(`Invalid counter in save: ${String(value)}`);
  }
  return value;
}

function quantity(value: unknown): Decimal {
  if (typeof value !== 'string') throw new Error('Invalid quantity in save');
  const d = new Decimal(value);
  if (!Number.isFinite(d.mantissa) || !Number.isFinite(d.exponent) || d.lt(0)) {
    throw new Error(`Invalid quantity in save: ${value}`);
  }
  return d;
}

/** Throws when the save cannot be trusted; the caller decides what to do with it. */
export function deserialize(text: string): {
  state: GameState;
  savedAt: number;
  /** Format the save was written in. */
  version: number;
} {
  const parsed: unknown = JSON.parse(text);
  if (typeof parsed !== 'object' || parsed === null) throw new Error('Save is not an object');
  let raw = parsed as RawSave;

  const version = count(raw.version);
  if (version > SAVE_VERSION) throw new Error(`Save comes from a newer version (${version})`);
  for (let v = version; v < SAVE_VERSION; v++) {
    const migrate = MIGRATIONS[v];
    if (!migrate) throw new Error(`No migration from save version ${v}`);
    raw = migrate(raw);
  }

  const { seenViews, techs } = raw;
  if (!Array.isArray(seenViews) || !seenViews.every((v) => typeof v === 'string')) {
    throw new Error('Invalid view list in save');
  }

  const plugins = noPlugins();
  for (const id of PLUGIN_IDS) {
    const level = count((raw.plugins as RawSave | undefined)?.[id]);
    // A plugin may have been given a last level since the save was written.
    plugins[id] = Math.min(level, PLUGIN_BY_ID[id].maxLevel ?? Infinity);
  }
  const agents = noAgents();
  for (const id of AGENT_ROLES) agents[id] = count((raw.agents as RawSave | undefined)?.[id]);
  if (!Array.isArray(techs)) throw new Error('Invalid technology list in save');

  const decimals = Object.fromEntries(
    DECIMAL_FIELDS.map((f) => [f, quantity(raw[f])]),
  ) as Pick<GameState, (typeof DECIMAL_FIELDS)[number]>;

  return {
    state: {
      ...newGame(),
      ...decimals,
      plugins,
      features: count(raw.features),
      fixedBugs: count(raw.fixedBugs),
      agents,
      techs: TECH_IDS.filter((id) => techs.includes(id)),
      prestiges: count(raw.prestiges),
      seenViews,
    },
    savedAt: count(raw.savedAt),
    version,
  };
}
