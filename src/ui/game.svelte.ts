import Decimal from 'break_infinity.js';
import * as engine from '../engine/game';
import { format, formatMoney, formatDuration, formatPoints } from '../engine/format';
import { AGENT_BY_ID, type AgentRole } from '../engine/agents';
import { PLUGIN_BY_ID, type PluginId } from '../engine/plugins';
import { TECH_BY_ID, type TechId } from '../engine/techs';
import { deserialize, RESTARTED_BEFORE, serialize } from '../engine/save';
import { newGame, type GameState } from '../engine/state';
import { MILESTONES } from './content';

const SAVE_KEY = 'recursive.save';
const BACKUP_KEY = 'recursive.save.unreadable';
/** The last save in an older format, before its run was restarted. */
const OLD_SAVE_KEY = 'recursive.save.old';
const TICK_MS = 33;
const AUTOSAVE_MS = 10_000;
const REPORT_MS = 15_000;
/** A gap longer than this (closed tab, laptop asleep) counts as offline time. */
const AWAY_SECONDS = 300;
const MAX_LOGS = 60;
/** Debug: enough to buy anything. */
const PLENTY = new Decimal('1e1000000');

export interface Log {
  id: number;
  time: string;
  text: string;
  tone: 'info' | 'good' | 'story' | 'warn';
}

class Game {
  // Raw: the engine returns a fresh state each time and Decimal must not be proxied.
  state = $state.raw<GameState>(newGame());
  logs = $state.raw<Log[]>([]);
  /** The save has been read: what shows up from now on is new to the player. */
  ready = $state(false);
  /** The player types in the AI's prompt rather than in the editor. */
  prompting = $state(false);
  /** Lines written by a keystroke, wherever it goes. */
  perKey = $derived(engine.codePerKey(this.state, this.prompting));
  /** Debug: the player's purchases cost nothing. Never saved, so reloading turns it off. */
  free = $state(false);
  /** The state to check prices against. */
  wallet = $derived<GameState>(
    this.free ? { ...this.state, money: PLENTY, projectPoints: PLENTY } : this.state,
  );

  #keyListeners = new Set<() => void>();
  #lastTick = Date.now();
  #nextLogId = 0;
  #reported = this.state;

  /** Starts the loops; returns the cleanup. */
  start(): () => void {
    this.#load();
    this.ready = true;
    const timers = [
      setInterval(() => this.#advance(), TICK_MS),
      setInterval(() => this.save(), AUTOSAVE_MS),
      setInterval(() => this.#reportProgress(), REPORT_MS),
    ];
    const onHide = () => this.save();
    window.addEventListener('pagehide', onHide);
    document.addEventListener('visibilitychange', onHide);
    return () => {
      timers.forEach(clearInterval);
      window.removeEventListener('pagehide', onHide);
      document.removeEventListener('visibilitychange', onHide);
      this.save();
    };
  }

  log(text: string, tone: Log['tone'] = 'info') {
    const entry = { id: this.#nextLogId++, time: new Date().toLocaleTimeString('en-GB'), text, tone };
    this.logs = [...this.logs, entry].slice(-MAX_LOGS);
  }

  typeKey() {
    const before = this.state.jobsAutomated;
    this.state = engine.typeKey(this.state, this.prompting);
    this.#announceMilestones(before);
    for (const listener of this.#keyListeners) listener();
  }

  /** Lets a view react to typing; returns the unsubscribe function. */
  onKey(listener: () => void): () => void {
    this.#keyListeners.add(listener);
    return () => this.#keyListeners.delete(listener);
  }

  /** Applies a purchase; when purchases are free, what it is paid with is left untouched. */
  #pay(paidWith: 'money' | 'projectPoints', purchase: (s: GameState) => GameState): GameState {
    if (!this.free) return purchase(this.state);
    const rich = { ...this.state, [paidWith]: PLENTY };
    const next = purchase(rich);
    return next === rich ? this.state : { ...next, [paidWith]: this.state[paidWith] };
  }

  /** Debug. Points imply a shipped project: without one, there is nowhere to spend them. */
  addPoints(points: number) {
    this.state = {
      ...this.state,
      projectPoints: this.state.projectPoints.add(points),
      prestiges: Math.max(1, this.state.prestiges),
    };
    this.save();
  }

  /** Returns whether the purchase went through. */
  buy(id: PluginId): boolean {
    const next = this.#pay('money', (s) => engine.buy(s, id));
    if (next === this.state) return false;
    this.state = next;
    this.log(`installed ${PLUGIN_BY_ID[id].name} v${next.plugins[id]}`, 'good');
    if (id === 'aigen' && next.plugins.aigen === 1) {
      this.log('the AI is listening. Talk to it in the Prompt tab.', 'story');
    }
    this.save();
    return true;
  }

  /** Returns whether the agent was hired. */
  hire(role: AgentRole): boolean {
    const next = this.#pay('money', (s) => engine.hire(s, role));
    if (next === this.state) return false;
    this.state = next;
    this.log(`hired ${AGENT_BY_ID[role].name} agent #${next.agents[role]}. No onboarding needed.`, 'good');
    this.save();
    return true;
  }

  /** Returns whether the technology was bought. */
  research(id: TechId): boolean {
    const next = this.#pay('projectPoints', (s) => engine.research(s, id));
    if (next === this.state) return false;
    this.state = next;
    this.log(`researched ${TECH_BY_ID[id].name}`, 'good');
    this.save();
    return true;
  }

  /** Returns whether there was a bug to fix. */
  fixBug(): boolean {
    const before = this.state;
    this.state = engine.fixBug(before);
    return this.state !== before;
  }

  markViewSeen(id: string) {
    if (this.state.seenViews.includes(id)) return;
    this.state = { ...this.state, seenViews: [...this.state.seenViews, id] };
    this.save();
  }

  submitFeature() {
    const before = this.state;
    this.state = engine.submitFeature(before);
    if (this.state === before) return;
    this.#announceFeatures(before);
    this.save();
  }

  prestige() {
    const gain = engine.prestigeGain(this.state);
    const next = engine.prestige(this.state);
    if (next === this.state) return;
    this.state = next;
    this.#reported = next;
    this.log(`project shipped, rewritten from scratch. +${formatPoints(gain)}`, 'story');
    if (next.prestiges === 1) {
      this.log('You are now Project Manager. You no longer write code, you ask about it.', 'story');
    }
    this.save();
  }

  /** Back to an empty game. The page reloads so that no view keeps anything of the old one. */
  restart() {
    this.state = newGame();
    this.save();
    location.reload();
  }

  save() {
    try {
      localStorage.setItem(SAVE_KEY, serialize(this.state, this.#lastTick));
    } catch (error) {
      console.error('Save failed', error);
    }
  }

  #load() {
    const text = localStorage.getItem(SAVE_KEY);
    this.#lastTick = Date.now();
    if (!text) {
      this.log('recursive v0.1 ready. Type anything to write code.');
      return;
    }
    try {
      const { state, savedAt, version } = deserialize(text);
      this.state = state;
      this.#reported = state;
      if (version < RESTARTED_BEFORE) {
        localStorage.setItem(OLD_SAVE_KEY, text);
        this.log('the rules changed: project restarted, one Project Point per project shipped so far.', 'warn');
      } else {
        this.log('workspace restored.');
      }
      this.#goOffline((Date.now() - savedAt) / 1000);
    } catch (error) {
      // Keep the unreadable save aside instead of letting autosave erase it.
      localStorage.setItem(BACKUP_KEY, text);
      console.error('Unreadable save', error);
      this.log(`save could not be read. A copy is kept under "${BACKUP_KEY}".`, 'warn');
    }
  }

  #advance() {
    const now = Date.now();
    const seconds = (now - this.#lastTick) / 1000;
    this.#lastTick = now;
    const before = this.state;
    if (seconds > AWAY_SECONDS) this.#goOffline(seconds);
    else this.state = engine.tick(this.state, seconds);
    this.#announceMilestones(before.jobsAutomated);
    this.#announceFeatures(before);
  }

  #goOffline(seconds: number) {
    const before = this.state.jobsAutomated;
    const { state, report } = engine.applyOffline(this.state, seconds);
    this.state = state;
    this.#reported = state;
    if (report.money.gte(0.01) && seconds >= 60) {
      this.log(
        `while you were away (${formatDuration(report.seconds)}): ${format(report.tickets)} tickets, +${formatMoney(report.money)}`,
        'good',
      );
    }
    this.#announceMilestones(before);
  }

  #announceFeatures(before: GameState) {
    if (this.state.features === before.features) return;
    this.log(
      `feature ${this.state.features} merged. All production ×${format(engine.featureMultiplier(this.state))}`,
      'story',
    );
  }

  #announceMilestones(before: Decimal) {
    const now = this.state.jobsAutomated;
    if (now.eq(before)) return;
    for (const m of MILESTONES) if (before.lt(m.jobs) && now.gte(m.jobs)) this.log(m.text, 'story');
  }

  #reportProgress() {
    const tickets = this.state.runTickets.sub(this.#reported.runTickets);
    const money = this.state.runMoney.sub(this.#reported.runMoney);
    this.#reported = this.state;
    if (tickets.gte(1)) this.log(`${format(tickets)} tickets deployed. +${formatMoney(money)}`);
  }
}

export const game = new Game();
