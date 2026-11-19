#!/usr/bin/env node
/**
 * MCP-Forge - MCP Plugin Ecosystem Builder
 * Main CLI Entry Point
 */

const { Command } = require('commander');
const { ForgeCore } = require('../packages/forge-core/forge-core');
const { startStudio } = require('../packages/forge-core/studio');

const program = new Command();

program
  .name('mcp-forge')
  .description('MCP Plugin Ecosystem Builder - Complete development, testing, deployment platform')
  .version('1.0.0');

program
  .command('init')
  .description('Initialize new MCP plugin project')
  .argument('<name>', 'Plugin name')
  .option('-t, --type <type>', 'Plugin type: server, client, both', 'server')
  .option('-l, --language <lang>', 'Language: typescript, javascript, python', 'typescript')
  .option('--template <template>', 'Template to use')
  .action(async (name, options) => {
    const forge = new ForgeCore({ projectPath: process.cwd() });
    await forge.initialize();
    await forge.createPlugin(name, options);
    console.log(`✅ MCP plugin "${name}" created successfully`);
  });

program
  .command('dev')
  .description('Start development server with live reload')
  .option('-p, --port <port>', 'Port for dev server', '3032')
  .option('--studio', 'Launch MCP Studio UI')
  .action(async (options) => {
    console.log('🔨 Starting MCP-Forge development environment...');
    if (options.studio) {
      await startStudio(parseInt(options.port));
    }
  });

program
  .command('test')
  .description('Run MCP plugin tests')
  .option('--watch', 'Watch mode')
  .option('--coverage', 'Generate coverage report')
  .action(async (options) => {
    const forge = new ForgeCore({ projectPath: process.cwd() });
    await forge.initialize();
    await forge.runTests(options);
  });

program
  .command('build')
  .description('Build MCP plugin for distribution')
  .option('--target <target>', 'Build target: npm, docker, binary', 'npm')
  .action(async (options) => {
    const forge = new ForgeCore({ projectPath: process.cwd() });
    await forge.initialize();
    await forge.build(options.target);
    console.log('✅ Build completed');
  });

program
  .command('publish')
  .description('Publish MCP plugin to registry')
  .option('--registry <url>', 'Registry URL')
  .option('--token <token>', 'Auth token')
  .action(async (options) => {
    const forge = new ForgeCore({ projectPath: process.cwd() });
    await forge.initialize();
    await forge.publish(options);
    console.log('📦 Published successfully');
  });

program
  .command('install')
  .description('Install MCP plugin from registry')
  .argument('<name>', 'Plugin name')
  .option('--version <version>', 'Version to install')
  .action(async (name, options) => {
    const forge = new ForgeCore({ projectPath: process.cwd() });
    await forge.initialize();
    await forge.install(name, options.version);
    console.log(`✅ Plugin "${name}" installed`);
  });

program
  .command('scan')
  .description('Security scan for MCP plugin')
  .option('--fix', 'Auto-fix issues')
  .action(async (options) => {
    const forge = new ForgeCore({ projectPath: process.cwd() });
    await forge.initialize();
    const results = await forge.scan(options.fix);
    console.log('🔒 Scan Results:', results);
  });

program
  .command('studio')
  .description('Launch MCP Studio - Visual MCP plugin IDE')
  .option('-p, --port <port>', 'Studio port', '3033')
  .action(async (options) => {
    await startStudio(parseInt(options.port));
  });

program
  .command('registry')
  .description('Manage plugin registry')
  .option('--add <url>', 'Add registry')
  .option('--list', 'List registries')
  .option('--search <query>', 'Search plugins')
  .action(async (options) => {
    const forge = new ForgeCore({ projectPath: process.cwd() });
    await forge.initialize();
    
    if (options.add) {
      await forge.addRegistry(options.add);
    } else if (options.list) {
      const registries = await forge.listRegistries();
      console.log('📋 Registries:', registries);
    } else if (options.search) {
      const results = await forge.searchRegistry(options.search);
      console.log('🔍 Search Results:', results);
    }
  });

program.parse(process.argv);

if (!process.argv.slice(2).length) {
  program.outputHelp();
}