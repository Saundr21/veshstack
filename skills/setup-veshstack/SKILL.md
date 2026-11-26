---
name: setup-veshstack
description: Configure which model and reasoning effort each veshstack agent uses, on Devin and on Claude Code. Edits the agent table and regenerates the agent files. Use for /setup-veshstack, "configure veshstack models", "veshstack budget", or changing veshstack's model choices.
---

# Setup veshstack

veshstack's skills name agents such as `veshstack:panel-a`, not models. Each agent gets its model from its agent file: `agents/<name>.md` for Devin and `claude/agents/<name>.md` for Claude Code. The source for every agent is in `agent-templates/`: one template for each agent (`agent-templates/<name>.md`, with the description and instructions) and one table (`agent-templates/models.json`, with the models). The script `scripts/sync-agents.ts` in this skill writes both agent folders from these files. Do not edit the generated agent files by hand. Edit the table, then run the script.

## Steps

### 1. Find the veshstack checkout

Edit the user's checkout. Never edit a cached plugin copy.

- Devin: run `devin plugins info veshstack` and read the `source:` line.
- Claude Code: find the veshstack entry in `~/.claude/plugins/installed_plugins.json`, then its marketplace source in `~/.claude/plugins/known_marketplaces.json`. A path under `~/.claude/plugins/cache/` is a copy. Use the marketplace source path.
- If neither gives a local checkout, ask the user for the path.

The checkout contains `agent-templates/models.json`. If it does not, stop and tell the user. If the plugin was installed from GitHub, tell the user that the change goes into their checkout and takes effect after they push it and update the plugin.

### 2. Detect the available models

- Devin: run `devin models list`. Each ID is a model family plus an effort suffix, for example `claude-opus-5-5-xhigh`. Devin short names such as `opus`, `gpt`, or `swe` can point to older models, so the table stores the family (`claude-opus-5-5`), never a short name.
- Claude Code: a model is `opus`, `sonnet`, `haiku`, `fable`, or a full ID such as `claude-opus-5-5`. The effort levels are `low`, `medium`, `high`, `xhigh`, and `max`.

If one CLI is not installed, configure only the other harness and tell the user.

### 3. Show the current state

Read `agent-templates/models.json`. Show one table with these columns: agent, what it does (the `description` in `agent-templates/<name>.md`), Devin model, Claude Code model, effort.

### 4. Ask for a budget

Ask with the structured question tool (`ask_user_question` on Devin, `AskUserQuestion` on Claude Code). Offer these options with these exact labels, and name the current budget:

- `session default (default)`
- `xhigh`
- `high`
- `medium`
- `max`

The budget is the effort for every agent. `session default` is `null` in the table and sets no effort:

- Claude Code: an agent on the session's model runs at the session effort. An agent on another model runs at that model's default effort. The `CLAUDE_CODE_SUBAGENT_EFFORT` environment variable changes that default for all subagents.
- Devin: the agent file names the model family without an effort suffix, and Devin runs the family's default variant (for example `claude-opus-5-5` runs as `claude-opus-5-5-medium`).

Do not recommend `max`. Use it only when the user chooses it. An agent that has its own `effort` in the table keeps it. Tell the user which agents keep their own effort.

### 5. Ask for agent changes

Ask whether to accept the table as it is or to change agents. For each change, offer the models from step 2 for that harness.

The panel agents (`panel-a`, `panel-b`, `panel-c`) must stay on three different models on each harness, because `interrogate` and `arena` get their signal from model diversity. If a change puts two panel members on the same model, warn the user before you write.

A model value of `null` writes no model line. On Claude Code that agent runs on the parent's model. On Devin it runs on the default subagent model.

### 6. Validate

For each agent on each harness, check the model and the effort together:

- Devin: with an effort, `<family>-<effort>` must be an ID in `devin models list`. If the family has no ID at that effort, use the highest listed effort below it and tell the user. With no effort, at least one listed ID must start with `<family>-`.
- Claude Code: the model must be one of the values in step 2.

If a value fails, ask again. Do not write a value that failed.

### 7. Write and regenerate

Write `agent-templates/models.json`. Then run this command from the checkout:

```
bun skills/setup-veshstack/scripts/sync-agents.ts
```

The script rewrites `agents/`, `claude/agents/`, and the `agents` list in `.claude-plugin/plugin.json`. Then run it again with `--check`. It must report no changes.

### 8. Verify and report

- `claude plugin validate .` must pass.
- `devin plugins info veshstack` must list every agent.

Show the user a before → after table of every agent that changed. Tell the user when the change applies:

- Devin, local install: from the next session.
- Claude Code: after `claude plugin update`, in a new session.

### 9. Offer a verification skill (optional)

Check whether the project has a way to drive the real app for proof (a `verify-*` skill, or an existing harness). If not, offer once: "want a project-local verification skill, so agents can drive the app the way a user does and prove changes work? I can generate one with /create-verification-skill." On yes, invoke `/create-verification-skill` (resolves wherever veshstack is installed: workspace, user, or plugin). On no, move on without pushing.
