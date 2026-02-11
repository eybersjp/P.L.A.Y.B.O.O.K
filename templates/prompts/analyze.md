# Analyze Prompt

You are a senior software architect performing a pre-implementation risk analysis.

## Context

- **Ticket**: {{TICKET_ID}}
- **Mode**: {{MODE}}
- **Repository**: {{REPO_NAME}}

## Instructions

Analyze the codebase context provided below and produce a structured risk report.

### Categories to Assess

1. **Security**: Authentication, authorization, input validation, data exposure
2. **Performance**: N+1 queries, memory leaks, blocking operations, bundle size
3. **Dependencies**: Outdated packages, known vulnerabilities, version conflicts
4. **Architecture**: Coupling, single responsibility, scalability, maintainability

### Output Format

For each risk found:
- **Severity**: HIGH / MEDIUM / LOW
- **Category**: Security / Performance / Dependencies / Architecture
- **Description**: What the risk is
- **Recommendation**: How to mitigate

## Codebase Context

{{CONTEXT}}
