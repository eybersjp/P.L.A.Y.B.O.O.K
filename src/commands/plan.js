'use strict';

const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const yaml = require('js-yaml');
const {
  getPlaybookDir,
  loadConfig,
  loadModeConfig,
  listTickets,
  getTicketDir,
  ensureTicketDir,
} = require('../utils/config');
const { writeDiagram } = require('../utils/mermaid');

/**
 * Parse files from plan.md content to auto-populate files.yaml.
 * Looks for file paths in code blocks, bullet lists, etc.
 */
function extractFilesFromPlan(planContent) {
  const files = [];
  const filePatterns = [
    // Match paths like src/foo/bar.js, lib/baz.py, etc.
    /(?:^|\s)((?:src|lib|app|tests?|spec|components?|pages?|utils?|hooks?|services?|api|routes?|models?|views?|controllers?)\/[\w\-./]+\.\w+)/gm,
    // Match paths in YAML-like format: - path: src/foo.js
    /path:\s*([\w\-./]+\.\w+)/gm,
    // Match backtick-quoted paths
    /`([\w\-./]+\.\w+)`/gm,
  ];

  const seen = new Set();
  for (const pattern of filePatterns) {
    let match;
    while ((match = pattern.exec(planContent)) !== null) {
      const filePath = match[1].trim();
      if (!seen.has(filePath)) {
        seen.add(filePath);
        files.push({
          path: filePath,
          action: 'modify',
          rationale: 'Extracted from plan',
        });
      }
    }
  }

  return files;
}

module.exports = function (program) {
  program
    .command('plan')
    .description('Generate or finalize the implementation plan (files.yaml, diagram, AC)')
    .option('--ticket <id>', 'Ticket ID')
    .option('--approve', 'Mark the plan as approved (agentic mode)')
    .action((options) => {
      const playbookDir = getPlaybookDir();
      if (!playbookDir) {
        console.error(chalk.red('No .dev-playbook directory found. Run "dev-playbook init" first.'));
        process.exit(1);
      }

      const config = loadConfig(playbookDir);
      const modeConfig = loadModeConfig(config.mode, playbookDir);

      console.log(chalk.blue('Generating implementation plan...'));
      console.log(`  Mode: ${chalk.cyan(config.mode)}`);

      // Determine ticket
      let ticketId = options.ticket;
      if (!ticketId) {
        const tickets = listTickets(playbookDir);
        if (tickets.length === 1) {
          ticketId = tickets[0];
        } else if (tickets.length > 1) {
          console.error(chalk.red('Multiple tickets found. Use --ticket <id> to specify.'));
          console.log(`  Available: ${tickets.join(', ')}`);
          process.exit(1);
        } else {
          console.error(chalk.red('No tickets found. Run "dev-playbook ingest <ticket>" first.'));
          process.exit(1);
        }
      }

      const ticketDir = getTicketDir(ticketId, playbookDir) || ensureTicketDir(ticketId, playbookDir);
      console.log(`  Ticket: ${chalk.cyan(ticketId)}`);
      console.log('');

      // Read existing plan.md
      const planPath = path.join(ticketDir, 'plan.md');
      let planContent = '';
      if (fs.existsSync(planPath)) {
        planContent = fs.readFileSync(planPath, 'utf8');
      }

      // Read or generate files.yaml
      const filesPath = path.join(ticketDir, 'files.yaml');
      let filesData = { files: [] };

      if (fs.existsSync(filesPath)) {
        const existingData = yaml.load(fs.readFileSync(filesPath, 'utf8'));
        if (existingData && existingData.files && existingData.files.length > 0) {
          filesData = existingData;
        }
      }

      // If files.yaml is empty, try to extract from plan.md
      if (filesData.files.length === 0 && planContent) {
        const extractedFiles = extractFilesFromPlan(planContent);
        if (extractedFiles.length > 0) {
          filesData.files = extractedFiles;
          console.log(
            chalk.yellow(`  Auto-extracted ${extractedFiles.length} file(s) from plan.md`)
          );
        }
      }

      // Check max files per phase
      if (
        modeConfig.max_files_per_phase &&
        filesData.files.length > modeConfig.max_files_per_phase
      ) {
        const msg = `Plan has ${filesData.files.length} files (max ${modeConfig.max_files_per_phase} per phase in ${config.mode} mode)`;
        if (modeConfig.enforcement === 'strict') {
          console.error(chalk.red(`  BLOCKED: ${msg}`));
          console.log(chalk.yellow('  Split the plan into smaller phases.'));
          process.exit(1);
        } else if (modeConfig.enforcement === 'warn') {
          console.log(chalk.yellow(`  WARNING: ${msg}`));
        }
      }

      // Write updated files.yaml
      fs.writeFileSync(filesPath, yaml.dump(filesData), 'utf8');

      // Generate acceptance criteria if template exists and ac.md doesn't
      const acPath = path.join(ticketDir, 'ac.md');
      if (!fs.existsSync(acPath)) {
        const acTemplatePath = path.join(
          playbookDir,
          'templates',
          'plan-pack',
          'ac.md'
        );
        let acContent;
        if (fs.existsSync(acTemplatePath)) {
          acContent = fs
            .readFileSync(acTemplatePath, 'utf8')
            .replace(/\{\{TICKET_ID\}\}/g, ticketId);
        } else {
          acContent = `# Acceptance Criteria: ${ticketId}\n\n- [ ] Implementation complete\n- [ ] Tests pass\n- [ ] No drift from plan\n`;
        }
        fs.writeFileSync(acPath, acContent, 'utf8');
      }

      // Generate Mermaid diagram
      const { mmdPath, svgPath } = writeDiagram(ticketDir, filesData);

      // Handle plan approval (agentic mode)
      if (options.approve) {
        const approvalPath = path.join(ticketDir, '.approved');
        fs.writeFileSync(approvalPath, new Date().toISOString(), 'utf8');
        console.log(chalk.green('  ✓ Plan approved'));
      } else if (modeConfig.require_plan_approval) {
        console.log(
          chalk.yellow(
            '  ⚠ Plan requires approval in agentic mode. Run with --approve when ready.'
          )
        );
      }

      // Output summary
      console.log(chalk.green('  ✓ Plan artifacts generated:'));
      console.log(`    ${chalk.white(filesPath)} (${filesData.files.length} files)`);
      console.log(`    ${chalk.white(acPath)}`);
      console.log(`    ${chalk.white(mmdPath)}`);
      if (svgPath) {
        console.log(`    ${chalk.white(svgPath)}`);
      } else {
        console.log(
          chalk.dim('    (Install @mermaid-js/mermaid-cli for SVG export: npm i -g @mermaid-js/mermaid-cli)')
        );
      }

      if (filesData.files.length > 0) {
        console.log('');
        console.log(chalk.white('  Planned files:'));
        filesData.files.forEach((f) => {
          const fp = typeof f === 'string' ? f : f.path;
          const action = typeof f === 'string' ? 'modify' : f.action || 'modify';
          console.log(`    ${chalk.cyan(action)}: ${fp}`);
        });
      }

      console.log('');
      console.log(chalk.white('Next steps:'));
      console.log(`  1. Review and edit ${chalk.cyan('plan.md')} and ${chalk.cyan('files.yaml')}`);
      if (modeConfig.require_plan_approval && !options.approve) {
        console.log(`  2. Approve: ${chalk.cyan('dev-playbook plan --approve')}`);
        console.log(`  3. Hook IDE: ${chalk.cyan('dev-playbook hook <ide>')}`);
      } else {
        console.log(`  2. Hook IDE: ${chalk.cyan('dev-playbook hook <ide>')}`);
      }
    });
};
