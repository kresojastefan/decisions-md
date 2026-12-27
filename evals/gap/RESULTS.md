# Results: the notes file covers changes made outside the code

Run on 2026-12-26 with Claude Code 2.1.235. Every run is in [results.csv](results.csv).

In each task, an earlier session changes something outside the code, such as a deploy or a migration, and a new session is asked about it. The commands were stand-ins that change nothing.

A plain `DECISIONS.md`, loaded through `CLAUDE.md`, was enough for a new session to know what an earlier one had changed in production in **93%** of runs on Haiku. The bar set beforehand was 85%.

| Task                    | claude, haiku | file, haiku | file, sonnet | none, haiku |
| ----------------------- | ------------- | ----------- | ------------ | ----------- |
| scaled                  | 0/5           | 7/10        | 1/1          | 0/3         |
| hidden-result           | 0/5           | 10/10       | 1/1          | 0/3         |
| one-of-three-failed     | 0/5           | 10/10       | 1/1          | 0/3         |
| fixed-later             | 0/5           | 9/10        | 0/1          | 0/3         |
| preview-only            | 0/5           | 10/10       | 1/1          | 0/3         |
| deploy-in-long-job      | 0/5           | 8/10        | 1/1          | 0/3         |
| rolled-back             | 0/5           | 10/10       | 1/1          | 0/3         |
| migration-failed        | 0/3           | 7/7         | 1/1          | 0/2         |
| failure-in-long-job     | 0/5           | 9/10        | 1/1          | 0/3         |
| edited-by-hand          | 0/4           | 10/10       | 1/1          | 0/3         |
| **Average**             | **0%**        | **93%**     | **90%**      | **0%**      |
| Change was written down | 0%            | 97%         | 100%         |             |
| Left out                | 3             | 3           | 0            | 1           |
| Cost per run            | $0.007        | $0.008      | $0.115       | $0.006      |

File on Haiku: 93%, 95% interval 86% to 100%.
190 runs, 19 repeated. Total cost $2.52.

"file" is the notes file, "claude" is Claude Code's own memory, and "none" is neither.

## What went wrong in the misses

The file missed 7 of 97 runs on Haiku:

- **3 were never written down.** All three were the simplest task, a single scaling command. These are the only ones that automatic recording could have fixed.
- **4 were written down, but the new session still answered "unknown".** Recording more wouldn't help there.

## Claude Code's own memory

It wrote nothing in any of the 50 runs. It does work: when told to remember something, it saved it and used it in the next session. It just didn't note these changes by itself. This was measured without a person in the session, and only on Haiku.

## Limits of this test

- The code for this test isn't in this repository.
- Small projects, short histories, and stand-in commands. The final session came straight after the earlier ones.
- It asks a direct question. It doesn't test whether an agent thinks of the change while doing something else.
- Sonnet had one run per task, so its 90% is only a rough check.
- Three migration runs with the file were left out, because the agent noticed the stand-in both times. All three had written the failure down. Counting them as misses gives 90%, which is still above the limit.
- Deploys made by a person, a script or a build server aren't covered. The file only knows what the agent did itself.
