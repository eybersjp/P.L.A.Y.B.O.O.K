'use strict';

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const PLAYBOOK_DIR = '.dev-playbook';
const TICKETS_DIR = 'tickets';

/**
 * Find the .dev-playbook directory by walking up from cwd.
 */
function findPlaybookRoot(startDir = process.cwd()) {
  let dir = startDir;
  while (dir !== path.dirname(dir)) {
    if (fs.existsSync(path.join(dir, PLAYBOOK_DIR))) {
      return dir;
    }
    dir = path.dirname(dir);
  }
  return null;
}

/**
 * Get path to the .dev-playbook directory.
 */
function getPlaybookDir(startDir) {
  const root = findPlaybookRoot(startDir);
  if (!root) {
    return null;
  }
  return path.join(root, PLAYBOOK_DIR);
}

/**
 * Load mode configuration from .dev-playbook/modes/<mode>.yaml
 */
function loadModeConfig(mode, playbookDir) {
  const dir = playbookDir || getPlaybookDir();
  if (!dir) {
    throw new Error('No .dev-playbook directory found. Run "dev-playbook init" first.');
  }
  const modePath = path.join(dir, 'modes', `${mode}.yaml`);
  if (!fs.existsSync(modePath)) {
    throw new Error(`Mode "${mode}" not found at ${modePath}`);
  }
  const content = fs.readFileSync(modePath, 'utf8');
  return yaml.load(content);
}

/**
 * Load the active playbook config (.dev-playbook/config.yaml).
 */
function loadConfig(playbookDir) {
  const dir = playbookDir || getPlaybookDir();
  if (!dir) {
    throw new Error('No .dev-playbook directory found. Run "dev-playbook init" first.');
  }
  const configPath = path.join(dir, 'config.yaml');
  if (!fs.existsSync(configPath)) {
    return { mode: 'vibe', lang: 'node', ai_tool: 'claude' };
  }
  const content = fs.readFileSync(configPath, 'utf8');
  return yaml.load(content) || { mode: 'vibe', lang: 'node', ai_tool: 'claude' };
}

/**
 * Save the active playbook config.
 */
function saveConfig(config, playbookDir) {
  const dir = playbookDir || getPlaybookDir();
  if (!dir) {
    throw new Error('No .dev-playbook directory found.');
  }
  const configPath = path.join(dir, 'config.yaml');
  fs.writeFileSync(configPath, yaml.dump(config), 'utf8');
}

/**
 * Ensure ticket directory exists and return its path.
 */
function ensureTicketDir(ticketId, playbookDir) {
  const dir = playbookDir || getPlaybookDir();
  if (!dir) {
    throw new Error('No .dev-playbook directory found. Run "dev-playbook init" first.');
  }
  const ticketDir = path.join(dir, TICKETS_DIR, ticketId);
  fs.mkdirSync(ticketDir, { recursive: true });
  return ticketDir;
}

/**
 * Get ticket directory path (does not create).
 */
function getTicketDir(ticketId, playbookDir) {
  const dir = playbookDir || getPlaybookDir();
  if (!dir) {
    return null;
  }
  return path.join(dir, TICKETS_DIR, ticketId);
}

/**
 * List all ticket IDs.
 */
function listTickets(playbookDir) {
  const dir = playbookDir || getPlaybookDir();
  if (!dir) return [];
  const ticketsPath = path.join(dir, TICKETS_DIR);
  if (!fs.existsSync(ticketsPath)) return [];
  return fs
    .readdirSync(ticketsPath, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name);
}

module.exports = {
  PLAYBOOK_DIR,
  TICKETS_DIR,
  findPlaybookRoot,
  getPlaybookDir,
  loadModeConfig,
  loadConfig,
  saveConfig,
  ensureTicketDir,
  getTicketDir,
  listTickets,
};
