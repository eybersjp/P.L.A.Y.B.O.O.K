'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const {
  PLAYBOOK_DIR,
  findPlaybookRoot,
  getPlaybookDir,
  loadModeConfig,
  loadConfig,
  saveConfig,
  ensureTicketDir,
  getTicketDir,
  listTickets,
} = require('../src/utils/config');

describe('config utilities', () => {
  let tmpDir;

  beforeEach(() => {
    tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'playbook-test-'));
    const playbookPath = path.join(tmpDir, PLAYBOOK_DIR);
    fs.mkdirSync(path.join(playbookPath, 'modes'), { recursive: true });
    fs.mkdirSync(path.join(playbookPath, 'tickets'), { recursive: true });

    // Write a minimal mode config
    fs.writeFileSync(
      path.join(playbookPath, 'modes', 'vibe.yaml'),
      'name: vibe\nlabel: Vibe\nenforcement: warn\n',
      'utf8'
    );

    // Write a config
    fs.writeFileSync(
      path.join(playbookPath, 'config.yaml'),
      'mode: vibe\nlang: node\n',
      'utf8'
    );
  });

  afterEach(() => {
    fs.rmSync(tmpDir, { recursive: true });
  });

  test('findPlaybookRoot finds directory', () => {
    const root = findPlaybookRoot(tmpDir);
    expect(root).toBe(tmpDir);
  });

  test('getPlaybookDir returns correct path', () => {
    const dir = getPlaybookDir(tmpDir);
    expect(dir).toBe(path.join(tmpDir, PLAYBOOK_DIR));
  });

  test('loadConfig reads config.yaml', () => {
    const config = loadConfig(path.join(tmpDir, PLAYBOOK_DIR));
    expect(config.mode).toBe('vibe');
    expect(config.lang).toBe('node');
  });

  test('saveConfig writes config.yaml', () => {
    const playbookPath = path.join(tmpDir, PLAYBOOK_DIR);
    saveConfig({ mode: 'agentic', lang: 'python' }, playbookPath);
    const config = loadConfig(playbookPath);
    expect(config.mode).toBe('agentic');
    expect(config.lang).toBe('python');
  });

  test('loadModeConfig loads YAML mode', () => {
    const mode = loadModeConfig('vibe', path.join(tmpDir, PLAYBOOK_DIR));
    expect(mode.name).toBe('vibe');
    expect(mode.enforcement).toBe('warn');
  });

  test('loadModeConfig throws for missing mode', () => {
    expect(() =>
      loadModeConfig('nonexistent', path.join(tmpDir, PLAYBOOK_DIR))
    ).toThrow('Mode "nonexistent" not found');
  });

  test('ensureTicketDir creates ticket directory', () => {
    const ticketDir = ensureTicketDir('TEST-1', path.join(tmpDir, PLAYBOOK_DIR));
    expect(fs.existsSync(ticketDir)).toBe(true);
    expect(ticketDir).toContain('TEST-1');
  });

  test('getTicketDir returns path without creating', () => {
    const ticketDir = getTicketDir('NEW-1', path.join(tmpDir, PLAYBOOK_DIR));
    expect(ticketDir).toContain('NEW-1');
    expect(fs.existsSync(ticketDir)).toBe(false);
  });

  test('listTickets returns ticket IDs', () => {
    ensureTicketDir('A-1', path.join(tmpDir, PLAYBOOK_DIR));
    ensureTicketDir('B-2', path.join(tmpDir, PLAYBOOK_DIR));
    const tickets = listTickets(path.join(tmpDir, PLAYBOOK_DIR));
    expect(tickets).toContain('A-1');
    expect(tickets).toContain('B-2');
    expect(tickets.length).toBe(2);
  });
});
