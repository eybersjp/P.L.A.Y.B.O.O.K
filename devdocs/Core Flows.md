<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

## Core Flows

Dev Playbook standardizes AI-assisted development into three mode-based flows, executed via terminal CLI in any repo. All flows generate `.dev-playbook/tickets/<ticket-id>/` artifacts and enforce gates per mode. Start with `dev-playbook init --mode=<mode>`.

### Agentic Flow (Strict, Risk-Averse)

For complex features/juniors. Full orchestration + hard blocks.

1. **Ingest**: `dev-playbook ingest <ticket>` → `plan.md` stub, `understand.md`.
2. **Analyze**: `dev-playbook analyze` → `risks.md` (sec/perf/deps), `explain.md`.
3. **Plan** (authoritative): `dev-playbook plan` → `files.yaml`, `diagram.mmd` → SVG, `ac.md`. **Human approve/edit**.
4. **Hook IDE**: `dev-playbook hook <ide>` → IDE with plan context (Cursor/Claude/etc.).
5. **Code/Iterate**: Implement **exactly** files.yaml in IDE AI. TDD first.
6. **Verify** (blocks on fail): `dev-playbook verify` → Diff git vs plan (drift block), tests/lint/AI review.
7. **Gate PR**: `dev-playbook gate --pr` → PR with artifacts. **CI blocks** on drift/no tests.

**Gates**: All (drift, tests>80%, risks clear, rationale). Max 3 files/phase.

### Vibe Flow (Medium, Senior-Led)

For quick features. Warnings, not blocks.

1. **Ingest**: `dev-playbook ingest <ticket>` → `plan.md`.
2. **Analyze**: `dev-playbook analyze` → `risks.md`.
3. **Plan**: `dev-playbook plan` → `files.yaml`, diagram. **Suggested, editable**.
4. **Hook IDE**: `dev-playbook hook <ide>`.
5. **Code/Iterate**: Use plan as guide (flexible files).
6. **Verify** (warns): `dev-playbook verify` → Diff (warn), tests/lint.
7. **Gate PR**: `dev-playbook gate --pr` → PR checklist.

**Gates**: Tests + rationale only. Max 5 files.

### Collaborative Flow (Loose, Experimental)

For spikes/prototypes. Guidance only.

1. **Ingest**: `dev-playbook ingest <ticket>` → `plan.md`.
2. **Plan**: `dev-playbook plan` → Loose `files.yaml`, diagram.
3. **Hook IDE**: `dev-playbook hook <ide>`.
4. **Code/Iterate**: Freeform AI coding.
5. **Verify**: `dev-playbook verify` → Optional checklist.
6. **Gate PR**: `dev-playbook gate --pr` → Artifacts attached.

**Gates**: None. Just docs.

## Universal Commands \& Artifacts

| Command | Purpose | Output |
| :-- | :-- | :-- |
| `init --mode=<mode>` | Scaffold `.dev-playbook/` | Templates, hooks, CI |
| `ingest <ticket>` | Parse ticket | `understand.md` |
| `analyze` | AI context scan | `risks.md`, `explain.md` |
| `plan` | Generate/enforce plan | `files.yaml`, `diagram.svg`, `ac.md` |
| `hook <ide>` | IDE context pipe | Plan → Cursor/Claude/etc. |
| `verify` | Drift/tests/AI review | Report (block/warn per mode) |
| `gate --pr` | PR prep | Checklist + artifacts |

**Artifacts (Per Ticket)**:

```
tickets/TICKET-123/
├── plan.md (editable spec)
├── files.yaml (authoritative list)
├── risks.md
├── diagram.svg
├── ac.md
└── verify-report.md
```

**Enforcement**: Git hooks (pre-commit verify), CI yaml stub. No SaaS—uses your IDE AI.

This is the executable core. Pick a flow + sample ticket to walkthrough.

