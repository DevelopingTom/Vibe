/** Declarative plugin catalogue, in display order. Add an entry here to add an upgrade. */
export const PLUGIN_IDS = [
  'typing',
  'autocomplete',
  'hotreload',
  'snippets',
  'macros',
  'multifile',
  'debugger',
  'aigen',
  'packages',
] as const;
export type PluginId = (typeof PLUGIN_IDS)[number];

/** How the list is grouped, in display order. */
export const CATEGORIES = ['Typing', 'Automation', 'AI'] as const;
export type Category = (typeof CATEGORIES)[number];

export type Effect =
  /** Multiplies what the player types. */
  | { kind: 'keyMult'; perLevel: number }
  /** Writes `base` code/s at level 1, multiplied by `perLevel` for each level after. */
  | { kind: 'passive'; base: number; perLevel: number }
  /** Multiplies all code, typed or automated. */
  | { kind: 'codeMult'; perLevel: number }
  /** Opens one more file; income is multiplied by the number of open files. */
  | { kind: 'openFile' }
  /** Typing without a pause makes keystrokes worth more, up to this much per level. */
  | { kind: 'combo'; perLevel: number }
  /** Each keystroke is also worth this many seconds of automated code per level. */
  | { kind: 'macro'; seconds: number }
  /** Adds this share of code output per level, for each level of any plugin. */
  | { kind: 'perPluginLevel'; perLevel: number }
  /** Divides the number of bugs, at each level. */
  | { kind: 'fewerBugs'; divisor: number };

export interface PluginDef {
  id: PluginId;
  name: string;
  category: Category;
  description: string;
  icon: string;
  /** Price of level 1; every level then costs CONFIG.costGrowth times more. */
  baseCost: number;
  /** This plugin must reach `unlockedAt` first, or CONFIG.unlockLevel without it. */
  unlockedBy?: PluginId;
  unlockedAt?: number;
  maxLevel?: number;
  effect: Effect;
}

export const PLUGINS: readonly PluginDef[] = [
  {
    id: 'typing',
    name: 'Manual Typing',
    category: 'Typing',
    description: '×4 lines per keystroke',
    icon: '⌨',
    // A hundred and fifty keystrokes: time to understand the game before the first purchase.
    baseCost: 0.1,
    // Fingers have a limit, automation does not: typing must matter less and less.
    maxLevel: 3,
    effect: { kind: 'keyMult', perLevel: 4 },
  },
  {
    id: 'autocomplete',
    name: 'Autocomplete',
    category: 'Automation',
    description: 'Writes code, ×2 per level',
    icon: '⇥',
    baseCost: 0.1,
    unlockedBy: 'typing',
    unlockedAt: 2,
    effect: { kind: 'passive', base: 0.75, perLevel: 2 },
  },
  {
    id: 'hotreload',
    name: 'Hot Reload',
    category: 'Typing',
    description: 'Keys typed without a pause: up to +25% per level',
    icon: '↻',
    baseCost: 1,
    unlockedBy: 'autocomplete',
    maxLevel: 4,
    effect: { kind: 'combo', perLevel: 0.25 },
  },
  {
    id: 'snippets',
    name: 'Code Snippets',
    category: 'Automation',
    description: '×1.5 all code output',
    icon: '{}',
    // Something to buy at $0.50 and $5, between Autocomplete at $1 and at $10.
    baseCost: 0.5,
    unlockedBy: 'autocomplete',
    unlockedAt: 2,
    effect: { kind: 'codeMult', perLevel: 1.5 },
  },
  {
    id: 'macros',
    name: 'Macros',
    category: 'Typing',
    description: 'A key also adds 3 ms of output',
    icon: '»',
    baseCost: 5,
    unlockedBy: 'snippets',
    maxLevel: 5,
    effect: { kind: 'macro', seconds: 0.003 },
  },
  {
    id: 'multifile',
    name: 'Multi-file Support',
    category: 'Automation',
    description: '+1 file. Income × open files',
    icon: '⧉',
    baseCost: 10,
    unlockedBy: 'snippets',
    effect: { kind: 'openFile' },
  },
  {
    id: 'debugger',
    name: 'Debugger',
    category: 'Automation',
    description: '1.5 times fewer bugs per level',
    icon: '⚲',
    baseCost: 50,
    unlockedBy: 'multifile',
    maxLevel: 5,
    effect: { kind: 'fewerBugs', divisor: 1.5 },
  },
  {
    id: 'aigen',
    name: 'AI Code Generation',
    category: 'AI',
    description: 'Writes more, ×2 per level',
    icon: '✦',
    baseCost: 100,
    unlockedBy: 'multifile',
    effect: { kind: 'passive', base: 30, perLevel: 2 },
  },
  {
    id: 'packages',
    name: 'Package Manager',
    category: 'Automation',
    description: '+5% code per level of any plugin',
    icon: '▣',
    baseCost: 500,
    unlockedBy: 'aigen',
    maxLevel: 1,
    effect: { kind: 'perPluginLevel', perLevel: 0.05 },
  },
];

export const PLUGIN_BY_ID = Object.fromEntries(PLUGINS.map((p) => [p.id, p])) as Record<
  PluginId,
  PluginDef
>;
