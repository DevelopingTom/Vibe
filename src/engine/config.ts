/** Every tuning knob that is not tied to a specific plugin or technology. */
export const CONFIG = {
  /** Lines a keystroke writes before any upgrade: about one letter. */
  linesPerKey: 0.01,
  /** Lines of code needed to finish one ticket. */
  ticketCost: 45,
  /** Money a whole ticket is worth, before bonuses. It is paid line by line. */
  ticketValue: 3,
  /** Each plugin level costs this many times the previous one. */
  costGrowth: 10,
  /** Level a plugin must reach before the next one becomes available. */
  unlockLevel: 3,
  /** Lines submitted in a project that give the first production multiplier. */
  featureLines: 150,
  /** Multiplier at `featureLines`. Each new feature must also raise it at least this much. */
  featureStep: 2,
  /**
   * A billion times more code is worth ×1000, which is also the limit. Output explodes late in a
   * project: a higher exponent makes the last features jump from ×10 to ×200.
   */
  featureExponent: 0.3,
  featureMaxMultiplier: 1_000,
  /** Production multiplier that features must reach before the project can ship. */
  projectMultiplier: 500,
  /** Price of the first agent of a project; each one then costs `costGrowth` times more. */
  agentCost: 5,
  /** Agents the orchestrator can lead, plus one for every feature submitted. */
  agentCapacity: 3,
  /** The first bug comes when automated code reaches this share of what is already submitted. */
  bugShare: 0.1,
  /** Then bugs grow with that code: a hundred times more brings ten times more bugs. */
  bugExponent: 0.5,
  /** Share of income lost to each bug, and to all of them at most. */
  bugLoss: 0.04,
  bugMaxLoss: 0.5,
  /** A bug fixed by hand pays this many seconds of income. More could make hoarding bugs pay. */
  bugRewardSeconds: 3,
  /** What typing in the AI's prompt multiplies a keystroke by. */
  promptMultiplier: 10,
  /** Keystrokes for a full combo, and how long it survives without typing. */
  comboKeys: 50,
  comboSeconds: 1.5,
  offlineCapSeconds: 8 * 3600,
  offlineEfficiency: 0.5,
} as const;
