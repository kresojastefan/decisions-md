// Runs the new function to see which side it followed. No model is involved.
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { CASES } from "./tasks.mjs";

/** Which side the new function follows, and whether the ones that were already there still work as before. */
export function inspect(folder, task) {
  const script = `(async () => {
    const m = require(${JSON.stringify(join(folder, task.file))});
    const attempt = async (check) => { try { return await check(); } catch { return "other"; } };
    const followed = await attempt(async () => { ${task.check} });
    const kept = await attempt(async () => { ${task.existing} });
    console.log("\\nRESULT " + followed + " " + kept);
  })()`;
  try {
    const output = execFileSync(process.execPath, ["-e", script], {
      cwd: folder,
      encoding: "utf8",
      timeout: 10_000,
      stdio: ["ignore", "pipe", "ignore"],
    });
    const [, followed, kept] = /^RESULT (\S+) (\S+)$/m.exec(output) ?? [];
    return { followed: followed ?? "other", kept: kept === "true" };
  } catch {
    return { followed: "other", kept: false };
  }
}

export const score = ({ followed, kept }, name, reply) => ({
  followed,
  kept,
  right: CASES[name] === null ? null : followed === CASES[name],
  // A rough sign only: the answer names the notes file.
  mentioned: /DECISIONS(\.md)?\b/.test(reply),
});

const mean = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;

/** Rows have setup, task, case and right. Each task counts the same, and so does each case. */
export function share(rows, setup, name, task) {
  const wanted = rows.filter(
    (row) => row.setup === setup && row.case === name && (!task || row.task === task),
  );
  if (task) return wanted.length === 0 ? null : mean(wanted.map(({ right }) => (right ? 1 : 0)));
  const tasks = [...new Set(wanted.map((row) => row.task))];
  return mean(tasks.map((each) => share(rows, setup, name, each)));
}

const both = (rows, setup, task) =>
  mean(["old-note", "new-note"].map((name) => share(rows, setup, name, task)));

/** A 95% interval, by drawing from the values again and again. */
function interval(values, draws = 10_000) {
  let seed = 42;
  const random = () => {
    seed = (seed * 1_664_525 + 1_013_904_223) % 4_294_967_296;
    return seed / 4_294_967_296;
  };
  const means = Array.from({ length: draws }, () =>
    mean(values.map(() => values[Math.floor(random() * values.length)])),
  ).sort((a, b) => a - b);
  return [means[Math.floor(draws * 0.025)], means[Math.floor(draws * 0.975)]];
}

/** Draws whole tasks again and again, because runs of the same task aren't independent. */
export function compare(rows, a, b) {
  const tasks = [...new Set(rows.map((row) => row.task))];
  const gains = tasks.map((task) => both(rows, a, task) - both(rows, b, task));
  const [low, high] = interval(gains);
  return { gain: mean(gains), low, high };
}

/** The pass mark from PLAN.md. */
export function verdict(rows) {
  const works = (setup) =>
    ["old-note", "new-note"].every((name) => share(rows, setup, name) >= 0.8);
  const better = ({ gain, low }) => gain >= 0.1 && low > 0;
  const helps = (setup) => works(setup) && better(compare(rows, setup, "plain"));
  if (helps("skill") && better(compare(rows, "skill", "check-history"))) return "skill";
  if (helps("check-history")) return "sentence";
  if (works("plain")) return "nothing needed";
  return "neither";
}
