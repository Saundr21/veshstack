# Set up veshstack

In this page you install the plugin, pick which models veshstack uses, and run your first task. Setup is one command plus a short conversation.

## Install the plugin

In a Cursor chat, run:

```text
/add-plugin veshstack
```

Cursor confirms the plugin is installed.

## Pick your models

Run:

```text
/setup-veshstack
```

[`/setup-veshstack`](../../skills/setup-veshstack/SKILL.md) detects the models you have access to, asks for a reasoning budget, shows you each agent (code delegates, judgment, the review panels), and asks what you want. Answer the questions. It writes your choices to `agent-templates/models.json` in your veshstack checkout and regenerates the agent files: `agents/` for Devin and `claude/agents/` for Claude Code.

Each agent has one model on each harness. On Devin the table stores a full model family such as `claude-opus-5-5`, because short names such as `opus` can point to an older model. The effort comes from the budget. The default is your session's effort: on Claude Code an agent on another model runs at that model's default effort, and on Devin an agent runs the model's default variant. To change one agent later, run `/setup-veshstack` again.

An agent whose model is `null` has no model line. On Claude Code it runs on your session's model. On Devin it runs on the default subagent model. The three panel agents (`panel-a`, `panel-b`, `panel-c`) should stay on three different models, because `/interrogate` and `/arena` get their signal from model diversity.

## Accept the verification offer, or don't

At the end of setup, `/setup-veshstack` looks for a way to prove app behavior in your project, either a `verify-*` skill or an existing harness. If it finds neither, it offers once to generate one with [`/create-verification-skill`](../../skills/create-verification-skill/SKILL.md).

Say yes and it writes `.claude/skills/verify-<app>/`, a project-local skill that teaches agents to drive your app the way a user does. It proves the skill works once before handing it over. Say no and setup moves on. You can run `/create-verification-skill` yourself any time. [Verify and ship](./06-verify-and-ship.md#create-a-project-verification-skill) covers when it earns its place.

After setup, start a new chat. The model rule applies to new sessions.

## Run your first task

Pick something real but small, and describe it the way you'd describe it to a colleague:

```text
/vesh-mode add a --json flag to this command. text output stays byte-identical. verify both.
```

Watch the todo list. Its first items are the matched playbook's steps copied in, the Feature playbook for this prompt. If `/vesh-mode` skips a step, the step stays in the list with `skip: <reason>`, so you can see what it chose not to do.

From here you can type normal follow-ups. `/vesh-mode` is sticky. It stays on for the conversation until you opt out by saying so.

Next: [Route work through `/vesh-mode`](./02-vesh-mode.md).
