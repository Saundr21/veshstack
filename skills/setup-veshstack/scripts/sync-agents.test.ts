import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { sync } from "./sync-agents.ts";

let dir = "";

beforeEach(() => {
	dir = mkdtempSync(join(tmpdir(), "sync-agents-"));
});

afterEach(() => {
	rmSync(dir, { recursive: true, force: true });
});

function writeTemplate(
	agent: string,
	frontmatter: string,
	body: string
): void {
	writeFileSync(
		join(dir, "agent-templates", `${agent}.md`),
		`---\n${frontmatter}---\n${body}`
	);
}

function fixture(): void {
	mkdirSync(join(dir, "agent-templates"), { recursive: true });
	mkdirSync(join(dir, ".claude-plugin"), { recursive: true });
	writeFileSync(
		join(dir, "agent-templates", "models.json"),
		JSON.stringify(
			{
				budget: "xhigh",
				agents: {
					"agent-a": { devin: "fam-one", claude: "opus" },
					"agent-b": { devin: null, claude: null },
					"agent-c": {
						devin: "fam-two",
						claude: "sonnet",
						effort: "high",
					},
				},
			},
			null,
			"\t"
		) + "\n"
	);
	writeTemplate(
		"agent-a",
		'description: "agent A does things."\n',
		"\n# Agent A\n\nBody A.\n"
	);
	writeTemplate(
		"agent-b",
		"description: agent B does things.\n",
		"\n# Agent B\n\nBody B.\n"
	);
	writeTemplate(
		"agent-c",
		'description: "agent C does things."\nmax-nesting: 2\nbackground: true\n',
		"\n# Agent C\n\nBody C.\n"
	);
	writeFileSync(
		join(dir, ".claude-plugin", "plugin.json"),
		JSON.stringify(
			{
				name: "fixture",
				version: "1.0.0",
				extra: { keep: "me" },
				agents: ["./stale.md"],
				trailing: true,
			},
			null,
			"\t"
		) + "\n"
	);
}

describe("sync", () => {
	it("generates Devin and Claude agent files and the manifest list", () => {
		fixture();
		sync(dir);
		expect(readFileSync(join(dir, "agents", "agent-a.md"), "utf8")).toBe(
			'---\nname: agent-a\ndescription: "agent A does things."\nmodel: fam-one-xhigh\n---\n\n# Agent A\n\nBody A.\n'
		);
		expect(readFileSync(join(dir, "agents", "agent-b.md"), "utf8")).toBe(
			'---\nname: agent-b\ndescription: "agent B does things."\n---\n\n# Agent B\n\nBody B.\n'
		);
		expect(readFileSync(join(dir, "agents", "agent-c.md"), "utf8")).toBe(
			'---\nname: agent-c\ndescription: "agent C does things."\nmodel: fam-two-high\nmax-nesting: 2\nbackground: true\n---\n\n# Agent C\n\nBody C.\n'
		);
		expect(
			readFileSync(join(dir, "claude", "agents", "agent-a.md"), "utf8")
		).toBe(
			'---\nname: agent-a\ndescription: "agent A does things."\nmodel: opus\neffort: xhigh\n---\n\n# Agent A\n\nBody A.\n'
		);
		expect(
			readFileSync(join(dir, "claude", "agents", "agent-b.md"), "utf8")
		).toBe(
			'---\nname: agent-b\ndescription: "agent B does things."\n---\n\n# Agent B\n\nBody B.\n'
		);
		expect(
			readFileSync(join(dir, "claude", "agents", "agent-c.md"), "utf8")
		).toBe(
			'---\nname: agent-c\ndescription: "agent C does things."\nmodel: sonnet\neffort: high\nmax-nesting: 2\nbackground: true\n---\n\n# Agent C\n\nBody C.\n'
		);
		expect(
			readFileSync(join(dir, ".claude-plugin", "plugin.json"), "utf8")
		).toBe(
			JSON.stringify(
				{
					name: "fixture",
					version: "1.0.0",
					extra: { keep: "me" },
					agents: [
						"./claude/agents/agent-a.md",
						"./claude/agents/agent-b.md",
						"./claude/agents/agent-c.md",
					],
					trailing: true,
				},
				null,
				"\t"
			) + "\n"
		);
	});

	it("deletes stale agent files on both harnesses", () => {
		fixture();
		mkdirSync(join(dir, "agents"), { recursive: true });
		mkdirSync(join(dir, "claude", "agents"), { recursive: true });
		writeFileSync(join(dir, "agents", "old.md"), "stale\n");
		writeFileSync(join(dir, "claude", "agents", "old.md"), "stale\n");
		sync(dir);
		expect(existsSync(join(dir, "agents", "old.md"))).toBe(false);
		expect(existsSync(join(dir, "claude", "agents", "old.md"))).toBe(
			false
		);
	});

	it("check mode reports changes before sync and none after", () => {
		fixture();
		const before = sync(dir, { check: true });
		expect(before.changed.length).toBeGreaterThan(0);
		const stat = (p: string) =>
			existsSync(p) ? readFileSync(p, "utf8") : null;
		expect(stat(join(dir, "agents", "agent-a.md"))).toBeNull();
		sync(dir);
		const after = sync(dir, { check: true });
		expect(after.changed).toEqual([]);
	});

	it("writes bare model families when the budget is null", () => {
		fixture();
		writeFileSync(
			join(dir, "agent-templates", "models.json"),
			JSON.stringify(
				{
					budget: null,
					agents: {
						"agent-a": { devin: "fam-one", claude: "opus" },
						"agent-c": {
							devin: "fam-two",
							claude: "sonnet",
							effort: "high",
						},
					},
				},
				null,
				"\t"
			) + "\n"
		);
		rmSync(join(dir, "agent-templates", "agent-b.md"));
		sync(dir);
		expect(readFileSync(join(dir, "agents", "agent-a.md"), "utf8")).toBe(
			'---\nname: agent-a\ndescription: "agent A does things."\nmodel: fam-one\n---\n\n# Agent A\n\nBody A.\n'
		);
		expect(
			readFileSync(join(dir, "claude", "agents", "agent-a.md"), "utf8")
		).toBe(
			'---\nname: agent-a\ndescription: "agent A does things."\nmodel: opus\n---\n\n# Agent A\n\nBody A.\n'
		);
		expect(readFileSync(join(dir, "agents", "agent-c.md"), "utf8")).toBe(
			'---\nname: agent-c\ndescription: "agent C does things."\nmodel: fam-two-high\nmax-nesting: 2\nbackground: true\n---\n\n# Agent C\n\nBody C.\n'
		);
		expect(
			readFileSync(join(dir, "claude", "agents", "agent-c.md"), "utf8")
		).toBe(
			'---\nname: agent-c\ndescription: "agent C does things."\nmodel: sonnet\neffort: high\nmax-nesting: 2\nbackground: true\n---\n\n# Agent C\n\nBody C.\n'
		);
	});

	it("errors on an agent without a template file and on a bad effort", () => {
		fixture();
		writeFileSync(
			join(dir, "agent-templates", "models.json"),
			JSON.stringify({
				budget: "xhigh",
				agents: { ghost: { devin: "fam", claude: "opus" } },
			})
		);
		expect(() => sync(dir)).toThrow(/ghost\.md/);
		writeFileSync(
			join(dir, "agent-templates", "models.json"),
			JSON.stringify({
				budget: "xhigh",
				agents: {
					"agent-a": {
						devin: "fam",
						claude: "opus",
						effort: "ludicrous",
					},
				},
			})
		);
		expect(() => sync(dir)).toThrow(/effort/);
		writeFileSync(
			join(dir, "agent-templates", "models.json"),
			JSON.stringify({
				budget: "turbo",
				agents: { "agent-a": { devin: "fam", claude: "opus" } },
			})
		);
		expect(() => sync(dir)).toThrow(/effort/);
	});

	it("the real repo is in sync", () => {
		const root = join(import.meta.dir, "..", "..", "..");
		expect(sync(root, { check: true }).changed).toEqual([]);
	});
});
