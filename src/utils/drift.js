'use strict';

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

/**
 * Get list of changed files from git (staged + unstaged).
 */
function getChangedFiles(cwd) {
  try {
    const staged = execSync('git diff --name-only --cached', { cwd, encoding: 'utf8' }).trim();
    const unstaged = execSync('git diff --name-only', { cwd, encoding: 'utf8' }).trim();
    const untracked = execSync('git ls-files --others --exclude-standard', {
      cwd,
      encoding: 'utf8',
    }).trim();

    const files = new Set();
    [staged, unstaged, untracked].forEach((output) => {
      output.split('\n').forEach((f) => {
        if (f.trim()) files.add(f.trim());
      });
    });
    return Array.from(files);
  } catch {
    return [];
  }
}

/**
 * Load planned files from files.yaml.
 */
function getPlannedFiles(ticketDir) {
  const filesYaml = path.join(ticketDir, 'files.yaml');
  if (!fs.existsSync(filesYaml)) {
    return null;
  }
  const content = fs.readFileSync(filesYaml, 'utf8');
  const data = yaml.load(content);
  return data && data.files ? data.files.map((f) => (typeof f === 'string' ? f : f.path)) : [];
}

/**
 * Detect drift: files changed that are NOT in the plan.
 */
function detectDrift(changedFiles, plannedFiles) {
  const plannedSet = new Set(plannedFiles);
  const drift = changedFiles.filter(
    (f) => !plannedSet.has(f) && !f.startsWith('.dev-playbook/')
  );
  return drift;
}

/**
 * Run full drift check for a ticket.
 * Returns { driftFiles, changedFiles, plannedFiles, hasDrift }
 */
function checkDrift(ticketDir, repoRoot) {
  const changedFiles = getChangedFiles(repoRoot);
  const plannedFiles = getPlannedFiles(ticketDir);

  if (!plannedFiles) {
    return {
      driftFiles: [],
      changedFiles,
      plannedFiles: [],
      hasDrift: false,
      noPlan: true,
    };
  }

  const driftFiles = detectDrift(changedFiles, plannedFiles);

  return {
    driftFiles,
    changedFiles,
    plannedFiles,
    hasDrift: driftFiles.length > 0,
    noPlan: false,
  };
}

module.exports = {
  getChangedFiles,
  getPlannedFiles,
  detectDrift,
  checkDrift,
};
