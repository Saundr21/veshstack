# Wiki look-up

A repo wiki (DeepWiki) is a generated map of a repo. Use it to find where to look. It is not evidence.

## When to use it

Use it only when all of these are true:

- **A wiki tool is in the session.** On Claude Code, look for tools named `mcp__<server>__read_wiki_structure` and `mcp__<server>__ask_wiki_question`. On Devin, call `mcp_list_servers`, then `mcp_list_tools` for each server, and look for `ask_wiki_question`.
- **The repo is indexed.** Get `owner/repo` from `git remote get-url origin`. Call `read_wiki_structure` with it. If the result says that the repository is not found, continue without the wiki, and say once that no wiki was available.
- **The question is larger than one function** that you can read directly.

When two wiki servers are available, use the one that also has `list_wiki_repos` for a private repo. The free public server reads public repos only.

## How to use it

1. Read the page tree once with `read_wiki_structure`.
2. Ask one or two specific questions with `ask_wiki_question`: which modules, files, and entry points relate to the question, and which other modules, services, or clients depend on them. Ask for file paths and symbol names.
3. Keep the result as a short list of starting points (file paths, symbols, module names), labeled unverified.

Use at most three wiki calls for each look-up. If this session already has a look-up for the same question, reuse it.

## Rules

- The wiki describes the default branch at its last index. It can be behind the code, and it does not know the current branch.
- Never cite the wiki as proof. Check each claim in the code, and cite the code.
- When the wiki and the code disagree, the code is correct. Say where they disagree, so that the user knows that the wiki is out of date.
- The wiki says what the code does, not why. For a reason, use the **why** skill.
- Do not call `generate_wiki`. It can cost credits, and only the user starts it.
