'use strict';

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

/**
 * Check if mmdc (Mermaid CLI) is available.
 */
function isMermaidAvailable() {
  try {
    execSync('which mmdc', { encoding: 'utf8' });
    return true;
  } catch {
    return false;
  }
}

/**
 * Generate a Mermaid diagram definition from files.yaml data.
 */
function generateDiagramSource(planData) {
  const lines = ['graph TD'];

  if (planData.files && planData.files.length > 0) {
    lines.push('  START([Start]) --> PLAN[Plan Approved]');

    planData.files.forEach((file, i) => {
      const filePath = typeof file === 'string' ? file : file.path;
      const action = typeof file === 'string' ? 'modify' : file.action || 'modify';
      const label = path.basename(filePath);
      const nodeId = `F${i}`;
      lines.push(`  PLAN --> ${nodeId}["${action}: ${label}"]`);
    });

    const lastId = `F${planData.files.length - 1}`;
    lines.push(`  ${lastId} --> VERIFY[Verify]`);
    lines.push('  VERIFY --> GATE[Gate PR]');
  } else {
    lines.push('  START([Start]) --> PLAN[Plan]');
    lines.push('  PLAN --> CODE[Code]');
    lines.push('  CODE --> VERIFY[Verify]');
    lines.push('  VERIFY --> GATE[Gate PR]');
  }

  return lines.join('\n');
}

/**
 * Write .mmd file and optionally render to SVG if mmdc is available.
 */
function writeDiagram(ticketDir, planData) {
  const mmdContent = generateDiagramSource(planData);
  const mmdPath = path.join(ticketDir, 'diagram.mmd');
  fs.writeFileSync(mmdPath, mmdContent, 'utf8');

  if (isMermaidAvailable()) {
    try {
      const svgPath = path.join(ticketDir, 'diagram.svg');
      execSync(`mmdc -i "${mmdPath}" -o "${svgPath}"`, {
        encoding: 'utf8',
        timeout: 30000,
      });
      return { mmdPath, svgPath };
    } catch {
      return { mmdPath, svgPath: null };
    }
  }

  return { mmdPath, svgPath: null };
}

module.exports = {
  isMermaidAvailable,
  generateDiagramSource,
  writeDiagram,
};
