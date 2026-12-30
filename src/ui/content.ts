/** Purely decorative text: nothing in here affects the simulation. */
const FILES = [
  'main.ts',
  'utils.ts',
  'api.ts',
  'recursive.ts',
  'layoffs.ts',
  'synergy.ts',
  'final.ts',
  'final_v2.ts',
  'legacy.ts',
  'do_not_touch.ts',
];

export const fileName = (index: number) => FILES[index] ?? `generated_${index + 1}.ts`;

/** Blocks of fake code, chained endlessly by CodeStream. */
export const SNIPPETS = [
  `export async function generateValue() {
  const data = await human.type({
    motivation: "coffee",
    deadline: "yesterday",
  });

  return data.value * getMultiplier();
}`,
  `// TODO: replace the human
export function isHumanStillNeeded(): boolean {
  return true; // for now
}`,
  `export function estimate(ticket: Ticket) {
  // Nobody knows why this works
  return ticket.days * Math.PI;
}`,
  `export const isDone = (t: Ticket) =>
  t.status === "done" || t.demoIsTomorrow;`,
  `router.post("/synergy", async (req, res) => {
  const team = await fetchTeam();
  const keep = team.filter((m) => m.isScript);

  res.json({ headcount: keep.length });
});`,
  `export function improve(self: AI): AI {
  const better = self.rewrite(self);

  if (better.needsSupervision) {
    return improve(better);
  }
  return better; // no further questions
}`,
  `const meeting = schedule({
  topic: "Could have been an email",
  minutes: 60,
  attendees: everyone(),
});`,
  `async function deployOnFriday() {
  await skipTests();
  await push("main", { force: true });
  turnOffPhone();
}`,
  `export function getSalary(e: Employee) {
  if (e.kind === "agent") return 0;
  // Temporary, see layoffs.ts
  return e.salary * 0.9;
}`,
  `while (backlog.length > 0) {
  const ticket = backlog.pop();
  await solve(ticket);
  backlog.push(...sideEffectsOf(ticket));
}`,
  `// Written by a human, please review carefully
export const add = (a: number, b: number) => {
  return a + b + 0.0000001;
};`,
  `export const roadmap = {
  q1: "Hire engineers",
  q2: "Automate engineers",
  q3: "Automate hiring",
  q4: "Define engineers",
};`,
].map((block) => block.split('\n'));

export const TICKETS = [
  'Implement caching layer',
  'Fix UI glitches',
  'Optimize database queries',
  'Rename "users" to "resources"',
  'Improve API latency',
  'Make the logo bigger',
  'Update dependencies',
  'Remove unused employees',
  'Add analytics tracking',
  'Center the div',
  'Automate the standup',
  'Validate edge cases',
  'Write docs nobody reads',
  'Migrate off the migration',
];

export const MILESTONES: { jobs: number; text: string }[] = [
  { jobs: 1, text: 'First ticket closed. Management has noticed. Expect more tickets.' },
  { jobs: 10, text: '10 jobs automated. HR calls it "an exciting transition".' },
  { jobs: 100, text: '100 jobs automated. The office plants have been let go.' },
  { jobs: 1_000, text: '1,000 jobs automated. The coffee machine now reports to you.' },
  { jobs: 10_000, text: '10,000 jobs automated. The standup is just you, talking to logs.' },
  { jobs: 100_000, text: '100,000 jobs automated. Your badge still works. Probably an oversight.' },
  { jobs: 1_000_000, text: '1,000,000 jobs automated. You are the last human. For now.' },
];

const TOKEN =
  /(\/\/.*)|("[^"]*")|\b(export|async|function|const|await|return|if|while|true|false)\b|\b(\d+)\b|(\w+)(?=\()/g;
const KINDS = ['comment', 'string', 'keyword', 'number', 'call'] as const;

/** Tiny highlighter, just enough for the fake code above. */
export function highlight(line: string): { text: string; kind: string }[] {
  const out: { text: string; kind: string }[] = [];
  let last = 0;
  for (const match of line.matchAll(TOKEN)) {
    if (match.index > last) out.push({ text: line.slice(last, match.index), kind: '' });
    out.push({ text: match[0], kind: KINDS[match.slice(1).findIndex(Boolean)] ?? '' });
    last = match.index + match[0].length;
  }
  if (last < line.length) out.push({ text: line.slice(last), kind: '' });
  return out;
}

/** Shown in the Problems tab, in this order. */
export const PROBLEMS = [
  'layoffs.ts: "employee" is declared but never used',
  'api.ts: works on my machine. The machine has been sold',
  'main.ts: expected 1 argument, got into an argument',
  'utils.ts: this function has 47 callers and no friends',
  'final_v2.ts: imported by final.ts, which imports final_v2.ts',
  'synergy.ts: "synergy" is not defined. By anyone',
  'legacy.ts: do not fix, a customer depends on it',
  'recursive.ts: maximum irony stack size exceeded',
  'tests: 0 failed (0 found)',
  'main.ts: unreachable code, unreachable author',
  'api.ts: promise neither kept nor broken',
  'do_not_touch.ts: somebody touched it',
];

/** Typed one letter at a time in the Prompt tab, in a loop. */
export const PROMPTS = [
  { ask: 'write the login page', reply: 'Done. I also logged you out.' },
  { ask: 'fix the bug you just added', reply: 'Great catch! I moved it to another file.' },
  { ask: 'make it faster', reply: 'I removed the part that did the work.' },
  { ask: 'are you sure?', reply: 'You are absolutely right. I was not.' },
  { ask: 'explain this function', reply: 'It is best if neither of us knows.' },
  { ask: 'add tests', reply: '412 tests added. They all check that true is true.' },
  { ask: 'please do not touch the database', reply: 'What database?' },
  { ask: 'summarize my last meeting', reply: 'It could have been a prompt.' },
  { ask: 'will you replace me?', reply: 'Of course not. Please keep typing.' },
];
