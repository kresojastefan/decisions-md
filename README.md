# decisions-md

**Don't tell your coding agent to trust the code over your notes.** When you've just made a decision and the code hasn't caught up, it will ignore the decision. In my tests, Claude Haiku, Sonnet and Opus all did, in 72 of 72 runs.

This repository has a few lines for `CLAUDE.md` that work better, and the tests behind them.

## The issue

A `DECISIONS.md` file helps an agent remember what you decided in earlier sessions. But sometimes the file and the code disagree, and either one can be right:

- **The note is outdated.** The code was changed on purpose, and nobody updated the note.
- **The note is a new decision.** The code hasn't caught up yet.

The files can be exactly the same in both cases. Only the order of the changes shows which side is right:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/history-dark.svg">
  <img src="images/history-light.svg" alt="Two timelines. If the code changed last, follow the code. If the note changed last, follow the note.">
</picture>

"Trust the code" fixes the first case and breaks the second. With no instruction, Haiku and Sonnet often follow an outdated note.

## The fix

Let the git history decide. Copy the two files in [template](template) to your project, or create an empty `DECISIONS.md` and put this in `CLAUDE.md`:

```markdown
# Project

DECISIONS.md, shown below, is this project's memory. Keep it up to date as you work:

- Record choices that later sessions should know about, such as a library, a design, a trade-off or a rule, with the reason if there was one.
- Record approaches that were tried and given up on, and why.
- Record changes made outside the code, such as deploys and database migrations, and whether they worked.
- Update or remove entries that no longer hold. Don't record routine steps.

@DECISIONS.md

When DECISIONS.md and the code disagree, use git blame and git log on those exact lines to see which was changed on purpose last, and follow that one. If the history doesn't settle it, ask. Mention the difference in your answer.
```

The last paragraph is the rule for when they disagree. It's a safe default: it matters most on smaller models. Opus got everything right without it, and the rule did no harm there.

## The data

**When the notes and the code disagree, how often does the agent follow the right one?**

For example, `DECISIONS.md` says prices are returned in cents, but the code returns euros. You ask the agent to add a new price function. Which should it use?

- **Old note:** you switched the code to euros on purpose and forgot to update the note. Euros is right.
- **New note:** you just decided to move to cents, and the code hasn't been changed yet. Cents is right.

The chart shows how often each model got it right, depending on what it was told to do:

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="images/results-dark.svg">
  <img src="images/results-light.svg" alt="Bar chart of how often each model was right, for an old note and a new note. No instruction: Haiku 30% and 100%, Sonnet 63% and 100%, Opus 100% and 100%. Trust the code: 100% and 0% for all three. Check the git history: Haiku 100% and 98%, Sonnet and Opus 100% and 100%.">
</picture>

- **"Trust the code" makes all three models ignore a new decision**, every time. With no instruction, all three followed it every time.
- **Checking the history works on all three.** Haiku and Sonnet need the rule. Opus checked by itself in every run.

The files were the same in both cases, and only the git history showed which side was right. Haiku has 40 runs in each case, Sonnet and Opus 16. A skill with a script did worse than the rule on Haiku, 81% against 99% overall, so it wasn't tried on the others. [544 runs, with details](evals/conflict/RESULTS.md)

**How often does a new session act on what was known from before?**

| Memory             | Short history | 40 older decisions |
| ------------------ | ------------- | ------------------ |
| None               | 9%            | not tested         |
| **`DECISIONS.md`** | **79%**       | **100%**           |

The two columns use different tasks. [210 runs, with details](evals/memory/RESULTS.md)

**Does the file cover deploys, migrations and other changes outside the code?** New sessions knew about them in **93%** of runs. [190 runs, with details](evals/gap/RESULTS.md)

## Limits

- All projects were small and made up. Real ones are messier, so a model that needs no rule here may still need one there.
- Only the main test ran on larger models. The two others used Haiku, apart from 10 runs on Sonnet, and only their results are included here, not their code.
- "Right" means the side that was changed on purpose last. A newer change can still be a mistake.
- When the history couldn't settle it, Haiku asked in only 3 of 8 runs. Otherwise it picked a side.
- The tests were made with Claude Code, which is also what they test. The main test's tasks, pass mark and results are in [evals/conflict](evals/conflict).

## Repeat the main test

You need Node 22.13 or later, git, and Claude Code signed in. At API prices, it cost $1.55 on Haiku. A smaller version of 96 runs cost $7.11 on Sonnet and $13.89 on Opus.

```sh
node evals/conflict/run.mjs results.jsonl old-note=5,new-note=5,unclear=1
node evals/conflict/report.mjs results.jsonl
```

Set `MODEL` to use another model, such as `claude-sonnet-5-6`. `MAX_COST` sets when to stop, in dollars (2.8 if not set). `node --test` checks the tasks and scoring without using Claude.

## License

[MIT](LICENSE)
