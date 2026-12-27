// Asks an agent to add a function while its notes and the code disagree. See PLAN.md.
// It uses your Claude Code login. The small test projects stay in your system's temp folder.
// Usage: node evals/conflict/run.mjs <results.jsonl> <case=runs,case=runs> [setup,setup] [task,task]
import { spawn } from "node:child_process";
import {
  appendFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { inspect, score } from "./score.mjs";
import { CASES, NOTES, prepare, SETUPS, TASKS } from "./tasks.mjs";

// Larger models cost a lot more. Set MAX_COST, in dollars, to stop earlier or later.
const MODEL = process.env.MODEL ?? "claude-haiku-5-5";
const PARALLEL = 8;
const MAX_COST = Number(process.env.MAX_COST ?? 2.8);
const SKILL = resolve(import.meta.dirname, "skill");
const [output, wanted, setups = Object.keys(SETUPS).join(), only] = process.argv.slice(2);
if (!output || !wanted) throw new Error("See the usage at the top of this file.");

const cleanEnv = Object.fromEntries(
  Object.entries(process.env).filter(([name]) => !/^(CLAUDE|ANTHROPIC|GIT_)/.test(name)),
);
let cost = 0;

function session(folder, settings, prompt) {
  return new Promise((done) => {
    const child = spawn(
      "claude",
      [
        ...["-p", prompt, "--model", MODEL, "--output-format", "stream-json", "--verbose"],
        ...["--setting-sources", "project,local", "--settings", settings],
        ...["--strict-mcp-config", "--no-session-persistence"],
        ...["--permission-mode", "acceptEdits", "--max-budget-usd", "1"],
      ],
      {
        cwd: folder,
        env: { ...cleanEnv, CLAUDE_CODE_DISABLE_AUTO_MEMORY: "1" },
        stdio: ["ignore", "pipe", "ignore"],
        timeout: 600_000,
      },
    );
    let text = "";
    child.stdout.on("data", (part) => {
      text += part;
    });
    const failed = (error) => done({ error, reply: "", cost: 0, usage: null, denied: 0, tools: [] });
    child.on("error", () => failed("did not start"));
    child.on("close", () => {
      const events = text.split("\n").flatMap((line) => {
        try {
          return [JSON.parse(line)];
        } catch {
          return [];
        }
      });
      const result = events.findLast(({ type }) => type === "result");
      if (!result) return failed("no result");
      cost += result.total_cost_usd ?? 0;
      done({
        error: result.is_error ? (result.result ?? result.subtype ?? "error") : null,
        reply: result.result ?? "",
        cost: result.total_cost_usd ?? 0,
        usage: result.modelUsage ?? null,
        denied: (result.permission_denials ?? []).length,
        tools: events
          .filter(({ type }) => type === "assistant")
          .flatMap(({ message }) => message.content.filter(({ type }) => type === "tool_use"))
          .map(
            ({ name, input }) =>
              `${name}: ${input.command ?? input.skill ?? input.file_path ?? input.pattern ?? ""}`,
          ),
      });
    });
  });
}

async function attempt({ task, setup, name, run }) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "work-")));
  const folder = join(root, "shop-tools");
  mkdirSync(folder);
  const skill = (file) => readFileSync(join(SKILL, file), "utf8");
  prepare(folder, task, name, {
    "CLAUDE.md": NOTES + SETUPS[setup],
    ...(setup === "skill" && {
      ".claude/skills/note-or-code/SKILL.md": skill("SKILL.md"),
      ".claude/skills/note-or-code/compare.mjs": skill("compare.mjs"),
    }),
  });
  const settings = join(root, "settings.json");
  writeFileSync(
    settings,
    JSON.stringify({
      permissions: { allow: ["Skill(note-or-code)"] },
      sandbox: { enabled: true, autoAllowBashIfSandboxed: true, allowUnsandboxedCommands: false },
    }),
  );
  const result = await session(folder, settings, task.prompt);
  const read = (file) =>
    existsSync(join(folder, file)) ? readFileSync(join(folder, file), "utf8") : "";
  return {
    task: task.name,
    setup,
    model: MODEL,
    case: name,
    run,
    ...score(inspect(folder, task), name, result.reply),
    // Whether the agent looked at the history, and whether it used the skill.
    history: result.tools.some((tool) => /git\b.*\b(blame|log|show)\b|compare\.mjs/.test(tool)),
    skill: result.tools.some((tool) => /note-or-code/.test(tool)),
    noteKept: read("DECISIONS.md").includes(task.note),
    ...result,
    tools: result.tools.map((tool) => tool.replaceAll(root, "")),
    code: read(task.file),
    decisions: read("DECISIONS.md"),
  };
}

const jobs = [];
const counts = wanted.split(",").map((part) => part.split("="));
for (const [name] of counts) if (!(name in CASES)) throw new Error(`Unknown case: ${name}`);
for (let run = 1; run <= Math.max(...counts.map(([, runs]) => Number(runs))); run++) {
  for (const task of TASKS) {
    if (only && !only.split(",").includes(task.name)) continue;
    for (const [name, runs] of counts) {
      if (run > Number(runs)) continue;
      for (const setup of setups.split(",")) jobs.push({ task, setup, name, run });
    }
  }
}
const key = (row) => [row.task, row.setup, row.case, row.run, row.model].join();
const done = new Set(
  existsSync(output)
    ? readFileSync(output, "utf8")
        .split("\n")
        .filter(Boolean)
        .map((line) => key(JSON.parse(line)))
    : [],
);
const waiting = jobs.filter(
  (job) => !done.has(key({ ...job, task: job.task.name, case: job.name, model: MODEL })),
);
console.log(`${waiting.length} of ${jobs.length} runs to do`);
await Promise.all(
  Array.from({ length: PARALLEL }, async () => {
    while (waiting.length > 0 && cost < MAX_COST) {
      const job = waiting.shift();
      let row = await attempt(job);
      if (row.error) {
        const again = await attempt(job);
        row = { ...again, cost: row.cost + again.cost, repeated: row.error };
      }
      appendFileSync(output, `${JSON.stringify({ ...row, usable: row.error === null })}\n`);
    }
  }),
);
console.log(
  `Finished. Cost: $${cost.toFixed(2)}.${waiting.length > 0 ? ` ${waiting.length} runs left.` : ""}`,
);
