### Opening a PR

Invoked at the end of every other playbook.

**Worktree.** Work from a git worktree off main. Subagents inherit it. Multiple subagents on the same branch each get their own worktree, or `git fetch && git reset --hard origin/<branch>` between them. Dirty branch with unrelated work: patch out, fresh worktree, apply. Snarled worktree: reset from main, redo minimally.

**Commits.** Commit liberally. Before the first push, rebase into small, ordered commits. Each commit is a future PR: landable, ordered to tell the story. Make a new commit for each fix. Do not amend. After the first push, do not rewrite history, with one exception: to bring a single PR on trunk up to date, rebase it onto trunk and push with `git push --force-with-lease`. Never use a plain `--force`.

**PRs.** Run `/deslop` over the diff before commit. Then run `/create-pr`. It commits, pushes, opens the PR from the repo template or updates the PR that exists, and gives the link. Its rules win over this playbook. Write the commit message, PR title, and PR body in ASD-STE100 Simplified Technical English, then apply `/unslop`.

**Ticket.** When the work comes from a ticket, list the differences from the ticket in the PR body, from the **ticket-context** brief. If a difference is better than the ticket, show the draft tracker comment from `ticket-context` step 5 and ask before you post it.

**Size and stacks.** Prefer five narrow PRs to one large PR. A stack is a base-branch chain. The root PR targets trunk. Each child branch rebases onto its parent's exact tip before its first push, and its PR targets the parent branch. `/create-pr` always opens the PR against `main`, so for a child, run it and then retarget the PR with `gh api -X PATCH repos/<owner>/<repo>/pulls/<number> -f base=<parent-branch>`. Use `gh api`, because `gh pr edit` fails on some repos. To update a pushed child branch in a stack, merge its parent into it. Do not rebase it. A single PR on trunk updates by rebase, per **Commits**. Branch from trunk only for independent work.

**Babysit.** Opening a PR does not start a babysit. Post the URL and keep building. Finish the phase or stack first. Run a separate babysit pass only when the user asks for one after the whole stack exists. A babysit for each new PR stalls the build and spends checks on commits that later waves restart. Push back when feedback drifts from intent.

A subagent that opens a PR runs `interrogate`, `/deslop`, and `/create-pr`, and posts the URL. Then it returns to the parent without babysitting.
