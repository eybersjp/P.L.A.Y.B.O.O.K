# Dev Playbook

**Repo-native CLI framework for AI-assisted development.**

One command scaffolds a complete delivery system that prevents plan drift, enforces quality gates, and produces reproducible plans/diagrams/risk reports so teams ship reliably.

## Quick Start

```bash
# Scaffold in your project
npx dev-playbook init --mode=vibe --lang=node

# Work on a ticket
dev-playbook ingest TICKET-123 --text "Add user authentication"
dev-playbook analyze
dev-playbook plan

# Hook into your IDE
dev-playbook hook cursor   # or: claude, vscode

# After coding
dev-playbook verify
dev-playbook gate --pr
```

## Modes

| Mode | Enforcement | Drift | Best For |
|------|------------|-------|----------|
| **Agentic** | Strict (hard blocks) | Block | Complex features, junior devs |
| **Vibe** | Warn | Warn | Quick features, senior-led |
| **Collaborative** | None | Ignore | Spikes, prototypes |

```bash
dev-playbook init --mode=agentic   # strict
dev-playbook init --mode=vibe      # balanced (default)
dev-playbook init --mode=collaborative  # loose
```

## Commands

| Command | Purpose | Output |
|---------|---------|--------|
| `init --mode=<mode>` | Scaffold `.dev-playbook/` | Templates, hooks, CI |
| `ingest <ticket>` | Parse ticket | `understand.md`, `plan.md` stub |
| `analyze` | AI context scan | `risks.md`, `explain.md` |
| `plan` | Generate/enforce plan | `files.yaml`, `diagram.mmd`, `ac.md` |
| `hook <ide>` | IDE context pipe | Plan context to Cursor/Claude/VS Code |
| `verify` | Drift/tests/lint check | `verify-report.md` |
| `gate --pr` | PR preparation | Checklist + artifacts |

## Workflow

### Agentic Flow (Strict)

```
ingest → analyze → plan → [approve] → hook → code → verify → gate
```

All gates must pass. Drift blocks commits. Coverage threshold enforced.

### Vibe Flow (Medium)

```
ingest → analyze → plan → hook → code → verify → gate
```

Warnings on drift. Tests required but flexible file list.

### Collaborative Flow (Loose)

```
ingest → plan → hook → code → verify → gate
```

Guidance only. No enforcement.

## Scaffolded Structure

```
.dev-playbook/
├── config.yaml              # Active configuration
├── modes/
│   ├── agentic.yaml         # Strict mode rules
│   ├── vibe.yaml            # Medium mode rules
│   └── collaborative.yaml   # Loose mode rules
├── templates/plan-pack/     # Plan templates
├── prompts/                 # AI prompt templates
├── adapters/                # IDE adapter scripts
│   ├── cursor.sh
│   ├── claude.sh
│   └── vscode.sh
├── hooks/pre-commit         # Git hook
├── ci/dev-gate.yml          # GitHub Actions workflow
└── tickets/                 # Per-ticket artifacts
    └── TICKET-123/
        ├── plan.md
        ├── files.yaml
        ├── risks.md
        ├── ac.md
        ├── diagram.mmd
        └── verify-report.md
```

## Environment Variables

```bash
DEV_MODE=agentic           # Override mode
DEV_AI_TOOL=cursor         # Default AI adapter (cursor|claude|vscode)
DEV_LINT=eslint            # Lint tool
```

## Drift Detection

Dev Playbook compares `git diff --name-only` against `files.yaml` to detect drift:

- **Agentic mode**: Blocks commits if unplanned files are changed
- **Vibe mode**: Warns but allows commit
- **Collaborative mode**: No check

## IDE Adapters

Adapters are zero-dependency bash scripts that pipe plan context into IDE-specific config files:

- **Cursor**: Writes `.cursorrules`
- **Claude Code**: Writes `CLAUDE.md`
- **VS Code**: Writes `.vscode/dev-playbook-context.md`

## Development

```bash
# Install dependencies
npm install

# Run tests
npm test

# Lint
npm run lint
```

## Tech Stack

- **CLI**: Node.js + Commander.js
- **Config**: YAML (js-yaml)
- **Diagrams**: Mermaid (`.mmd` → SVG via `@mermaid-js/mermaid-cli`)
- **Enforcement**: Git hooks + GitHub Actions
- **Zero runtime deps** beyond chalk, commander, js-yaml, ora

## License

MIT
