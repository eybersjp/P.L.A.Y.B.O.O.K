'use strict';

const { Command } = require('commander');
const pkg = require('../package.json');

const program = new Command();

program
  .name('dev-playbook')
  .description('Repo-native CLI framework for AI-assisted development')
  .version(pkg.version);

// Register commands
require('./commands/init')(program);
require('./commands/ingest')(program);
require('./commands/analyze')(program);
require('./commands/plan')(program);
require('./commands/hook')(program);
require('./commands/verify')(program);
require('./commands/gate')(program);

module.exports = { program };
