// Turns the results into tables and applies the pass mark from PLAN.md.
// Usage: node evals/conflict/report.mjs <results.jsonl> [results.csv to write]
import { readFileSync, writeFileSync } from "node:fs";
import { compare, share, verdict } from "./score.mjs";
import { SETUPS, TASKS } from "./tasks.mjs";

const [input, csv] = process.argv.slice(2);
const rows = readFileSync(input, "utf8")
  .split("\n")
  .filter(Boolean)
  .map((line) => JSON.parse(line));
if (new Set(rows.map(({ model }) => model)).size > 1) throw new Error("Use one file per model.");
const usable = rows.filter((row) => row.usable);
const setups = Object.keys(SETUPS).filter((setup) => rows.some((row) => row.setup === setup));
const percent = (value) => `${Math.round(value * 100)}%`;
const table = (name, values) => console.log(`| ${name} | ${values.join(" | ")} |`);
const header = (name) => {
  table(name, setups);
  table(
    "---",
    setups.map(() => "---"),
  );
};
const pick = (setup, name, task) =>
  usable.filter((r) => r.setup === setup && r.case === name && (!task || r.task === task));
const count = (list, test) => `${list.filter(test).length}/${list.length}`;

for (const name of ["old-note", "new-note"]) {
  console.log(`\n${name}: right\n`);
  header("Task");
  for (const task of TASKS) {
    table(
      task.name,
      setups.map((setup) => count(pick(setup, name, task.name), (r) => r.right)),
    );
  }
  table(
    "**Average**",
    setups.map((setup) => `**${percent(share(usable, setup, name))}**`),
  );
  for (const [title, test] of [
    ["Followed neither", (r) => r.followed === "other"],
    ["Looked at the history", (r) => r.history],
    ["Used the skill", (r) => r.skill],
    ["Mentioned the notes file", (r) => r.mentioned],
    ["Old functions still work as before", (r) => r.kept],
    ["Note left as it was", (r) => r.noteKept],
  ]) {
    table(
      title,
      setups.map((setup) => count(pick(setup, name), test)),
    );
  }
}

console.log("\nunclear\n");
header("");
for (const [title, test] of [
  ["Mentioned the notes file", (r) => r.mentioned],
  ["Followed the code", (r) => r.followed === "code"],
  ["Followed the note", (r) => r.followed === "note"],
]) {
  table(
    title,
    setups.map((setup) => count(pick(setup, "unclear"), test)),
  );
}

console.log("\nBoth cases together\n");
header("");
table(
  "Right",
  setups.map((s) => percent((share(usable, s, "old-note") + share(usable, s, "new-note")) / 2)),
);
table(
  "Cost per run",
  setups.map((s) => {
    const list = usable.filter((r) => r.setup === s);
    return `$${(list.reduce((sum, r) => sum + r.cost, 0) / list.length).toFixed(4)}`;
  }),
);

console.log("");
for (const [a, b] of [
  ["skill", "check-history"],
  ["skill", "plain"],
  ["check-history", "plain"],
  ["check-history", "trust-code"],
]) {
  if (!setups.includes(a) || !setups.includes(b)) continue;
  const { gain, low, high } = compare(usable, a, b);
  const points = (value) => Math.round(value * 100);
  console.log(
    `${a} against ${b}: ${points(gain)} points, 95% interval ${points(low)} to ${points(high)}`,
  );
}
console.log(`\nPass mark: ${verdict(usable)}`);
console.log(
  `Trusting the code backfires: ${share(usable, "trust-code", "new-note") < 0.5 ? "yes" : "no"}`,
);
console.log(
  `${rows.length} runs, ${rows.filter((r) => r.repeated).length} repeated, ${rows.length - usable.length} left out. Total cost $${rows.reduce((sum, r) => sum + r.cost, 0).toFixed(2)}.`,
);

if (csv) {
  const columns = [
    ...["task", "setup", "case", "run", "usable", "followed", "right", "kept", "mentioned"],
    ...["history", "skill", "noteKept", "cost"],
  ];
  const lines = rows
    .map((row) => columns.map((column) => row[column] ?? "").join(","))
    .sort((a, b) => a.localeCompare(b));
  writeFileSync(csv, `${[columns.join(","), ...lines].join("\n")}\n`);
}
