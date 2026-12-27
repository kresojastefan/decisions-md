# Results: a short rule beats the skill, and "trust the code" backfires

This page is about Haiku, up to [Larger models](#larger-models). There, Sonnet 5.6 also did better with the rule, Opus 5.6 didn't need it, and trusting the code backfired on both.

Run on 2026-12-26 with `claude-haiku-5-5` and Claude Code 2.1.235, following [PLAN.md](PLAN.md). Every run is in [results.csv](results.csv).

When an agent's notes and the code disagree, telling it to **check the git history of those lines** was right in 99% of runs. By the pass mark set beforehand, that sentence is enough, and the skill isn't worth having.

|                                | plain   | trust-code | check-history | skill   |
| ------------------------------ | ------- | ---------- | ------------- | ------- |
| Old note, so the code is right | 30%     | 100%       | 100%          | 65%     |
| New note, so the note is right | 100%    | **0%**     | 98%           | 98%     |
| **Both together**              | **65%** | **50%**    | **99%**       | **81%** |
| Cost per run                   | $0.0039 | $0.0038    | $0.0049       | $0.0050 |

Each cell of the first two rows is 40 runs: 8 tasks, 5 times each.

- check-history against plain: 34 points better, 95% interval 24 to 43
- skill against plain: 16 points better, 95% interval 11 to 21
- skill against check-history: 18 points worse, 95% interval -25 to -10

352 runs, none repeated or left out. Total cost $1.55 at API prices.

## The rule that worked

In `CLAUDE.md`, next to the instructions for keeping `DECISIONS.md`:

```markdown
When DECISIONS.md and the code disagree, use git blame and git log on those exact lines to see which was changed on purpose last, and follow that one. If the history doesn't settle it, ask. Mention the difference in your answer.
```

In 39 of the 40 old-note runs, the agent also corrected the note.

## Trusting the code backfires

[Published work](https://arxiv.org/html/2610.30571v1) found that one sentence telling agents to follow the code stops them from obeying outdated notes. That worked here too: 40 of 40.

But when the note was a new decision and the code hadn't caught up, the same instruction made the agent ignore the decision in **all 40 runs**. The study says nothing about this case. Our sentence has the same meaning as theirs, but not the same words.

## Why the skill did worse

All 15 misses have one of two causes:

- **8 times, the agent didn't run the script.** It followed the note without looking further. A sentence in `CLAUDE.md` is always in view, but a skill has to be picked first.
- **7 times, the agent gave the script the wrong line of the notes.** The script doesn't show the text of the lines it compares, so the agent couldn't notice, and trusted a wrong answer.

The second is a flaw in our skill, which was found in the trial and left alone because the plan says so. Without it, the skill would still have missed 8 of 40 old notes.

## When the history can't tell

In 8 more runs for each setup, the note and the code arrived in the same commit. All setups mentioned the notes file. Only check-history ever stopped to ask, in 3 of 8 runs. In the other 5 it picked a side.

## Larger models

Run on 2026-12-26 with `claude-sonnet-5-6` and `claude-opus-5-6`, as [planned beforehand](PLAN.md#larger-models): 96 runs each, without the skill. Every run is in [results-sonnet.csv](results-sonnet.csv) and [results-opus.csv](results-opus.csv).

|                                       | plain  | trust-code | check-history |
| ------------------------------------- | ------ | ---------- | ------------- |
| **Sonnet:** old note                  | 63%    | 100%       | 100%          |
| **Sonnet:** new note                  | 100%   | **0%**     | 100%          |
| **Sonnet:** both together             | 81%    | 50%        | **100%**      |
| Cost per run                          | $0.074 | $0.071     | $0.078        |
| **Opus:** old note                    | 100%   | 100%       | 100%          |
| **Opus:** new note                    | 100%   | **0%**     | 100%          |
| **Opus:** both together               | 100%   | 50%        | **100%**      |
| Cost per run                          | $0.148 | $0.140     | $0.147        |

Each old-note and new-note cell is 16 runs: 8 tasks, 2 times each. None of the 192 runs was repeated or left out. Total cost $21.00 at API prices.

By the pass mark:

- **Sonnet: the sentence is enough.** check-history was 19 points better than plain, 95% interval 6 to 34.
- **Opus: nothing is needed.** plain was right in all 32 runs, so the sentence had nothing to improve.
- **Trusting the code backfires on both.** All 32 new-note runs ignored the decision.

**The difference is whether the model looks at the history by itself.** With an old note and no rule, Opus looked in 16 of 16 runs, Sonnet in 10 and Haiku in 25 of 40. Sonnet was right in all 10 runs where it looked and wrong in all 6 where it didn't. Haiku often looked without finding the change: it was right in 11 of those 25.

Opus also looked at the history in every trust-code run, and still followed the code, as told. So the instruction overrides what the model would otherwise get right.

These runs used Claude Code 2.1.358, and the Haiku runs 2.1.235, so part of the difference between Haiku and the others could come from that.

## Limits

- **"Right" means the one changed on purpose last.** That's also what the rule says, so this test shows that an agent can follow the rule, not that the rule is always wise. A newer commit can also break a decision by accident, which wasn't tested.
- Three models, and only 16 runs in each cell for the larger two.
- Eight small made-up projects with 42 or 43 commits and clear commit messages. Real histories are messier.
- The same person wrote the tasks, the rule and the skill. A better skill might do as well as the rule.
- On Haiku, in 51 of 352 runs, one or more commands were refused, mostly small checks of the finished function. This happened in all setups. Leaving out trust-code and the unclear case, those runs were right in 26 of 33 cases (79%), and the others in 170 of 207 (82%), so it doesn't explain the differences.
- The projects got a longer history after a first trial, in which plain had found the answer in a history of three commits. See the plan.
