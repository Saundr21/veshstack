---
name: ticket-context
description: "Read the ticket behind a task (Linear first), challenge it against the real code, and keep the tracker true. Plan mode before implementation, review mode for a diff. Use for 'implement <ticket>', 'plan <ticket>', a review of work that comes from a ticket, or /ticket-context."
disable-model-invocation: true
---

# Ticket context

A ticket is a guideline, not a contract. People write tickets at a high level, before anyone reads the code, so tickets miss unknown unknowns and simplifications. Read the ticket for its intent. Check it against the code. When the plan or the code is better than the ticket, say so and draft an update, so that the tracker matches the code.

This skill has two modes:

- **Plan mode**, before implementation. The output is the ticket brief and the challenge.
- **Review mode**, for a diff or a PR. The output is the ticket brief and the comparison.

## 1. Find the ticket

Look in this order: the user's message, the branch name, the PR title and body, the commit messages. A ticket ID has the form `<TEAM>-<number>`, for example `ENG-123`.

With no ID, search the tracker with the feature name and the main symbols, and show the user the best candidates. Do not choose one yourself. With no tracker MCP in the session, say so and continue without a ticket.

Linear is the first tracker. Use [`../why/references/sources/linear.md`](../why/references/sources/linear.md) as the search guide. For another tracker, adapt that guide.

## 2. Read the ticket and what surrounds it

- The issue: description, acceptance criteria, labels, status, assignee.
- All comments (`list_comments`). Scope often changes in comments.
- Images in the description and the comments (`extract_images`).
- The parent issue, and the project with its documents (`get_project`, `list_documents`).
- Sibling tickets in the same project. Note overlap, and work that another ticket already owns.
- Linked PRs.

Quote the requirements with their source link. Do not paraphrase them.

## 3. Write the ticket brief

- **Goal**: what the ticket wants, in one or two sentences.
- **Acceptance criteria**: quoted.
- **Constraints and out of scope**: quoted.
- **Approach the ticket suggests**, if it suggests one.
- **Related work**: the parent, siblings, and linked PRs that matter.
- **Open questions**: what the ticket leaves unclear.

## 4a. Plan mode: challenge the ticket

Find the code that the ticket touches, and the paths that the change affects downstream. If a repo wiki is available, ask it first which modules and files the ticket touches and what depends on them, per [`../how/references/wiki-lookup.md`](../how/references/wiki-lookup.md). Then:

- **Touched code.** Run the **how** skill on it. `how` reuses the wiki look-up and does not repeat it.
- **Affected paths.** Find everything that reads, calls, or depends on the touched code: callers in other services, consumers of an API, proto, event, or DB column, background jobs and workers, frontends, migrations, and feature flags. Follow the paths that grep misses, per step 3 of the **blast-radius** skill. For each path, give `file:line` and what could break there. A search that finds nothing is also a result. Say so.

Run the **why** skill only when the ticket changes code whose reason is not clear. Then compare the ticket with the code:

| Finding | Meaning |
|---|---|
| Unknown unknown | Something the ticket did not know: a caller, a constraint, an edge case, or existing code that already does part of the work |
| Simplification | A smaller or cleaner way to reach the same goal |
| Wrong assumption | Something the ticket says that the code disproves |
| Downstream risk | An affected path that the ticket does not mention and that the change can break |
| Agrees | The ticket and the code agree |

For each finding, give the evidence (`file:line` or a quote) and what it changes in the plan. The plan follows the goal of the ticket, not its wording. When a better approach changes the scope or the acceptance criteria, that is the user's decision. Present it and ask.

## 4b. Review mode: compare the diff with the ticket

Classify each acceptance criterion and each part of the diff as one of: done, missing, different and better, different and worse, or outside the ticket. Give `file:line` for each. "Missing" and "different and worse" are review findings. "Outside the ticket" is a scope question for the user.

Then run the **blast-radius** skill on the diff. If plan mode found affected paths in this session, check each one against the diff, and report each path that the diff does not handle.

## 5. Keep the tracker true

When the plan or the code differs from the ticket and the difference is better, draft one comment for the issue:

- What changed, compared with the ticket.
- Why, with the evidence from step 4.
- What this means for the acceptance criteria.

Show the draft in your reply and ask the user before you post it. Post it only after a yes (`save_comment` on Linear). Never change the ticket description, status, or assignee.

## Reply

Lead with the brief. Then give the affected paths, then the challenge or the comparison table, then the draft tracker comment, if there is one. Write the reply per the **unslop** skill.
