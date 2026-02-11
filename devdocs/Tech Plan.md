<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

## Tech Plan

Repo-native CLI framework (`dev-playbook`) built for Node.js (primary) + Python support. Ships as `npx create-dev-playbook` / `pip install dev-playbook`. Zero runtime deps beyond user env; IDE-agnostic via sh hooks. MVP: 2-4 weeks dev time.

### Architecture Overview

```
┌─────────────────┐    CLI Entry    ┌──────────────────┐
│   User Repo     │ ──npx/pip───►   │   dev-playbook/  │
│   (any IDE)     │                 │   (scaffolded)   │
└─────────────────┘                 │                  │
                                    │  • cli.js/py     │
                                    │  • modes/*.yaml  │
                                    │  • templates/    │
                                    │  • verify.js     │
                                    │  • hooks/ ci/    │
                                    └──────┬───────────┘
                                           │ Hooks
                                    ┌──────▼───────────┘
                                    │ IDE AI (Cursor/  │
                                    │ Claude/local)    │
                                    └──────────────────┘
```

- **Layers**: CLI orchestrates → YAML configs → sh adapters → git/diff → user AI.
- **Persistence**: `.dev-playbook/tickets/` (git-tracked MD/YAML/SVG).
- **Extensibility**: YAML modes + adapter plugins.


### Tech Stack

| Component | Tech | Rationale |
| :-- | :-- | :-- |
| **CLI** | Node: Commander.js<br>Python: Click | Lightweight, cross-platform. Dual for lang support. |
| **Config** | YAML (js-yaml / PyYAML) | Human-editable modes/plans. Schema validation (ajv / pydantic). |
| **AI Hooks** | Bash scripts | Zero-deps: `echo "$PROMPT" | cursor --prompt` etc. |
| **Diagrams** | Mermaid CLI (Node) | SVG export from `.mmd`. |
| **Verify** | `git diff` + simple JS diff lib (diff)<br>lint (ESLint/Pylint via exec)<br>AI review pipe | Fast, no deps. |
| **Enforcement** | Husky (Node) / pre-commit (Python)<br>GitHub Actions YAML | Hooks: pre-commit/ push. CI: matrix lang/mode. |
| **Dist** | npm (`npx create-`) / PyPI | OSS instant scaffold. |
| **Standards** | ESLint/Prettier (Node)<br>ruff/black (Python) stubs | Anti-fluff. |

**No External Services**: All local/git/user-AI.

### MVP Implementation Steps

1. **Week 1: Core CLI (Node)**
    - `cli.js`: Commands (init, ingest, analyze, plan, verify, gate, hook).
    - `init`: Scaffold folder/tree.
    - `ingest`: Parse MD/URL → stub plan.md (simple regex/remark).
    - Test: `npm test` suite.
2. **Week 1-2: Analyze/Plan/Verify**
    - `analyze`: Prompt template → adapter → parse MD risks/explain.
    - `plan`: YAML gen + Mermaid render.
    - `verify`: `git diff --name-only` vs files.yaml → exit 1 on drift (mode-based).
3. **Week 2: Modes \& Hooks**
    - YAML: Load mode → adjust prompts/thresholds.
    - Hooks: 3 adapters (cursor.sh, claude.sh, vscode.sh).
    - Git hooks/CI YAML gen.
4. **Week 2-3: Python Parity**
    - Mirror CLI in `cli.py`.
    - Shared templates (YAML portable).
5. **Week 3-4: Polish/Polish**
    - Schema validation.
    - Golden examples.
    - Docs: README + playbook.md.
    - OSS publish: GitHub + npm/PyPI.

**Total LoC Estimate**: ~1.5k (concise, tested).

### Key Algorithms

- **Drift Detection**:

```
plannedFiles = yaml.load('files.yaml').files
changedFiles = exec('git diff --name-only --cached')
drift = set(changedFiles) - set(plannedFiles)
if mode !== 'collaborative' && drift: exit(1, `Drift: ${drift.join()}`)
```

- **Risk Scan** (pre-plan):
    - Static: `npm audit`, bundle size diff.
    - AI: "List top 3 risks for [plan] in [repo context]."


### Deployment \& Usage

```
# Global install (opt)
npm i -g create-dev-playbook
pip install dev-playbook

# Scaffold
npx create-dev-playbook my-repo --lang=node --mode=vibe
cd my-repo
dev-playbook init  # If manual
```

**Env Vars**:

```
DEV_MODE=agentic
DEV_AI_TOOL=cursor  # Or claude, local
DEV_LINT=eslint
```


### Risks \& Mitigations

| Risk | Mitigation |
| :-- | :-- |
| Adapter breakage | Sh scripts + docs for custom. Test top 3. |
| Perf (large repos) | Lazy context: Scan only planned files. |
| YAML edit friction | VSCode YAML langserver stub + examples. |
| CI platform lock | Actions stub → generic bash matrix. |

### Validation Plan

- **Unit**: Jest/Pytest (CLI cmds, diff logic).
- **E2E**: Golden ticket repo (Node/Python).
- **Modes**: Assert gates block/warn correctly.
- **Pilot**: Your sample project.

Ready for code? Say "implement CLI prototype" or refine (e.g., Python details).

## References

- CLI patterns: Commander.js docs, Click examples.
- Traycer tech inspo (CLI agents).

