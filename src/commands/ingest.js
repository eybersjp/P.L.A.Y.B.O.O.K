'use strict';

const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const { getPlaybookDir, ensureTicketDir, loadConfig } = require('../utils/config');

/**
 * Parse ticket content from various sources:
 * - Inline text (markdown)
 * - File path (.md file)
 * - Stdin (piped content)
 */
function parseTicketContent(input) {
  // Check if input is a file path
  if (fs.existsSync(input)) {
    return fs.readFileSync(input, 'utf8');
  }
  // Otherwise treat as inline text
  return input;
}

/**
 * Extract ticket metadata from content using simple patterns.
 */
function extractMetadata(content) {
  const metadata = {
    title: '',
    description: '',
    type: 'feature',
    priority: 'medium',
  };

  // Try to extract title from first heading
  const headingMatch = content.match(/^#\s+(.+)$/m);
  if (headingMatch) {
    metadata.title = headingMatch[1].trim();
  }

  // Try to detect type
  const lowerContent = content.toLowerCase();
  if (lowerContent.includes('bug') || lowerContent.includes('fix')) {
    metadata.type = 'bugfix';
  } else if (lowerContent.includes('refactor')) {
    metadata.type = 'refactor';
  } else if (lowerContent.includes('spike') || lowerContent.includes('prototype')) {
    metadata.type = 'spike';
  }

  // First paragraph as description
  const paragraphs = content.split(/\n\n+/);
  const descParagraph = paragraphs.find(
    (p) => p.trim() && !p.trim().startsWith('#')
  );
  if (descParagraph) {
    metadata.description = descParagraph.trim().slice(0, 500);
  }

  return metadata;
}

module.exports = function (program) {
  program
    .command('ingest <ticket-id>')
    .description('Parse a ticket into a structured plan stub')
    .option('-f, --file <path>', 'Path to ticket file (.md)')
    .option('-t, --text <text>', 'Inline ticket text')
    .action((ticketId, options) => {
      const playbookDir = getPlaybookDir();
      if (!playbookDir) {
        console.error(chalk.red('No .dev-playbook directory found. Run "dev-playbook init" first.'));
        process.exit(1);
      }

      const config = loadConfig(playbookDir);
      console.log(chalk.blue(`Ingesting ticket: ${ticketId}`));
      console.log(`  Mode: ${chalk.cyan(config.mode)}`);

      // Get ticket content
      let content = '';
      if (options.file) {
        content = parseTicketContent(options.file);
      } else if (options.text) {
        content = options.text;
      } else {
        // Check if there's stdin data
        try {
          content = fs.readFileSync('/dev/stdin', 'utf8');
        } catch {
          content = `# ${ticketId}\n\nTicket details to be filled in.`;
        }
      }

      const metadata = extractMetadata(content);
      const ticketDir = ensureTicketDir(ticketId, playbookDir);

      // Generate understand.md
      const understandContent = [
        `# Understanding: ${ticketId}`,
        '',
        `## Title`,
        metadata.title || ticketId,
        '',
        `## Type`,
        metadata.type,
        '',
        `## Priority`,
        metadata.priority,
        '',
        `## Description`,
        metadata.description || 'No description extracted.',
        '',
        `## Raw Input`,
        '```',
        content,
        '```',
        '',
        '## Context Notes',
        '',
        '_Add context about the codebase, dependencies, and related tickets here._',
        '',
      ].join('\n');

      fs.writeFileSync(path.join(ticketDir, 'understand.md'), understandContent, 'utf8');

      // Generate plan.md stub from template
      const templateDir = path.join(playbookDir, 'templates', 'plan-pack');
      const planTemplatePath = path.join(templateDir, 'plan.md');
      let planContent;

      if (fs.existsSync(planTemplatePath)) {
        planContent = fs.readFileSync(planTemplatePath, 'utf8');
        planContent = planContent.replace(/\{\{TICKET_ID\}\}/g, ticketId);
      } else {
        planContent = [
          `# Plan: ${ticketId}`,
          '',
          '## Summary',
          '',
          metadata.description || '<!-- Describe the feature/fix/task -->',
          '',
          '## Scope',
          '',
          '## Approach',
          '',
          '## Files',
          '',
          '<!-- See files.yaml for the authoritative file list -->',
          '',
        ].join('\n');
      }

      fs.writeFileSync(path.join(ticketDir, 'plan.md'), planContent, 'utf8');

      // Generate files.yaml stub
      const filesTemplatePath = path.join(templateDir, 'files.yaml');
      let filesContent;

      if (fs.existsSync(filesTemplatePath)) {
        filesContent = fs.readFileSync(filesTemplatePath, 'utf8');
        filesContent = filesContent.replace(/\{\{TICKET_ID\}\}/g, ticketId);
      } else {
        filesContent = `# Authoritative file list for ${ticketId}\nfiles: []\n`;
      }

      fs.writeFileSync(path.join(ticketDir, 'files.yaml'), filesContent, 'utf8');

      console.log('');
      console.log(chalk.green('  ✓ Artifacts generated:'));
      console.log(`    ${chalk.white(path.join(ticketDir, 'understand.md'))}`);
      console.log(`    ${chalk.white(path.join(ticketDir, 'plan.md'))}`);
      console.log(`    ${chalk.white(path.join(ticketDir, 'files.yaml'))}`);
      console.log('');
      console.log(chalk.white('Next steps:'));
      console.log(`  1. Review and edit ${chalk.cyan('plan.md')}`);
      console.log(`  2. Run ${chalk.cyan('dev-playbook analyze')} to scan for risks`);
      console.log(`  3. Run ${chalk.cyan('dev-playbook plan')} to finalize the plan`);
    });
};
