'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const FIXTURES_DIR = path.join(__dirname, 'fixtures');
const CLI_PATH = path.join(__dirname, '..', 'bin', 'dev-playbook.js');

function runCLI(args, cwd) {
  return execSync(`node "${CLI_PATH}" ${args}`, {
    cwd: cwd || FIXTURES_DIR,
    encoding: 'utf8',
    env: { ...process.env, NODE_ENV: 'test' },
    timeout: 15000,
  });
}

function setupFixture() {
  if (fs.existsSync(FIXTURES_DIR)) {
    fs.rmSync(FIXTURES_DIR, { recursive: true });
  }
  fs.mkdirSync(FIXTURES_DIR, { recursive: true });
  // Init a git repo so commands that check git work
  execSync('git init', { cwd: FIXTURES_DIR });
  execSync('git config user.email "test@test.com"', { cwd: FIXTURES_DIR });
  execSync('git config user.name "Test"', { cwd: FIXTURES_DIR });
}

function cleanFixture() {
  if (fs.existsSync(FIXTURES_DIR)) {
    fs.rmSync(FIXTURES_DIR, { recursive: true });
  }
}

describe('CLI', () => {
  test('--version outputs version number', () => {
    const output = runCLI('--version', __dirname);
    expect(output.trim()).toMatch(/^\d+\.\d+\.\d+$/);
  });

  test('--help outputs usage info', () => {
    const output = runCLI('--help', __dirname);
    expect(output).toContain('dev-playbook');
    expect(output).toContain('init');
    expect(output).toContain('ingest');
    expect(output).toContain('verify');
  });
});

describe('init command', () => {
  beforeEach(() => setupFixture());
  afterEach(() => cleanFixture());

  test('scaffolds .dev-playbook directory with default options', () => {
    const output = runCLI('init', FIXTURES_DIR);
    expect(output).toContain('Initializing Dev Playbook');

    const playbookDir = path.join(FIXTURES_DIR, '.dev-playbook');
    expect(fs.existsSync(playbookDir)).toBe(true);
    expect(fs.existsSync(path.join(playbookDir, 'config.yaml'))).toBe(true);
    expect(fs.existsSync(path.join(playbookDir, 'modes', 'agentic.yaml'))).toBe(true);
    expect(fs.existsSync(path.join(playbookDir, 'modes', 'vibe.yaml'))).toBe(true);
    expect(fs.existsSync(path.join(playbookDir, 'modes', 'collaborative.yaml'))).toBe(true);
    expect(fs.existsSync(path.join(playbookDir, 'adapters', 'cursor.sh'))).toBe(true);
    expect(fs.existsSync(path.join(playbookDir, 'adapters', 'claude.sh'))).toBe(true);
    expect(fs.existsSync(path.join(playbookDir, 'adapters', 'vscode.sh'))).toBe(true);
    expect(fs.existsSync(path.join(playbookDir, 'hooks', 'pre-commit'))).toBe(true);
    expect(fs.existsSync(path.join(playbookDir, 'ci', 'dev-gate.yml'))).toBe(true);
    expect(fs.existsSync(path.join(playbookDir, 'tickets'))).toBe(true);
  });

  test('sets mode from --mode flag', () => {
    runCLI('init --mode=agentic', FIXTURES_DIR);
    const configPath = path.join(FIXTURES_DIR, '.dev-playbook', 'config.yaml');
    const content = fs.readFileSync(configPath, 'utf8');
    expect(content).toContain('mode: agentic');
  });

  test('sets language from --lang flag', () => {
    runCLI('init --lang=python', FIXTURES_DIR);
    const configPath = path.join(FIXTURES_DIR, '.dev-playbook', 'config.yaml');
    const content = fs.readFileSync(configPath, 'utf8');
    expect(content).toContain('lang: python');
  });

  test('rejects invalid mode', () => {
    expect(() => runCLI('init --mode=invalid', FIXTURES_DIR)).toThrow();
  });

  test('refuses to overwrite without --force', () => {
    runCLI('init', FIXTURES_DIR);
    expect(() => runCLI('init', FIXTURES_DIR)).toThrow();
  });

  test('overwrites with --force', () => {
    runCLI('init', FIXTURES_DIR);
    const output = runCLI('init --force', FIXTURES_DIR);
    expect(output).toContain('Initializing Dev Playbook');
  });

  test('installs git pre-commit hook', () => {
    runCLI('init', FIXTURES_DIR);
    const hookPath = path.join(FIXTURES_DIR, '.git', 'hooks', 'pre-commit');
    expect(fs.existsSync(hookPath)).toBe(true);
  });

  test('installs GitHub Actions workflow', () => {
    runCLI('init', FIXTURES_DIR);
    const workflowPath = path.join(FIXTURES_DIR, '.github', 'workflows', 'dev-gate.yml');
    expect(fs.existsSync(workflowPath)).toBe(true);
  });
});

describe('ingest command', () => {
  beforeEach(() => {
    setupFixture();
    runCLI('init', FIXTURES_DIR);
  });
  afterEach(() => cleanFixture());

  test('creates ticket directory with artifacts', () => {
    const output = runCLI('ingest TICKET-001 --text "Add user login feature"', FIXTURES_DIR);
    expect(output).toContain('Ingesting ticket: TICKET-001');

    const ticketDir = path.join(FIXTURES_DIR, '.dev-playbook', 'tickets', 'TICKET-001');
    expect(fs.existsSync(ticketDir)).toBe(true);
    expect(fs.existsSync(path.join(ticketDir, 'understand.md'))).toBe(true);
    expect(fs.existsSync(path.join(ticketDir, 'plan.md'))).toBe(true);
    expect(fs.existsSync(path.join(ticketDir, 'files.yaml'))).toBe(true);
  });

  test('extracts metadata from ticket content', () => {
    const ticketFile = path.join(FIXTURES_DIR, 'ticket.md');
    fs.writeFileSync(ticketFile, '# Fix login bug\n\nUsers cannot log in when using SSO.', 'utf8');
    runCLI(`ingest BUG-42 --file "${ticketFile}"`, FIXTURES_DIR);

    const understandPath = path.join(
      FIXTURES_DIR,
      '.dev-playbook',
      'tickets',
      'BUG-42',
      'understand.md'
    );
    const content = fs.readFileSync(understandPath, 'utf8');
    expect(content).toContain('Fix login bug');
    expect(content).toContain('bugfix');
  });
});

describe('analyze command', () => {
  beforeEach(() => {
    setupFixture();
    runCLI('init', FIXTURES_DIR);
    runCLI('ingest TEST-001 --text "Test ticket"', FIXTURES_DIR);
  });
  afterEach(() => cleanFixture());

  test('generates risks.md and explain.md', () => {
    const output = runCLI('analyze --ticket TEST-001', FIXTURES_DIR);
    expect(output).toContain('Analyzing codebase');

    const ticketDir = path.join(FIXTURES_DIR, '.dev-playbook', 'tickets', 'TEST-001');
    expect(fs.existsSync(path.join(ticketDir, 'risks.md'))).toBe(true);
    expect(fs.existsSync(path.join(ticketDir, 'explain.md'))).toBe(true);
  });
});

describe('plan command', () => {
  beforeEach(() => {
    setupFixture();
    runCLI('init', FIXTURES_DIR);
    runCLI('ingest PLAN-001 --text "Add API endpoint"', FIXTURES_DIR);
  });
  afterEach(() => cleanFixture());

  test('generates plan artifacts', () => {
    const output = runCLI('plan --ticket PLAN-001', FIXTURES_DIR);
    expect(output).toContain('Generating implementation plan');

    const ticketDir = path.join(FIXTURES_DIR, '.dev-playbook', 'tickets', 'PLAN-001');
    expect(fs.existsSync(path.join(ticketDir, 'files.yaml'))).toBe(true);
    expect(fs.existsSync(path.join(ticketDir, 'ac.md'))).toBe(true);
    expect(fs.existsSync(path.join(ticketDir, 'diagram.mmd'))).toBe(true);
  });

  test('--approve creates approval marker in agentic mode', () => {
    // Re-init with agentic mode
    runCLI('init --mode=agentic --force', FIXTURES_DIR);
    runCLI('ingest PLAN-002 --text "Secure feature"', FIXTURES_DIR);
    runCLI('plan --ticket PLAN-002 --approve', FIXTURES_DIR);

    const approvedPath = path.join(
      FIXTURES_DIR,
      '.dev-playbook',
      'tickets',
      'PLAN-002',
      '.approved'
    );
    expect(fs.existsSync(approvedPath)).toBe(true);
  });
});

describe('verify command', () => {
  beforeEach(() => {
    setupFixture();
    runCLI('init', FIXTURES_DIR);
    runCLI('ingest VERIFY-001 --text "Verify test"', FIXTURES_DIR);
  });
  afterEach(() => cleanFixture());

  test('generates verify report', () => {
    const output = runCLI('verify --ticket VERIFY-001 --skip-tests --skip-lint', FIXTURES_DIR);
    expect(output).toContain('Running verification');

    const reportPath = path.join(
      FIXTURES_DIR,
      '.dev-playbook',
      'tickets',
      'VERIFY-001',
      'verify-report.md'
    );
    expect(fs.existsSync(reportPath)).toBe(true);
    const content = fs.readFileSync(reportPath, 'utf8');
    expect(content).toContain('Verify Report');
  });
});

describe('gate command', () => {
  beforeEach(() => {
    setupFixture();
    runCLI('init', FIXTURES_DIR);
    runCLI('ingest GATE-001 --text "Gate test"', FIXTURES_DIR);
    runCLI('verify --ticket GATE-001 --skip-tests --skip-lint', FIXTURES_DIR);
  });
  afterEach(() => cleanFixture());

  test('generates PR body', () => {
    const output = runCLI('gate --ticket GATE-001', FIXTURES_DIR);
    expect(output).toContain('Preparing PR gate');

    const prBodyPath = path.join(
      FIXTURES_DIR,
      '.dev-playbook',
      'tickets',
      'GATE-001',
      'pr-body.md'
    );
    expect(fs.existsSync(prBodyPath)).toBe(true);
    const content = fs.readFileSync(prBodyPath, 'utf8');
    expect(content).toContain('GATE-001');
    expect(content).toContain('Checklist');
  });
});
