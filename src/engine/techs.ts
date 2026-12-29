import type { PluginId } from './plugins';

/** Permanent technologies: a tree of unique upgrades bought with Project Points. */
export const TECH_IDS = [
  'templates',
  'library',
  'qa',
  'sprints',
  'autoinstall',
  'orchestrator',
  'autosubmit',
  'roadmap',
  'enterprise',
] as const;
export type TechId = (typeof TECH_IDS)[number];

export type TechEffect =
  /** Money at the start of every feature and project. */
  | { kind: 'startMoney'; amount: number }
  /** These plugins keep their level when a feature is submitted. */
  | { kind: 'keepPlugins'; plugins: readonly PluginId[] }
  | { kind: 'moneyMult'; factor: number }
  /** One more ticket progresses at the same time, on the same code. */
  | { kind: 'parallelTicket' }
  /** Buys the cheapest plugin as soon as it is affordable. */
  | { kind: 'autoBuy' }
  /** Opens the Agents view. */
  | { kind: 'agents' }
  /** Submits the feature once it multiplies production by `step`, or makes the project ready. */
  | { kind: 'autoSubmit'; step: number }
  /** A project that reaches this many lines ships for `points`. */
  | { kind: 'projectSize'; lines: number; points: number };

export interface TechDef {
  id: TechId;
  name: string;
  description: string;
  /** In Project Points. */
  cost: number;
  /** Technologies to own first. */
  requires?: readonly TechId[];
  effect: TechEffect;
}

export interface TechBranch {
  name: string;
  techs: readonly TechDef[];
}

export const TECH_BRANCHES: readonly TechBranch[] = [
  {
    name: 'Speed',
    techs: [
      {
        id: 'templates',
        name: 'Project Templates',
        description: 'Start every feature and project with $1,000.',
        cost: 1,
        effect: { kind: 'startMoney', amount: 1_000 },
      },
      {
        id: 'library',
        name: 'Shared Library',
        description: 'Manual Typing and Autocomplete survive a submitted feature.',
        cost: 2,
        requires: ['templates'],
        effect: { kind: 'keepPlugins', plugins: ['typing', 'autocomplete'] },
      },
      {
        id: 'qa',
        name: 'Automated QA',
        description: 'Adds a Test column. Tested tickets pay ×2.',
        cost: 5,
        requires: ['library'],
        effect: { kind: 'moneyMult', factor: 2 },
      },
      {
        id: 'sprints',
        name: 'Parallel Sprints',
        description: 'Two tickets progress at the same time, on the same code.',
        cost: 15,
        requires: ['qa'],
        effect: { kind: 'parallelTicket' },
      },
    ],
  },
  {
    name: 'Automation',
    techs: [
      {
        id: 'autoinstall',
        name: 'Auto-install',
        description: 'Buys the cheapest plugin as soon as you can afford it.',
        cost: 2,
        effect: { kind: 'autoBuy' },
      },
      {
        id: 'orchestrator',
        name: 'Orchestrator AI',
        description: 'Opens the Agents view, where you hire a team for each project.',
        cost: 3,
        requires: ['autoinstall'],
        effect: { kind: 'agents' },
      },
      {
        id: 'autosubmit',
        name: 'Continuous Delivery',
        description: 'Submits each feature by itself once it is worth ×3, or finishes the project.',
        cost: 5,
        // Without starting money, a feature submitted while idle would stop production for good.
        requires: ['orchestrator', 'templates'],
        effect: { kind: 'autoSubmit', step: 3 },
      },
    ],
  },
  {
    name: 'Ambition',
    techs: [
      {
        id: 'roadmap',
        name: 'Bigger Roadmap',
        description: 'Projects can grow up to 2e14 lines, and then ship for 3 points.',
        cost: 3,
        effect: { kind: 'projectSize', lines: 2e14, points: 3 },
      },
      {
        id: 'enterprise',
        name: 'Enterprise Edition',
        description: 'Projects can grow up to 6e16 lines, and then ship for 10 points.',
        cost: 12,
        requires: ['roadmap'],
        effect: { kind: 'projectSize', lines: 6e16, points: 10 },
      },
    ],
  },
];

export const TECHS: readonly TechDef[] = TECH_BRANCHES.flatMap((b) => b.techs);

export const TECH_BY_ID = Object.fromEntries(TECHS.map((t) => [t.id, t])) as Record<
  TechId,
  TechDef
>;
