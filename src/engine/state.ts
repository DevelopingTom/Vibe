import Decimal from 'break_infinity.js';
import { AGENT_ROLES, type AgentRole } from './agents';
import { PLUGIN_IDS, type PluginId } from './plugins';
import type { TechId } from './techs';

/** Quantities are Decimal; levels and counters that stay small are plain numbers. */
export interface GameState {
  readonly money: Decimal;
  /** Lines already written for the ticket in progress. */
  readonly ticketProgress: Decimal;
  /** Lines written since the last submitted feature. */
  readonly featureLines: Decimal;
  /** The automated part of `featureLines`: bugs come from it. */
  readonly autoLines: Decimal;
  /** Bugs of this feature that the player fixed by hand. */
  readonly fixedBugs: number;
  readonly plugins: Readonly<Record<PluginId, number>>;
  // Kept when a feature is submitted
  /** Lines submitted in this project: they set the production multiplier. */
  readonly submittedLines: Decimal;
  readonly features: number;
  readonly agents: Readonly<Record<AgentRole, number>>;
  readonly runMoney: Decimal;
  readonly runTickets: Decimal;
  // Kept through Project Prestige
  /** Left to spend. */
  readonly projectPoints: Decimal;
  /** Technologies owned. */
  readonly techs: readonly TechId[];
  readonly jobsAutomated: Decimal;
  readonly prestiges: number;
  /** Views and announced tabs opened at least once; the others are highlighted when they appear. */
  readonly seenViews: readonly string[];
  // Never saved
  /** Keystrokes in a row, and seconds left before they are forgotten. */
  readonly combo: number;
  readonly comboLeft: number;
}

export function noPlugins(): Record<PluginId, number> {
  return Object.fromEntries(PLUGIN_IDS.map((id) => [id, 0])) as Record<PluginId, number>;
}

export function noAgents(): Record<AgentRole, number> {
  return Object.fromEntries(AGENT_ROLES.map((id) => [id, 0])) as Record<AgentRole, number>;
}

export function newGame(): GameState {
  return {
    money: new Decimal(0),
    ticketProgress: new Decimal(0),
    featureLines: new Decimal(0),
    autoLines: new Decimal(0),
    fixedBugs: 0,
    plugins: noPlugins(),
    submittedLines: new Decimal(0),
    features: 0,
    agents: noAgents(),
    runMoney: new Decimal(0),
    runTickets: new Decimal(0),
    projectPoints: new Decimal(0),
    techs: [],
    jobsAutomated: new Decimal(0),
    prestiges: 0,
    seenViews: ['editor'],
    combo: 0,
    comboLeft: 0,
  };
}
