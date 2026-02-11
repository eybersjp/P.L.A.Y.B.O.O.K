'use strict';

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const SUPPORTED_IDES = ['cursor', 'claude', 'vscode'];

/**
 * Get the path to an adapter script.
 */
function getAdapterPath(ide, playbookDir) {
  const adapterPath = path.join(playbookDir, 'adapters', `${ide}.sh`);
  if (!fs.existsSync(adapterPath)) {
    return null;
  }
  return adapterPath;
}

/**
 * Run an adapter script with the given context.
 */
function runAdapter(ide, context, playbookDir) {
  const adapterPath = getAdapterPath(ide, playbookDir);
  if (!adapterPath) {
    throw new Error(
      `Adapter for "${ide}" not found. Supported: ${SUPPORTED_IDES.join(', ')}`
    );
  }

  try {
    const result = execSync(`bash "${adapterPath}"`, {
      encoding: 'utf8',
      env: {
        ...process.env,
        DEV_PLAYBOOK_CONTEXT: JSON.stringify(context),
        DEV_PLAYBOOK_PLAN: context.planPath || '',
        DEV_PLAYBOOK_MODE: context.mode || '',
        DEV_PLAYBOOK_TICKET: context.ticketId || '',
      },
      timeout: 30000,
    });
    return result;
  } catch (err) {
    throw new Error(`Adapter "${ide}" failed: ${err.message}`);
  }
}

/**
 * Generate a prompt context string from plan artifacts for IDE injection.
 */
function buildPromptContext(ticketDir, ticketId) {
  const parts = [];
  parts.push(`# Dev Playbook Context — Ticket: ${ticketId}\n`);

  const planPath = path.join(ticketDir, 'plan.md');
  if (fs.existsSync(planPath)) {
    parts.push('## Plan\n');
    parts.push(fs.readFileSync(planPath, 'utf8'));
    parts.push('\n');
  }

  const filesPath = path.join(ticketDir, 'files.yaml');
  if (fs.existsSync(filesPath)) {
    parts.push('## Authorized Files\n');
    parts.push('```yaml\n');
    parts.push(fs.readFileSync(filesPath, 'utf8'));
    parts.push('```\n');
  }

  const risksPath = path.join(ticketDir, 'risks.md');
  if (fs.existsSync(risksPath)) {
    parts.push('## Risks\n');
    parts.push(fs.readFileSync(risksPath, 'utf8'));
    parts.push('\n');
  }

  const acPath = path.join(ticketDir, 'ac.md');
  if (fs.existsSync(acPath)) {
    parts.push('## Acceptance Criteria\n');
    parts.push(fs.readFileSync(acPath, 'utf8'));
    parts.push('\n');
  }

  return parts.join('');
}

module.exports = {
  SUPPORTED_IDES,
  getAdapterPath,
  runAdapter,
  buildPromptContext,
};
