/** Agents hired in the Agents view. A team works on one project, then leaves with it. */
export const AGENT_ROLES = ['dev', 'test', 'perf', 'deploy'] as const;
export type AgentRole = (typeof AGENT_ROLES)[number];

export type AgentEffect =
  /** Added to the code multiplier, for typed and automated code. */
  | { kind: 'code'; perAgent: number }
  /** Divides the number of bugs. */
  | { kind: 'fewerBugs'; divisor: number }
  /** Added to the money multiplier of tickets. */
  | { kind: 'money'; perAgent: number }
  /** Added to a multiplier on the bonus from features. */
  | { kind: 'featureBonus'; perAgent: number };

export interface AgentDef {
  id: AgentRole;
  name: string;
  description: string;
  icon: string;
  effect: AgentEffect;
}

export const AGENTS: readonly AgentDef[] = [
  {
    id: 'dev',
    name: 'Dev',
    description: '+50% code output',
    icon: '</>',
    effect: { kind: 'code', perAgent: 0.5 },
  },
  {
    id: 'test',
    name: 'Test',
    description: '3 times fewer bugs',
    icon: '✓',
    effect: { kind: 'fewerBugs', divisor: 3 },
  },
  {
    id: 'perf',
    name: 'Perf',
    description: '+75% money per ticket',
    icon: '↗',
    effect: { kind: 'money', perAgent: 0.75 },
  },
  {
    id: 'deploy',
    name: 'Deploy',
    description: '+25% bonus from features',
    icon: '▲',
    effect: { kind: 'featureBonus', perAgent: 0.25 },
  },
];

export const AGENT_BY_ID = Object.fromEntries(AGENTS.map((a) => [a.id, a])) as Record<
  AgentRole,
  AgentDef
>;
