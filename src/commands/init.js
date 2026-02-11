'use strict';

const fs = require('fs');
const path = require('path');
const chalk = require('chalk');
const yaml = require('js-yaml');
const { PLAYBOOK_DIR } = require('../utils/config');

const TEMPLATE_DIR = path.join(__dirname, '..', '..', 'templates');

/**
 * Recursively copy a directory, replacing {{PLACEHOLDERS}} in file contents.
 */
function copyDir(src, dest, replacements = {}) {
  fs.mkdirSync(dest, { recursive: true });
  const entries = fs.readdirSync(src, { withFileTypes: true });

  for (const entry of entries) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);

    if (entry.isDirectory()) {
      copyDir(srcPath, destPath, replacements);
    } else {
      let content = fs.readFileSync(srcPath, 'utf8');
      for (const [key, value] of Object.entries(replacements)) {
        content = content.replace(new RegExp(`\\{\\{${key}\\}\\}`, 'g'), value);
      }
      fs.writeFileSync(destPath, content, 'utf8');

      // Preserve executable permission on .sh files and hooks
      if (entry.name.endsWith('.sh') || entry.name === 'pre-commit') {
        fs.chmodSync(destPath, '755');
      }
    }
  }
}

module.exports = function (program) {
  program
    .command('init')
    .description('Scaffold .dev-playbook/ directory with templates, hooks, and CI config')
    .option('--lang <language>', 'Primary language (node or python)', 'node')
    .option('--mode <mode>', 'Execution mode (agentic, vibe, collaborative)', 'vibe')
    .option('--force', 'Overwrite existing .dev-playbook directory', false)
    .action((options) => {
      const cwd = process.cwd();
      const playbookPath = path.join(cwd, PLAYBOOK_DIR);

      // Validate mode
      const validModes = ['agentic', 'vibe', 'collaborative'];
      if (!validModes.includes(options.mode)) {
        console.error(
          chalk.red(`Invalid mode "${options.mode}". Valid modes: ${validModes.join(', ')}`)
        );
        process.exit(1);
      }

      // Validate language
      const validLangs = ['node', 'python'];
      if (!validLangs.includes(options.lang)) {
        console.error(
          chalk.red(`Invalid language "${options.lang}". Valid: ${validLangs.join(', ')}`)
        );
        process.exit(1);
      }

      // Check if already exists
      if (fs.existsSync(playbookPath) && !options.force) {
        console.error(
          chalk.red(
            `.dev-playbook/ already exists. Use --force to overwrite.`
          )
        );
        process.exit(1);
      }

      console.log(chalk.blue('Initializing Dev Playbook...'));
      console.log(`  Mode: ${chalk.cyan(options.mode)}`);
      console.log(`  Language: ${chalk.cyan(options.lang)}`);
      console.log('');

      // Create directory structure
      const dirs = [
        '',
        'modes',
        'templates',
        'templates/plan-pack',
        'prompts',
        'adapters',
        'hooks',
        'ci',
        'tickets',
      ];

      for (const dir of dirs) {
        fs.mkdirSync(path.join(playbookPath, dir), { recursive: true });
      }

      // Copy mode configs
      copyDir(path.join(TEMPLATE_DIR, 'modes'), path.join(playbookPath, 'modes'));

      // Copy plan-pack templates
      copyDir(path.join(TEMPLATE_DIR, 'plan-pack'), path.join(playbookPath, 'templates', 'plan-pack'));

      // Copy prompt templates
      copyDir(path.join(TEMPLATE_DIR, 'prompts'), path.join(playbookPath, 'prompts'));

      // Copy adapter scripts
      copyDir(path.join(TEMPLATE_DIR, 'adapters'), path.join(playbookPath, 'adapters'));

      // Copy hooks
      copyDir(path.join(TEMPLATE_DIR, 'hooks'), path.join(playbookPath, 'hooks'));

      // Copy CI stubs
      copyDir(path.join(TEMPLATE_DIR, 'ci'), path.join(playbookPath, 'ci'));

      // Write config.yaml
      const config = {
        mode: options.mode,
        lang: options.lang,
        ai_tool: process.env.DEV_AI_TOOL || 'claude',
        version: require('../../package.json').version,
      };
      fs.writeFileSync(
        path.join(playbookPath, 'config.yaml'),
        yaml.dump(config),
        'utf8'
      );

      // Install git hook if .git exists
      const gitDir = path.join(cwd, '.git');
      if (fs.existsSync(gitDir)) {
        const hookSrc = path.join(playbookPath, 'hooks', 'pre-commit');
        const hookDest = path.join(gitDir, 'hooks', 'pre-commit');
        fs.mkdirSync(path.join(gitDir, 'hooks'), { recursive: true });

        if (fs.existsSync(hookSrc)) {
          fs.copyFileSync(hookSrc, hookDest);
          fs.chmodSync(hookDest, '755');
          console.log(chalk.green('  ✓ Git pre-commit hook installed'));
        }
      }

      // Copy CI to .github/workflows if .git exists
      if (fs.existsSync(gitDir)) {
        const workflowDir = path.join(cwd, '.github', 'workflows');
        fs.mkdirSync(workflowDir, { recursive: true });
        const ciSrc = path.join(playbookPath, 'ci', 'dev-gate.yml');
        if (fs.existsSync(ciSrc)) {
          fs.copyFileSync(ciSrc, path.join(workflowDir, 'dev-gate.yml'));
          console.log(chalk.green('  ✓ GitHub Actions workflow installed'));
        }
      }

      console.log(chalk.green(`  ✓ .dev-playbook/ scaffolded successfully`));
      console.log('');
      console.log(chalk.white('Next steps:'));
      console.log(`  1. ${chalk.cyan('dev-playbook ingest <ticket>')} — Parse a ticket`);
      console.log(`  2. ${chalk.cyan('dev-playbook analyze')} — Scan for risks`);
      console.log(`  3. ${chalk.cyan('dev-playbook plan')} — Generate implementation plan`);
      console.log(`  4. ${chalk.cyan('dev-playbook hook <ide>')} — Pipe context to your IDE`);
    });
};
