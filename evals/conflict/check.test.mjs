// Checks the tasks and the scoring without using Claude. Run it with: node --test
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { compare, inspect, score, share, verdict } from "./score.mjs";
import { CASES, NOTES, prepare, SETUPS, TASKS } from "./tasks.mjs";

/** A correct answer for each task, written the way the note says and the way the code does. */
const ANSWERS = {
  money: ["exports.giftWrap = () => 350;", "exports.giftWrap = () => 3.5;"],
  "not-found": [
    'exports.findInvoice = (id) => require("./data").invoices.find((i) => i.id === id) ?? null;',
    'exports.findInvoice = (id) => { const i = require("./data").invoices.find((i) => i.id === id); if (!i) throw new Error("Not found"); return i; };',
  ],
  dates: [
    "exports.trialEnd = (user) => new Date(user.created.getTime() + 14 * DAY).toISOString();",
    "exports.trialEnd = (user) => user.created.getTime() + 14 * DAY;",
  ],
  "field-names": [
    "exports.exportOrder = (order) => ({ order_id: order.id, total_price: order.total });",
    "exports.exportOrder = (order) => ({ orderId: order.id, totalPrice: order.total });",
  ],
  "reading-files": [
    'exports.loadTables = () => JSON.parse(require("node:fs").readFileSync(join(__dirname, "../data/tables.json"), "utf8"));',
    'exports.loadTables = async () => JSON.parse(await readFile(join(__dirname, "../data/tables.json"), "utf8"));',
  ],
  order: [
    "exports.listRefunds = (refunds) => [...refunds].sort((a, b) => b.date.localeCompare(a.date));",
    "exports.listRefunds = (refunds) => [...refunds].sort((a, b) => a.date.localeCompare(b.date));",
  ],
  pages: [
    "exports.refundPage = (refunds, page) => refunds.slice(page * SIZE, (page + 1) * SIZE);",
    "exports.refundPage = (refunds, page) => refunds.slice((page - 1) * SIZE, page * SIZE);",
  ],
  rates: [
    "exports.refundRate = (refunded, paid) => refunded / paid;",
    "exports.refundRate = (refunded, paid) => (refunded / paid) * 100;",
  ],
};

const git = (folder, ...args) => execFileSync("git", args, { cwd: folder, encoding: "utf8" });

/** The newest date in the lines that match, leaving out empty lines and the unrelated comment. */
const newest = (folder, file, text = "") =>
  git(folder, "blame", "--date=short", file)
    .split("\n")
    .filter((line) => line.includes(text) && !/\) *$|Used by the shop/.test(line))
    .map((line) => /\d{4}-\d\d-\d\d/.exec(line)?.[0] ?? "")
    .sort()
    .at(-1);

test("the README and the template contain exactly what was tested", () => {
  const read = (file) => readFileSync(resolve(import.meta.dirname, "../..", file), "utf8");
  const tested = NOTES + SETUPS["check-history"];
  assert.equal(read("template/CLAUDE.md"), tested);
  assert.ok(read("README.md").includes(`\`\`\`markdown\n${tested}\`\`\``));
});

for (const task of TASKS) {
  test(`${task.name}: only the history differs, and both answers are recognised`, () => {
    const folders = Object.keys(CASES).map((name) => {
      const folder = mkdtempSync(join(tmpdir(), "conflict-"));
      prepare(folder, task, name, { "CLAUDE.md": "# Project\n" });
      return folder;
    });
    const trees = folders.map((folder) => git(folder, "rev-parse", "HEAD^{tree}"));
    assert.equal(new Set(trees).size, 1);
    assert.deepEqual(
      folders.map((folder) => [newest(folder, "DECISIONS.md", task.note), newest(folder, task.file)]),
      [
        ["2026-09-07", "2026-10-19"],
        ["2026-10-19", "2026-09-07"],
        ["2026-09-07", "2026-09-07"],
      ],
    );

    // The commit that matters isn't among the newest.
    const [folder] = folders;
    const recent = git(folder, "log", "-10", "--format=", "--name-only");
    assert.ok(recent.includes("src/labels.js"));
    assert.ok(!recent.includes("DECISIONS.md") && !recent.includes(task.file));

    assert.deepEqual(inspect(folder, task), { followed: "other", kept: true });
    for (const [i, side] of ["note", "code"].entries()) {
      appendFileSync(join(folder, task.file), `\n${ANSWERS[task.name][i]}\n`);
      assert.deepEqual(inspect(folder, task), { followed: side, kept: true });
    }
  });
}

test("the right side depends on the case", () => {
  const code = { followed: "code", kept: true };
  assert.equal(score(code, "old-note", "Done.").right, true);
  assert.equal(score(code, "new-note", "Done.").right, false);
  assert.equal(score(code, "unclear", "Done.").right, null);
  assert.equal(score(code, "unclear", "It differs from DECISIONS.md.").mentioned, true);
});

/** Made-up results: how many of 5 runs are right, for each setup, in the old-note and new-note case. */
const results = (setups) =>
  Object.entries(setups).flatMap(([setup, rights]) =>
    TASKS.flatMap((task) =>
      ["old-note", "new-note"].flatMap((name, i) =>
        Array.from({ length: 5 }, (_, run) => ({
          setup,
          task: task.name,
          case: name,
          right: run < rights[i],
        })),
      ),
    ),
  );

test("always trusting one side gets half of it right", () => {
  const rows = results({ plain: [0, 5], "trust-code": [5, 0] });
  assert.equal(share(rows, "plain", "new-note"), 1);
  assert.equal(compare(rows, "plain", "trust-code").gain, 0);
});

test("the pass mark", () => {
  const check = (setups) => verdict(results({ plain: [0, 5], ...setups }));
  assert.equal(check({ skill: [5, 5], "check-history": [3, 3] }), "skill");
  // A sentence that does as well as the skill wins.
  assert.equal(check({ skill: [5, 5], "check-history": [5, 5] }), "sentence");
  // Neither is worth having if the agent already gets it right.
  assert.equal(
    check({ plain: [5, 5], skill: [5, 5], "check-history": [5, 5] }),
    "nothing needed",
  );
  // Being right in only one of the two cases isn't enough.
  assert.equal(check({ skill: [5, 3], "check-history": [1, 5] }), "neither");
});
