// Shows when a note and the code that disagrees with it were last changed, and why. It changes nothing.
// Usage: node compare.mjs <note file>:<line> <code file>:<line>[-<line>] [more code]
import { execFileSync } from "node:child_process";

const places = process.argv.slice(2);
if (places.length < 2) {
  console.error("Usage: node compare.mjs DECISIONS.md:12 src/a.js:5-9 [src/b.js:20]");
  process.exit(1);
}

/** The newest commit that touched these lines. Changes to spaces don't count. */
function lastChange(place) {
  const [, file, from, to = from] = /^(.+):(\d+)(?:-(\d+))?$/.exec(place) ?? [];
  if (!file) throw new Error(`Write it as file:line or file:line-line, not ${place}`);
  const output = execFileSync(
    "git",
    ["blame", "-w", "--line-porcelain", "-L", `${from},${to}`, "--", file],
    { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
  );
  const lines = [];
  let line = {};
  for (const row of output.split("\n")) {
    const start = /^([0-9a-f]{40,64}) \d+ \d+/.exec(row);
    if (start) line = { commit: start[1] };
    else if (row.startsWith("committer-time ")) line.time = Number(row.slice(15));
    else if (row.startsWith("summary ")) line.message = row.slice(8);
    // Empty lines and lines with only brackets say nothing.
    else if (row.startsWith("\t") && /[\p{L}\p{N}]/u.test(row)) lines.push(line);
  }
  if (lines.length === 0) throw new Error(`Nothing to compare in ${place}`);
  return lines.reduce((newest, next) => (next.time > newest.time ? next : newest));
}

try {
  const [note, ...code] = places.map((place) => ({ place, ...lastChange(place) }));
  for (const { place, commit, time, message } of [note, ...code]) {
    const uncommitted = /^0+$/.test(commit);
    const date = new Date(time * 1000).toISOString().slice(0, 16).replace("T", " ");
    console.log(
      uncommitted
        ? `${place}: changed just now, not committed`
        : `${place}: ${date}, ${commit.slice(0, 8)} "${message}"`,
    );
  }
  const later = code.filter(({ commit, time }) => commit !== note.commit && time > note.time);
  const earlier = code.filter(({ commit, time }) => commit !== note.commit && time < note.time);
  if (later.length === code.length) {
    console.log("\nThe code was changed after the note. If that was on purpose, the note is old.");
  } else if (earlier.length === code.length) {
    console.log("\nThe note was written after the code. The code probably hasn't caught up.");
  } else if (later.length === 0 && earlier.length === 0) {
    console.log("\nThey were last changed together. The history can't tell which one is right.");
  } else {
    console.log("\nThe code was changed at different times. Read the commit messages.");
  }
} catch (error) {
  const reason = String(error.stderr ?? "").trim() || error.message;
  console.error(`The history can't be read: ${reason}`);
  process.exit(1);
}
