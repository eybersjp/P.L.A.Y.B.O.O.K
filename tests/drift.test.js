'use strict';

const fs = require('fs');
const path = require('path');
const os = require('os');
const { detectDrift, getPlannedFiles, checkDrift } = require('../src/utils/drift');

describe('drift detection', () => {
  test('detectDrift finds unplanned files', () => {
    const changed = ['src/app.js', 'src/utils.js', 'src/secret.js'];
    const planned = ['src/app.js', 'src/utils.js'];
    const drift = detectDrift(changed, planned);
    expect(drift).toEqual(['src/secret.js']);
  });

  test('detectDrift ignores .dev-playbook files', () => {
    const changed = ['src/app.js', '.dev-playbook/config.yaml'];
    const planned = ['src/app.js'];
    const drift = detectDrift(changed, planned);
    expect(drift).toEqual([]);
  });

  test('detectDrift returns empty array when no drift', () => {
    const changed = ['src/app.js'];
    const planned = ['src/app.js', 'src/utils.js'];
    const drift = detectDrift(changed, planned);
    expect(drift).toEqual([]);
  });

  test('getPlannedFiles reads files.yaml', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'drift-test-'));
    fs.writeFileSync(
      path.join(tmpDir, 'files.yaml'),
      'files:\n  - path: src/a.js\n    action: create\n  - path: src/b.js\n    action: modify\n',
      'utf8'
    );
    const files = getPlannedFiles(tmpDir);
    expect(files).toEqual(['src/a.js', 'src/b.js']);
    fs.rmSync(tmpDir, { recursive: true });
  });

  test('getPlannedFiles handles string-only entries', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'drift-test-'));
    fs.writeFileSync(
      path.join(tmpDir, 'files.yaml'),
      'files:\n  - src/a.js\n  - src/b.js\n',
      'utf8'
    );
    const files = getPlannedFiles(tmpDir);
    expect(files).toEqual(['src/a.js', 'src/b.js']);
    fs.rmSync(tmpDir, { recursive: true });
  });

  test('getPlannedFiles returns null when no files.yaml', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'drift-test-'));
    const files = getPlannedFiles(tmpDir);
    expect(files).toBeNull();
    fs.rmSync(tmpDir, { recursive: true });
  });
});
