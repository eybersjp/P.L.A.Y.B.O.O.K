'use strict';

const path = require('path');
const { generateDiagramSource } = require('../src/utils/mermaid');

describe('mermaid utilities', () => {
  test('generates basic diagram for empty plan', () => {
    const source = generateDiagramSource({ files: [] });
    expect(source).toContain('graph TD');
    expect(source).toContain('START');
    expect(source).toContain('GATE');
  });

  test('generates diagram with file nodes', () => {
    const source = generateDiagramSource({
      files: [
        { path: 'src/app.js', action: 'create' },
        { path: 'src/utils.js', action: 'modify' },
      ],
    });
    expect(source).toContain('graph TD');
    expect(source).toContain('create: app.js');
    expect(source).toContain('modify: utils.js');
    expect(source).toContain('VERIFY');
    expect(source).toContain('GATE');
  });

  test('handles string-only file entries', () => {
    const source = generateDiagramSource({
      files: ['src/foo.js', 'src/bar.js'],
    });
    expect(source).toContain('modify: foo.js');
    expect(source).toContain('modify: bar.js');
  });
});
