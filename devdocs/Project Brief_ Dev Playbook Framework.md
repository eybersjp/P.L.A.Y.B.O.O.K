<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

## Project Brief: Dev Playbook Framework

**Project Name**: Dev Playbook (working title: `dev-playbook`)

**Owner**: Ai1, Software Company (Johannesburg, Gauteng, ZA)

**Date**: February 11, 2026

**Status**: Planning / MVP Design Phase

## Executive Summary

Dev Playbook is a repo-native CLI framework that embeds Traycer-like AI orchestration (Ingest → Understand → Analyze → Explain → Plan → Iterate → Verify) directly into any codebase. It delivers one-command scaffolding for accurate, professional AI-assisted development across modes (Agentic/Vibe/Collaborative), enforcing authoritative plans, diagrams, risk reports, and CI gates. IDE-agnostic via terminal, no SaaS dependencies—outputs reproducible artifacts that prevent plan drift and fluff, enabling teams to ship reliably.

**Core Promise**: "One command scaffolds a complete delivery system that prevents plan drift, enforces quality gates, and produces reproducible plans/diagrams/risk reports so teams ship reliably."

**Differentiation**: Unlike Traycer's hosted agents, this runs 100% repo-embedded with local/IDE AI adapters, supporting OSS/public use from day one.

## Objectives

- **Primary**: Standardize AI coding workflows to eliminate fluff (unscoped changes, missing tests, dependency sprawl) while accelerating delivery 2-5x via controlled modes.
- **Secondary**:
    - Reduce risk: Drift detection, auto-risk reports, phased gates.
    - Ensure consistency: Reusable across Node.js/Python full-stack projects.
    - Maximize DX: Terminal-only entrypoint works in any AI IDE (Cursor, Claude Code, VS Code, etc.).
- **Success Metrics** (TBD refine): PR quality score >90%, bug rate -50%, lead time -30%, dev satisfaction +20%.


## Scope

**In Scope (MVP v1)**:

- CLI: `npx dev-playbook init/ingest/analyze/plan/verify/gate`.
- Modes: Agentic (strict), Vibe (medium), Collaborative (loose).
- Artifacts: Plan packs (YAML files list, Mermaid diagrams, risks.md, AC.md).
- Enforcement: Git hooks, GitHub Actions CI stub (extensible).
- Languages: Node.js default + Python support.
- Adapters: Hooks for Cursor/Claude/CodeRabbit (env-configurable).
- Workflow: Per-ticket standardization (tasks/*.md → PR).

**Out of Scope (Post-MVP)**:

- Full Jira/Linear/GitHub Issues integration.
- Advanced model hosting (Ollama/LM Studio stubs only).
- Multi-repo orchestration.
- Custom compliance (POPIA/etc.—add via config).


## Key Features

| Feature | Description | Modes Supported |
| :-- | :-- | :-- |
| **Init Scaffold** | `dev-playbook init --lang=node --mode=vibe` → `.dev-playbook/` folder with templates/CI/hooks. | All |
| **Ingest/Analyze/Plan** | Ticket → structured plan.yaml + diagram.svg + risks.md (AI-powered via adapters). | All |
| **Verify/Gate** | Diff git vs plan (block drift), tests/lint, AI review summary for PR. | Agentic/Vibe |
| **Iteration Hooks** | `dev-playbook hook cursor` → IDE with plan context. | All |
| **Risk Reports** | Auto-flag sec/perf/deps risks pre-coding. | Agentic |
| **Phased Execution** | Plan approval → code → verify → PR gates. | Agentic |

**Repo Structure** (as designed):

```
.dev-playbook/
├── cli.js (Node) / cli.py (Python)
├── modes/*.yaml
├── templates/plan-pack/, prompts/
├── verify.js, ci/dev-gate.yml, hooks/
└── adapters/*.sh
```


## Technical Stack

- **Core**: Node.js CLI (Commander/Ocelot) + Python parity (Click/Typer).
- **AI**: Adapter scripts (no deps—user's IDE models: Claude/Cursor/etc.).
- **Diagrams**: Mermaid.js (SVG export).
- **Enforcement**: Husky-like hooks, GitHub Actions (CI YAML).
- **Standards**: ESLint/Prettier stubs, Jest/Pytest templates.
- **Distribute**: `npx create-dev-playbook` / `pip install dev-playbook`.

**Constraints Honored**:

- IDE-agnostic (terminal-only).
- No SaaS (local AI only).
- Maintainable/reusable (OSS-ready).
- Fast: <10s per phase.


## Team \& Timeline (TBD)

- **Team Size/Experience**: Not specified (assumed mid-sized, mixed AI fluency).
- **Rollout**: MVP prototype in 2-4 weeks; pilot 1 month; full rollout 3 months.
- **Resources Needed**: 1-2 full-stack devs (Node/Python), 1 AI prompt engineer.
- **Risks**: Dev pushback (mitigate via modes); adapter compatibility (start with top 3 IDEs).


## Deliverables

- **v1 MVP**: Forkable GitHub repo with CLI, docs, golden PR examples.
- **Documentation**: README quickstart + playbook.md reference.
- **Assets**: Prompt templates, checklists, CI stubs.
- **Launch Plan**: OSS release + commercial licensing guide.


## Next Actions

1. Prototype repo skeleton (CLI + templates)—confirm if you want code blocks now.
2. Fill gaps: Work mgmt integration? Prohibitions? Team details?
3. Sample walkthrough: Provide a ticket/repo for demo.
4. Kickoff: `git init dev-playbook && npx dev-playbook init` (self-bootstrapping).

Ready to build? Specify "prototype repo" or a gap to close.

## References

- Prior conversation synthesis.
- Traycer workflow patterns.

