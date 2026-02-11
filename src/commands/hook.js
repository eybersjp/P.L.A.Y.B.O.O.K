'use strict';

const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const {
  getPlaybookDir,
  loadConfig,
  listTickets,
  getTicketDir,
} = require('../utils/config');
const { SUPPORTED_IDES, runAdapter, buildPromptContext } = require('../utils/adapter');

module.exports = function (program) {
  program
    .command('hook <ide>')
    .description('Pipe plan context to your IDE AI (cursor, claude, vscode)')
    .option('--ticket <id>', 'Ticket ID')
    .option('--dry-run', 'Print the context without running the adapter')
    .action((ide, options) => {
      const playbookDir = getPlaybookDir();
      if (!playbookDir) {
        console.error(chalk.red('No .dev-playbook directory found. Run "dev-playbook init" first.'));
        process.exit(1);
      }

      const config = loadConfig(playbookDir);
      const normalizedIde = ide.toLowerCase();

      if (!SUPPORTED_IDES.includes(normalizedIde)) {
        console.error(
          chalk.red(
            `Unsupported IDE "${ide}". Supported: ${SUPPORTED_IDES.join(', ')}`
          )
        );
        process.exit(1);
      }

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

      const ticketDir = getTicketDir(ticketId, playbookDir);
      if (!ticketDir || !fs.existsSync(ticketDir)) {
        console.error(chalk.red(`Ticket "${ticketId}" not found.`));
        process.exit(1);
      }

      console.log(chalk.blue(`Hooking IDE: ${normalizedIde}`));
      console.log(`  Ticket: ${chalk.cyan(ticketId)}`);
      console.log(`  Mode: ${chalk.cyan(config.mode)}`);
      console.log('');

      // Build prompt context
      const promptContext = buildPromptContext(ticketDir, ticketId);

      if (options.dryRun) {
        console.log(chalk.dim('--- Prompt Context (dry-run) ---'));
        console.log(promptContext);
        console.log(chalk.dim('--- End Context ---'));
        return;
      }

      // Run the adapter
      const planPath = path.join(ticketDir, 'plan.md');
      const context = {
        ticketId,
        mode: config.mode,
        planPath: fs.existsSync(planPath) ? planPath : '',
        ticketDir,
        promptContext,
      };

      try {
        const result = runAdapter(normalizedIde, context, playbookDir);
        if (result) {
          console.log(result);
        }
        console.log(chalk.green(`  ✓ IDE context hooked for ${normalizedIde}`));
      } catch (err) {
        console.error(chalk.red(`  Error: ${err.message}`));
        console.log('');
        console.log(chalk.yellow('  Fallback: Prompt context written to stdout.'));
        console.log(chalk.yellow('  Copy and paste into your IDE manually:'));
        console.log('');
        console.log(promptContext);
      }

      console.log('');
      console.log(chalk.white('Next steps:'));
      console.log(`  1. Implement the plan in your IDE`);
      console.log(`  2. Run ${chalk.cyan('dev-playbook verify')} to check for drift`);
    });
};
