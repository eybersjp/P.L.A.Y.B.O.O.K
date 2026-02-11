'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const chalk = require('chalk');
const {
  getPlaybookDir,
  loadConfig,
  loadModeConfig,
  listTickets,
  getTicketDir,
} = require('../utils/config');
const { checkDrift } = require('../utils/drift');

/**
 * Run lint checks based on language config.
 */
function runLint(repoRoot, lang) {
  const results = { passed: false, output: '' };

  try {
    if (lang === 'node') {
      // Try npm run lint
      results.output = execSync('npm run lint --if-present 2>&1', {
        cwd: repoRoot,
        encoding: 'utf8',
        timeout: 30000,
      });
      results.passed = true;
    } else if (lang === 'python') {
      results.output = execSync('python -m pylint . 2>&1 || python -m ruff check . 2>&1', {
        cwd: repoRoot,
        encoding: 'utf8',
        timeout: 30000,
      });
      results.passed = true;
    }
  } catch (err) {
    results.output = err.stdout || err.stderr || err.message;
    results.passed = false;
  }

  return results;
}

/**
 * Run tests and check coverage.
 */
function runTests(repoRoot, lang) {
  const results = { passed: false, output: '', coverage: null };

  try {
    if (lang === 'node') {
      results.output = execSync('npm test 2>&1', {
        cwd: repoRoot,
        encoding: 'utf8',
        timeout: 60000,
      });
      results.passed = true;

      // Try to read coverage
      const coveragePath = path.join(repoRoot, 'coverage', 'coverage-summary.json');
      if (fs.existsSync(coveragePath)) {
        const coverageData = JSON.parse(fs.readFileSync(coveragePath, 'utf8'));
        if (coverageData.total && coverageData.total.lines) {
          results.coverage = coverageData.total.lines.pct;
        }
      }
    } else if (lang === 'python') {
      results.output = execSync('python -m pytest 2>&1', {
        cwd: repoRoot,
        encoding: 'utf8',
        timeout: 60000,
      });
      results.passed = true;
    }
  } catch (err) {
    results.output = err.stdout || err.stderr || err.message;
    results.passed = false;
  }

  return results;
}

/**
 * Generate verify report markdown.
 */
function generateReport(ticketId, driftResult, lintResult, testResult, modeConfig) {
  const lines = [`# Verify Report: ${ticketId}`, '', `_Generated: ${new Date().toISOString()}_`, ''];

  // Drift check
  lines.push('## Drift Check', '');
  if (driftResult.noPlan) {
    lines.push('- **Status**: SKIP (no files.yaml found)');
  } else if (driftResult.hasDrift) {
    const status = modeConfig.drift_action === 'block' ? 'FAIL' : 'WARN';
    lines.push(`- **Status**: ${status}`);
    lines.push(`- **Unplanned files**: ${driftResult.driftFiles.join(', ')}`);
  } else {
    lines.push('- **Status**: PASS');
    lines.push(`- **Changed files**: ${driftResult.changedFiles.length}`);
    lines.push(`- **Planned files**: ${driftResult.plannedFiles.length}`);
  }
  lines.push('');

  // Lint check
  lines.push('## Lint Check', '');
  lines.push(`- **Status**: ${lintResult.passed ? 'PASS' : 'FAIL'}`);
  if (!lintResult.passed && lintResult.output) {
    lines.push('- **Details**:', '```', lintResult.output.slice(0, 1000), '```');
  }
  lines.push('');

  // Test check
  lines.push('## Test Check', '');
  lines.push(`- **Status**: ${testResult.passed ? 'PASS' : 'FAIL'}`);
  if (testResult.coverage !== null) {
    lines.push(`- **Coverage**: ${testResult.coverage}%`);
    if (modeConfig.test_coverage_threshold) {
      const met = testResult.coverage >= modeConfig.test_coverage_threshold;
      lines.push(
        `- **Threshold (${modeConfig.test_coverage_threshold}%)**: ${met ? 'MET' : 'NOT MET'}`
      );
    }
  }
  lines.push('');

  // Overall
  const allPass =
    !driftResult.hasDrift && lintResult.passed && testResult.passed;
  lines.push('## Overall', '');
  lines.push(`- **Result**: ${allPass ? 'PASS' : 'ISSUES FOUND'}`);
  lines.push('');

  return lines.join('\n');
}

module.exports = function (program) {
  program
    .command('verify')
    .description('Check drift, run tests/lint, and generate verify report')
    .option('--ticket <id>', 'Ticket ID')
    .option('--skip-tests', 'Skip test execution')
    .option('--skip-lint', 'Skip lint check')
    .action((options) => {
      const playbookDir = getPlaybookDir();
      if (!playbookDir) {
        console.error(chalk.red('No .dev-playbook directory found. Run "dev-playbook init" first.'));
        process.exit(1);
      }

      const config = loadConfig(playbookDir);
      const modeConfig = loadModeConfig(config.mode, playbookDir);
      const repoRoot = path.dirname(playbookDir);

      console.log(chalk.blue('Running verification checks...'));
      console.log(`  Mode: ${chalk.cyan(config.mode)} (${modeConfig.drift_action} on drift)`);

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
          ticketId = 'GENERAL';
        }
      }

      const ticketDir =
        ticketId !== 'GENERAL' ? getTicketDir(ticketId, playbookDir) : null;

      console.log(`  Ticket: ${chalk.cyan(ticketId)}`);
      console.log('');

      let exitCode = 0;

      // 1. Drift check
      console.log(chalk.white('  Checking drift...'));
      let driftResult = {
        driftFiles: [],
        changedFiles: [],
        plannedFiles: [],
        hasDrift: false,
        noPlan: true,
      };

      if (ticketDir && fs.existsSync(ticketDir)) {
        driftResult = checkDrift(ticketDir, repoRoot);
      }

      if (driftResult.noPlan) {
        console.log(chalk.dim('    No files.yaml — skipping drift check'));
      } else if (driftResult.hasDrift) {
        if (modeConfig.drift_action === 'block') {
          console.log(chalk.red(`    DRIFT DETECTED (${driftResult.driftFiles.length} unplanned files)`));
          driftResult.driftFiles.forEach((f) => console.log(chalk.red(`      - ${f}`)));
          exitCode = 1;
        } else if (modeConfig.drift_action === 'warn') {
          console.log(chalk.yellow(`    DRIFT WARNING (${driftResult.driftFiles.length} unplanned files)`));
          driftResult.driftFiles.forEach((f) => console.log(chalk.yellow(`      - ${f}`)));
        }
      } else {
        console.log(chalk.green('    No drift detected'));
      }

      // 2. Lint check
      let lintResult = { passed: true, output: '' };
      if (!options.skipLint) {
        console.log(chalk.white('  Running lint...'));
        lintResult = runLint(repoRoot, config.lang);
        if (lintResult.passed) {
          console.log(chalk.green('    Lint passed'));
        } else {
          console.log(chalk.red('    Lint failed'));
          if (modeConfig.enforcement === 'strict') {
            exitCode = 1;
          }
        }
      }

      // 3. Test check
      let testResult = { passed: true, output: '', coverage: null };
      if (!options.skipTests && modeConfig.require_tests) {
        console.log(chalk.white('  Running tests...'));
        testResult = runTests(repoRoot, config.lang);
        if (testResult.passed) {
          console.log(chalk.green('    Tests passed'));
          if (testResult.coverage !== null) {
            const met = testResult.coverage >= (modeConfig.test_coverage_threshold || 0);
            if (met) {
              console.log(chalk.green(`    Coverage: ${testResult.coverage}%`));
            } else {
              console.log(
                chalk.yellow(
                  `    Coverage: ${testResult.coverage}% (below ${modeConfig.test_coverage_threshold}% threshold)`
                )
              );
              if (modeConfig.enforcement === 'strict') {
                exitCode = 1;
              }
            }
          }
        } else {
          console.log(chalk.red('    Tests failed'));
          if (modeConfig.enforcement !== 'none') {
            exitCode = 1;
          }
        }
      } else if (options.skipTests) {
        console.log(chalk.dim('    Tests skipped'));
      }

      // Generate report
      if (ticketDir && fs.existsSync(ticketDir)) {
        const report = generateReport(ticketId, driftResult, lintResult, testResult, modeConfig);
        const reportPath = path.join(ticketDir, 'verify-report.md');
        fs.writeFileSync(reportPath, report, 'utf8');
        console.log('');
        console.log(chalk.green(`  ✓ Report: ${reportPath}`));
      }

      console.log('');
      if (exitCode === 0) {
        console.log(chalk.green('  ✓ Verification passed'));
        console.log('');
        console.log(chalk.white('Next steps:'));
        console.log(`  Run ${chalk.cyan('dev-playbook gate --pr')} to prepare PR`);
      } else {
        console.log(chalk.red('  ✗ Verification failed'));
        console.log('');
        console.log(chalk.white('Fix the issues and run verify again.'));
        process.exit(exitCode);
      }
    });
};
