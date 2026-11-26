#!/usr/bin/env bun
import {
	existsSync,
	mkdirSync,
	readdirSync,
	readFileSync,
	unlinkSync,
	writeFileSync,
} from "node:fs";
import { dirname, join } from "node:path";

const EFFORTS = new Set(["low", "medium", "high", "xhigh", "max"]);

type AgentEntry = {
	devin: string | null;
	claude: string | null;
	effort?: string | null;
};
type Models = {
	budget: string | null;
	agents: Record<string, AgentEntry>;
};
type AgentTemplate = {
	description: string;
	maxNesting?: number;
	background?: boolean;
	body: string;
};

function fail(message: string): never {
	throw new Error(message);
}

function parseScalar(raw: string): string | number | boolean | null {
	const value = raw.trim();
	if (value === "null") return null;
	if (value === "true") return true;
	if (value === "false") return false;
	if (value.startsWith('"')) return JSON.parse(value) as string;
	if (/^-?\d+$/.test(value)) return Number(value);
	return value;
}

function parseAgentTemplate(path: string): AgentTemplate {
	const text = readFileSync(path, "utf8");
	if (!text.startsWith("---\n")) fail(`${path}: missing frontmatter`);
	const end = text.indexOf("\n---", 4);
	if (end === -1) fail(`${path}: unterminated frontmatter`);
	const frontmatter = text.slice(4, end);
	const after = text.slice(end + 4);
	if (!after.startsWith("\n")) fail(`${path}: missing closing --- line`);
	const body = after.slice(1);
	const fields: Record<string, string | number | boolean | null> = {};
	for (const line of frontmatter.split("\n")) {
		if (line.trim() === "") continue;
		const match = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line);
		if (!match) fail(`${path}: cannot parse frontmatter line ${line}`);
		fields[match[1]!] = parseScalar(match[2]!);
	}
	const description = fields.description;
	if (typeof description !== "string" || description === "")
		fail(`${path}: frontmatter needs a description`);
	return {
		description,
		maxNesting:
			typeof fields["max-nesting"] === "number"
				? (fields["max-nesting"] as number)
				: undefined,
		background:
			typeof fields.background === "boolean"
				? (fields.background as boolean)
				: undefined,
		body,
	};
}

function frontmatter(
	agent: string,
	source: AgentTemplate,
	model: string | null,
	effort: string | null
): string {
	const lines = [
		"---",
		`name: ${agent}`,
		`description: ${JSON.stringify(source.description)}`,
	];
	if (model !== null) lines.push(`model: ${model}`);
	if (effort !== null) lines.push(`effort: ${effort}`);
	if (source.maxNesting !== undefined)
		lines.push(`max-nesting: ${source.maxNesting}`);
	if (source.background !== undefined)
		lines.push(`background: ${source.background}`);
	lines.push("---");
	return lines.join("\n") + "\n" + source.body;
}

export function sync(
	root: string,
	options: { check?: boolean } = {}
): { changed: string[] } {
	const check = options.check === true;
	const modelsPath = join(root, "agent-templates", "models.json");
	const models = JSON.parse(readFileSync(modelsPath, "utf8")) as Models;
	if (models.budget !== null && !EFFORTS.has(models.budget))
		fail(`${modelsPath}: unknown effort ${JSON.stringify(models.budget)}`);
	const templates = new Map<string, AgentTemplate>();
	const templatesDir = join(root, "agent-templates");
	for (const file of readdirSync(templatesDir)) {
		if (!file.endsWith(".md")) continue;
		templates.set(
			file.slice(0, -".md".length),
			parseAgentTemplate(join(templatesDir, file))
		);
	}
	for (const agent of Object.keys(models.agents)) {
		if (!templates.has(agent))
			fail(`agent-templates/${agent}.md: agent in models.json has no template file`);
		const entry = models.agents[agent]!;
		for (const side of ["devin", "claude"] as const) {
			const value = entry[side];
			if (value !== null && (typeof value !== "string" || value === ""))
				fail(
					`${modelsPath}: ${agent}.${side} must be a non-empty string or null`
				);
		}
		if (
			entry.effort !== undefined &&
			entry.effort !== null &&
			!EFFORTS.has(entry.effort)
		)
			fail(
				`${modelsPath}: ${agent}.effort ${JSON.stringify(entry.effort)} is not a known effort`
			);
	}
	for (const agent of templates.keys()) {
		if (!(agent in models.agents))
			fail(`agent-templates/${agent}.md: no entry in models.json`);
	}

	const writes = new Map<string, string>();
	for (const [agent, entry] of Object.entries(models.agents)) {
		const source = templates.get(agent)!;
		const effort = "effort" in entry ? entry.effort! : models.budget;
		const devinModel =
			entry.devin === null
				? null
				: effort === null
					? entry.devin
					: `${entry.devin}-${effort}`;
		writes.set(
			join(root, "agents", `${agent}.md`),
			frontmatter(agent, source, devinModel, null)
		);
		writes.set(
			join(root, "claude", "agents", `${agent}.md`),
			frontmatter(
				agent,
				source,
				entry.claude,
				entry.claude === null ? null : effort
			)
		);
	}
	const manifestPath = join(root, ".claude-plugin", "plugin.json");
	const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as Record<
		string,
		unknown
	>;
	manifest.agents = Object.keys(models.agents).map(
		(agent) => `./claude/agents/${agent}.md`
	);
	writes.set(manifestPath, JSON.stringify(manifest, null, "\t") + "\n");

	const changed: string[] = [];
	for (const dir of [
		join(root, "agents"),
		join(root, "claude", "agents"),
	]) {
		if (!existsSync(dir)) continue;
		for (const file of readdirSync(dir)) {
			if (!file.endsWith(".md")) continue;
			const path = join(dir, file);
			if (!writes.has(path)) changed.push(path);
		}
	}
	for (const [path, content] of writes) {
		const current = existsSync(path) ? readFileSync(path, "utf8") : null;
		if (current !== content) changed.push(path);
	}
	changed.sort();
	if (check) {
		for (const path of changed) console.log(path);
		if (changed.length === 0) console.log("in sync");
		return { changed };
	}
	for (const dir of [join(root, "agents"), join(root, "claude", "agents")]) {
		if (!existsSync(dir)) continue;
		for (const file of readdirSync(dir)) {
			if (!file.endsWith(".md")) continue;
			const path = join(dir, file);
			if (!writes.has(path)) unlinkSync(path);
		}
	}
	for (const [path, content] of writes) {
		const current = existsSync(path) ? readFileSync(path, "utf8") : null;
		if (current !== content) {
			mkdirSync(dirname(path), { recursive: true });
			writeFileSync(path, content);
		}
	}
	return { changed };
}

if (import.meta.main) {
	const root = join(import.meta.dir, "..", "..", "..");
	const check = process.argv.includes("--check");
	try {
		const { changed } = sync(root, { check });
		if (check) process.exit(changed.length === 0 ? 0 : 1);
	} catch (error) {
		console.error(error instanceof Error ? error.message : error);
		process.exit(1);
	}
}
