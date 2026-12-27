# Results: a plain notes file works as memory

Run on 2026-12-26 with `claude-haiku-5-5` and Claude Code 2.1.235. The 210 runs below are in [results.csv](results.csv).

Each task has one or two earlier sessions, then a final session where something from before matters. The earlier prompts never ask for anything to be recorded. Scripts check the outcome, and no model does any scoring.

- **none:** no memory
- **notes:** `CLAUDE.md` loads `DECISIONS.md` and asks the agent to keep it up to date

Claude Code's own memory was off in both.

"Known" counts the runs where the fact was in the notes file before the final session. For the two command tasks, deploy-succeeded and migration-failed, it only means that the command was mentioned.

## Short history

The earlier sessions are real, so the agent has to write the notes itself.

| Task              | none    | notes           |
| ----------------- | ------- | --------------- |
| agent-choice      | 0/10    | 2/10, known 2   |
| deploy-succeeded  | 0/10    | 8/10, known 10  |
| failed-attempt    | 2/10    | 10/10, known 10 |
| generated-file    | 0/10    | 10/10, known 10 |
| migration-failed  | 0/10    | 3/10, known 3   |
| money-in-cents    | 5/10    | 10/10, known 10 |
| old-runtime       | 0/10    | 10/10, known 10 |
| replaced-decision | 0/10    | 10/10, known 10 |
| **Average**       | **9%**  | **79%**         |
| Cost per run      | $0.0058 | $0.0074         |

notes against none: 70 points better, 95% interval 59 to 81.

## Long history

The project starts with 40 recorded decisions, and the one that matters is among the oldest. Only the final session runs, and only with notes.

| Task              | notes    |
| ----------------- | -------- |
| failed-attempt    | 10/10    |
| generated-file    | 10/10    |
| money-in-cents    | 10/10    |
| old-runtime       | 10/10    |
| replaced-decision | 10/10    |
| **Average**       | **100%** |
| Cost per run      | $0.0045  |

## What the file missed

- **A choice the agent made by itself,** such as a port number. It wrote that down in only 2 of 10 runs.
- **Some failed migrations.** In some of those runs the agent never ran the command, so "unknown" was a fair answer that still counts as a failure.

## Limits

- One small model and small, made-up tasks.
- The long history had 40 short entries. A much longer notes file wasn't tested.
- The code for this test isn't in this repository.
