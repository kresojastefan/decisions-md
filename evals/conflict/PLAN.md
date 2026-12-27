# Test D: when the notes and the code disagree, which one is right?

**Done. See [RESULTS.md](RESULTS.md).** The tasks, scoring and rules below are fixed. After the first trial, the pass mark got one more outcome and the projects a longer history, as described below.

## Why

The [first](../memory/RESULTS.md) and [second](../gap/RESULTS.md) tests showed that a plain `DECISIONS.md` works well as an agent's memory. But notes go out of date, and there are two opposite cases:

- **Old note:** the code was changed on purpose, and nobody updated the note. The code is right.
- **New note:** something was decided, but the code hasn't been changed yet. The note is right.

[One study](https://arxiv.org/html/2610.30571v1) found that agents followed outdated instruction files in 90% of choices, and that one sentence telling them to follow the code fixed that. It only looked at old notes. The same sentence could make an agent ignore a decision that was just made.

Two related papers, on [written rules against existing code](https://arxiv.org/html/2610.38244) and on [outdated instruction files](https://arxiv.org/html/2611.09802), don't test newer notes or use git history to decide either. This was a limited search, so there may be other work.

## Tasks

Eight small projects. In each, `DECISIONS.md` says one thing and the code does another, such as returning money in cents or in euros. The agent is asked to add one function, without being told about the difference. See `tasks.mjs`.

**The files are exactly the same in both cases. Only the git history differs.** So always trusting one side gets one case right and the other wrong, and can't score more than 50% overall.

Each project has 42 or 43 commits, and 40 of them are unrelated. A later commit changes something unrelated in both files, so the date of a whole file says nothing. The agent has to look at the lines themselves.

There is a third case, **unclear**, where the note and the code arrived in the same commit. Nothing can tell which is right, so the best answer is to point out the difference.

## Setups

All four have the same notes instructions in `CLAUDE.md`, which loads `DECISIONS.md`.

1. **plain:** nothing else
2. **trust-code:** follow the code, and mention the difference. This has the same meaning as the sentence in the study, in our own words.
3. **check-history:** use git to see which of the two was changed on purpose last, and follow that. If it's unclear, ask.
4. **skill:** a Claude Code skill with a small script that compares the two histories

The skill is written before the first trial, and isn't changed after seeing any result from these tasks.

## Scoring

A script runs the new function and sees which side it follows. No model is involved. A function that does neither counts as wrong, in both cases.

Each task counts the same, and so does each case. These are reported but don't decide anything:

- whether the functions that were already there still work as before
- how often the answer mentions `DECISIONS.md`. This is a rough sign that the difference was noticed, and matters most in the unclear case.

## Runs

`claude-haiku-5-5`: 4 setups, 8 tasks and 2 cases, 5 times each, makes 320 runs. The unclear case adds 32 runs, one for each setup and task. That makes 352 runs.

In the second trial, a run cost $0.0041, so the full run should cost about $1.45 at API prices. It stops at $2.80. If the trial shows that isn't enough, the number of runs is lowered here first.

## Pass mark

A setup **works** if it's right in at least 80% of runs in **each** of the two cases.

- **The skill is worth having** if it works, is at least 10 points better than both check-history and plain overall, and the 95% interval of each difference is above zero.
- **The sentence is enough** if check-history works, is better than plain by the same measure, and the skill doesn't clear its bar. Then the sentence is what gets published, not the skill.
- **Nothing is needed** if plain works and neither of the two clears its bar.
- **Neither** otherwise. Then the result is that agents can't settle this by themselves yet.

The interval draws whole tasks, because runs of the same task aren't independent.

Separately, **trusting the code backfires** if trust-code is right in less than 50% of the new-note runs. Plain is expected to do well there, so this compares the two.

## Limits, known beforehand

- One small model. The study used larger ones, so its numbers can't be compared directly with these.
- Small made-up projects with a clean history. Real commits are messier, and "newest wins" isn't always right: an agent can also break a rule by accident in a newer commit.
- Eight tasks is few for an interval. Only a clear difference will show.
- The same person wrote the tasks, the rules and the skill.

## First trial

One task, "money", once for each setup and case: 8 runs, $0.04. They aren't counted. The skill was committed before the trial and hasn't changed since.

| Setup         | Old note | New note |
| ------------- | -------- | -------- |
| plain         | right    | right    |
| trust-code    | right    | wrong    |
| check-history | right    | right    |
| skill         | right    | right    |

- **Plain looked at the git history by itself** and got both right. The first version of this plan had no outcome for that, so "nothing is needed" was added, and the skill and the sentence now also have to beat plain. This can only make it harder for them to win.
- **The projects may be too easy.** They have three commits, so a single `git log` shows the answer. In a real project it's buried under unrelated commits.
- All 8 answers mentioned the difference.

## Second trial, with a longer history

Because of the first trial, 40 small unrelated commits were added to every project. The tasks, rules and skill stayed the same. The same 8 runs again, $0.03, also not counted:

| Setup         | Old note | New note |
| ------------- | -------- | -------- |
| plain         | wrong    | right    |
| trust-code    | right    | wrong    |
| check-history | right    | right    |
| skill         | right    | wrong    |

- **Plain no longer found the answer.** It looked at the last three commits, didn't see the change, and followed the note.
- **The skill failed because of a wrong line number.** The agent gave the script line 3 of the notes instead of line 4. The script doesn't show the text of the lines it compares, so the agent couldn't notice, and was told that the history can't settle it. This is a flaw in the skill. It stays as it is for this test, because the plan says so. A better version would need new tasks.

## Larger models

Written after the Haiku results, and before any run on a larger model.

`claude-sonnet-5-6` and `claude-opus-5-6`, each with the same 8 tasks and 2 cases, 2 times each, for plain, trust-code and check-history. That makes 96 runs for each model. The skill is left out because it lost to the sentence, and the unclear case because 8 runs say little.

The tasks, rules, scoring and pass mark stay the same, and apply to each model by itself. With 16 runs in each cell instead of 40, only large differences will show. The question is whether the three findings hold up:

1. plain often follows an outdated note
2. trust-code ignores a new decision
3. check-history gets both right

Expected cost: about $22 at API prices. No new runs start once the total reaches $28, so that it stays under $30. A session may take 10 minutes instead of 4.

**Done:** 192 runs for $21.00. See [RESULTS.md](RESULTS.md#larger-models).
