---
name: code-review
description: "Review a PR, a branch, or a commit: repo rules, the ticket, a three-model bug panel, design and simplification reviewers, blast radius, and specialist reviewers chosen by the changed files. The database reviewer also measures queries on production through the repo's read-only path. Report only, never posts. Use for 'review PR 123', 'code review this', or /code-review."
disable-model-invocation: true
---

# Code review

Review a change and write a report with a verdict. This is a report only. Do not edit code, and do not post anything to GitHub or to the tracker.

Each spawn names a veshstack subagent such as `veshstack:db-reviewer`. Pass that name as the subagent type (Claude Code `subagent_type`, Devin `run_subagent` `profile`). Do not pass a `model`. The agent file sets it.

## Step 1. Target

- **No argument:** the PR for the current branch. Run `gh pr view` and `gh pr diff`.
- **A PR number:** run `gh pr view <n>` and `gh pr diff <n>`.
- **A commit hash:** run `git show <hash> --stat` and `git diff <hash>~1..<hash>`.

Get the changed file list with `gh pr diff <n> --name-only`, or `git diff --name-only <hash>~1..<hash>`.

When the target is not the current branch, read its code in a separate worktree: `git fetch origin pull/<n>/head:review-<n>`, then `git worktree add /tmp/review-<n> review-<n>`. Never check out over the user's working tree. Remove the worktree and the branch after Step 6.

## Step 2. Repo rules and setup

Read the repo's own review rules: `REVIEW.md`, `AGENTS.md`, `CLAUDE.md`, and the docs that they name for the changed areas. These rules win over the generic checks in this skill. They can also add triggers and specialists to Step 4.

If the repo documents a code generation step that the review depends on (for example, protobuf code generation), run it in the review worktree first.

## Step 3. Intent and ticket

Write one paragraph of intent from the PR description, the commits, and the linked issues. When the change comes from a ticket, run the **ticket-context** skill in review mode. Use its brief, its comparison with the ticket, and its affected paths.

## Step 4. Reviewers

Start every reviewer in one message, so that they run in parallel. Each reviewer gets the intent, the diff, the changed file list, the affected paths (if any), the paths of the repo rules from Step 2, the review worktree path, and [`references/finding-format.md`](references/finding-format.md).

**Always run:**

| Reviewer | Subagent |
|---|---|
| Bug panel A, B, C | `veshstack:panel-a`, `veshstack:panel-b`, `veshstack:panel-c`, each with [`../interrogate/references/reviewer-prompt.md`](../interrogate/references/reviewer-prompt.md) filled as **interrogate** Step 3 says, but with `{SPECIALIST_LENSES}` empty, because the specialists below run as their own agents |
| Design | `veshstack:design-reviewer` |
| Simplifier | `veshstack:simplifier` |

In the same message, run the **blast-radius** skill on the diff, unless `ticket-context` already ran it on this diff.

**Run when triggered.** Match the path triggers against the changed file list. Match the content triggers against the diff.

| Specialist | Subagent | Triggers |
|---|---|---|
| Security | `veshstack:security-reviewer` | Auth, session, middleware, handler, and input-parsing code. Diff contains secrets, tokens, crypto, or SQL built from strings |
| Concurrency | `veshstack:concurrency-reviewer` | Workers, schedulers, consumers. Diff contains threads, goroutines, locks, async shared state, or `FOR UPDATE` |
| Database | `veshstack:db-reviewer` | Migrations, repository or query code, ORM models, SQL files, cache or Redis key code. Diff contains SQL, transactions, or row locks |
| Infra | `veshstack:infra-reviewer` | Terraform, Docker, CI workflows, deployment and cloud config |
| API contracts | `veshstack:api-reviewer` | Protobuf, OpenAPI, GraphQL schemas, public API types, event and stream payloads |
| Tests | `veshstack:test-reviewer` | Test files and test helpers, or behavior changes that come with no test change |

## Step 5. Consolidate

Wait for every reviewer. Then check each finding yourself:

1. **Read the code** at the location. Search for the same pattern elsewhere in the repo.
2. **Run `git blame`** to see whether the lines are new in this change or older.
3. **Check the repo rules** from Step 2.
4. **Score the confidence.** 80 or more: verified end to end, by a trace or a measurement. 50 to 79: likely, not fully verified. Below 50: do not report it.

Put each finding in one class: valid, out of scope (older code), over-engineering, or false positive (the same pattern is used on purpose elsewhere). Merge duplicates. A finding that two or more bug-panel models raised on their own carries more weight. When reviewers disagree, read the code and decide. Apply [`../interrogate/references/lead-judgment.md`](../interrogate/references/lead-judgment.md).

## Step 6. Report

Write the report per the **unslop** skill. For each finding, give `file:line`, the problem, the recommendation, and a comment of two or three sentences that the user can paste into the review.

- **🔴 Must Fix** (confidence 80 or more): bugs, security, data integrity, correctness. These block the merge.
- **🟡 Suggested** (confidence 50 to 79).
- **⚪ Pre-existing:** real problems that `git blame` shows are older than this change.
- **Skipped:** false positives, invalid findings, and over-engineering, each with the reason.
- **🔵 Simplification:** from the simplifier.
- **⚙️ Production measurements:** from the database reviewer. Each number with its query, environment, and time, or the reason why the inspection was skipped.
- **Ticket:** done, missing, different and better, different and worse, outside the ticket (from `ticket-context`).
- **Blast radius:** the safety fact, proven or unproven, and the confirmed risks.
- **Test coverage assessment.**
- **Design assessment.**
- **Verdict:** Approve, Request Changes, or Needs Discussion, with a short reason.
