/**
 * MCP-Forge Test Suite
 * Comprehensive tests for forge core, plugin creation, testing, building, publishing, scanning
 */

const { ForgeCore } = require('../packages/forge-core/forge-core');
const path = require('path');
const fs = require('fs');
const os = require('os');

async function runTests() {
  console.log('🧪 Running MCP-Forge Tests...\n');

  let passed = 0;
  let failed = 0;

  function assert(condition, message) {
    if (condition) {
      console.log(`  ✅ ${message}`);
      passed++;
    } else {
      console.log(`  ❌ ${message}`);
      failed++;
    }
  }

  // Create a temp project directory for testing
  const testDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mcpforge-test-'));
  console.log(`  📁 Test directory: ${testDir}`);

  try {
    // Test 1: Forge Core Initialization
    console.log('\n📦 Test Suite: Forge Core');
    const forge = new ForgeCore({ projectPath: testDir });
    await forge.initialize();
    assert(forge.projectPath === testDir, 'Forge core initializes with project path');

    // Test 2: Plugin Creation
    await forge.createPlugin('test-plugin', {
      type: 'server',
      language: 'typescript'
    });

    const pluginDir = path.join(testDir, 'test-plugin');
    assert(fs.existsSync(pluginDir), 'Plugin directory created');
    assert(fs.existsSync(path.join(pluginDir, 'package.json')), 'Plugin package.json created');
    assert(fs.existsSync(path.join(pluginDir, 'src', 'index.ts')), 'Plugin main entry created');
    assert(fs.existsSync(path.join(pluginDir, 'mcp.json')), 'Plugin MCP manifest created');
    assert(fs.existsSync(path.join(pluginDir, 'README.md')), 'Plugin README created');
    assert(fs.existsSync(path.join(pluginDir, 'mcp-forge.yaml')), 'Plugin config created');

    // Test 3: Security Scan
    const scanResults = await forge.scan(false);
    assert(Array.isArray(scanResults.vulnerabilities), 'Scan returns vulnerabilities array');
    assert(Array.isArray(scanResults.warnings), 'Scan returns warnings array');

    // Test 4: Registry Management
    await forge.addRegistry('https://example-registry.com');
    const registries = await forge.listRegistries();
    assert(registries.includes('https://example-registry.com'), 'Registry added successfully');

    console.log('\n📊 Test Results:', { passed, failed });

    if (failed > 0) {
      process.exit(1);
    } else {
      console.log('🎉 All tests passed!');
    }
  } catch (e) {
    console.error('❌ Test suite error:', e.message);
    process.exit(1);
  } finally {
    // Cleanup
    fs.rmSync(testDir, { recursive: true, force: true });
  }
}

runTests().catch(console.error);
