/**
 * MCP-Forge Core
 * Core functionality for MCP plugin development, testing, and deployment
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const Handlebars = require('handlebars');
const yaml = require('yaml');
const chokidar = require('chokidar');

class ForgeCore {
  constructor(options = {}) {
    this.projectPath = options.projectPath || process.cwd();
    this.configPath = path.join(this.projectPath, 'mcp-forge.yaml');
    this.config = null;
  }

  async initialize() {
    if (fs.existsSync(this.configPath)) {
      const content = fs.readFileSync(this.configPath, 'utf8');
      this.config = yaml.parse(content);
    }
    console.log(`🔨 MCP-Forge initialized for: ${this.projectPath}`);
    return this;
  }

  async createPlugin(name, options) {
    const pluginDir = path.join(this.projectPath, name);
    if (fs.existsSync(pluginDir)) {
      throw new Error(`Directory already exists: ${pluginDir}`);
    }

    // Create directory structure
    const dirs = [
      'src',
      'src/tools',
      'src/resources',
      'src/prompts',
      'tests',
      'tests/integration',
      'tests/unit',
      '.github/workflows'
    ];

    for (const dir of dirs) {
      fs.mkdirSync(path.join(pluginDir, dir), { recursive: true });
    }

    // Generate files from templates
    const templateData = {
      name,
      description: `MCP plugin: ${name}`,
      version: '1.0.0',
      author: 'MCP-Forge User',
      license: 'MIT',
      type: options.type,
      language: options.language,
      year: new Date().getFullYear()
    };

    // Package.json
    const pkg = this._generatePackageJson(templateData);
    fs.writeFileSync(path.join(pluginDir, 'package.json'), JSON.stringify(pkg, null, 2));

    // TypeScript config
    if (options.language === 'typescript') {
      const tsconfig = this._generateTsConfig();
      fs.writeFileSync(path.join(pluginDir, 'tsconfig.json'), JSON.stringify(tsconfig, null, 2));
    }

    // Main entry point
    const mainFile = options.language === 'typescript' ? 'src/index.ts' : 'src/index.js';
    fs.writeFileSync(
      path.join(pluginDir, mainFile),
      this._generateMainFile(templateData)
    );

    // MCP manifest
    const manifest = this._generateManifest(templateData);
    fs.writeFileSync(path.join(pluginDir, 'mcp.json'), JSON.stringify(manifest, null, 2));

    // README
    fs.writeFileSync(
      path.join(pluginDir, 'README.md'),
      this._generateReadme(templateData)
    );

    // GitHub Actions
    fs.writeFileSync(
      path.join(pluginDir, '.github/workflows/ci.yml'),
      this._generateCI(templateData)
    );

    // Test files
    fs.writeFileSync(
      path.join(pluginDir, 'tests/unit/index.test.ts'),
      this._generateUnitTest(templateData)
    );

    // Config file
    const forgeConfig = {
      name,
      version: '1.0.0',
      type: options.type,
      language: options.language,
      entryPoint: mainFile,
      build: {
        outDir: 'dist',
        targets: ['npm']
      },
      test: {
        pattern: 'tests/**/*.test.ts',
        coverage: true
      }
    };
    fs.writeFileSync(path.join(pluginDir, 'mcp-forge.yaml'), yaml.stringify(forgeConfig));

    // .gitignore
    fs.writeFileSync(
      path.join(pluginDir, '.gitignore'),
      this._generateGitignore()
    );

    // .npmignore
    fs.writeFileSync(
      path.join(pluginDir, '.npmignore'),
      this._generateNpmignore()
    );

    console.log(`📁 Created plugin structure in: ${pluginDir}`);
  }

  async runTests(options = {}) {
    console.log('🧪 Running tests...');
    
    const testCommand = options.watch ? 'npm test -- --watch' : 'npm test';
    if (options.coverage) {
      testCommand += ' --coverage';
    }

    try {
      execSync(testCommand, { 
        cwd: this.projectPath, 
        stdio: 'inherit',
        shell: true 
      });
      console.log('✅ Tests passed');
    } catch (e) {
      console.error('❌ Tests failed');
      throw e;
    }
  }

  async build(target = 'npm') {
    console.log(`🔨 Building for ${target}...`);
    
    if (!this.config) {
      throw new Error('No mcp-forge.yaml config found. Run mcp-forge init first.');
    }

    // TypeScript compilation
    if (this.config.language === 'typescript') {
      try {
        execSync('npx tsc', { 
          cwd: this.projectPath, 
          stdio: 'inherit',
          shell: true 
        });
      } catch (e) {
        throw new Error('TypeScript compilation failed');
      }
    }

    // Copy non-TS files to dist
    this._copyToDist();

    // Create package tarball for npm
    if (target === 'npm') {
      execSync('npm pack', { 
        cwd: this.projectPath, 
        stdio: 'inherit',
        shell: true 
      });
    }
  }

  async publish(options = {}) {
    console.log('📦 Publishing...');
    
    if (options.registry) {
      execSync(`npm publish --registry ${options.registry}`, { 
        cwd: this.projectPath, 
        stdio: 'inherit',
        shell: true,
        env: { ...process.env, NODE_AUTH_TOKEN: options.token }
      });
    } else {
      execSync('npm publish', { 
        cwd: this.projectPath, 
        stdio: 'inherit',
        shell: true 
      });
    }
  }

  async install(name, version) {
    console.log(`📥 Installing ${name}@${version || 'latest'}...`);
    
    execSync(`npm install ${name}@${version || ''}`, { 
      cwd: this.projectPath, 
      stdio: 'inherit',
      shell: true 
    });
  }

  async scan(fix = false) {
    console.log('🔒 Running security scan...');
    
    const results = {
      vulnerabilities: [],
      warnings: [],
      fixed: 0
    };

    // npm audit
    try {
      const auditOutput = execSync('npm audit --json', { 
        cwd: this.projectPath, 
        encoding: 'utf8',
        shell: true 
      });
      const audit = JSON.parse(auditOutput);
      
      if (audit.metadata && audit.metadata.vulnerabilities) {
        const { critical, high, moderate, low } = audit.metadata.vulnerabilities;
        if (critical > 0) results.vulnerabilities.push(`${critical} critical`);
        if (high > 0) results.vulnerabilities.push(`${high} high`);
        if (moderate > 0) results.warnings.push(`${moderate} moderate`);
        if (low > 0) results.warnings.push(`${low} low`);
      }
    } catch (e) {
      // npm audit returns non-zero exit code when vulnerabilities found
    }

    // Check for common security issues
    const securityChecks = this._runSecurityChecks();
    results.warnings.push(...securityChecks);

    if (fix) {
      try {
        execSync('npm audit fix', { 
          cwd: this.projectPath, 
          stdio: 'inherit',
          shell: true 
        });
        results.fixed = 1;
      } catch (e) {
        // Some fixes require manual intervention
      }
    }

    return results;
  }

  async addRegistry(url) {
    const registries = this.config.registries || [];
    registries.push(url);
    this.config.registries = registries;
    fs.writeFileSync(this.configPath, yaml.stringify(this.config));
    console.log(`✅ Added registry: ${url}`);
  }

  async listRegistries() {
    return this.config.registries || ['https://registry.npmjs.org'];
  }

  async searchRegistry(query) {
    // In a real implementation, this would query the registry API
    console.log(`🔍 Searching for: ${query}`);
    return [];
  }

  _copyToDist() {
    const distDir = path.join(this.projectPath, 'dist');
    if (!fs.existsSync(distDir)) {
      fs.mkdirSync(distDir, { recursive: true });
    }

    // Copy package.json (modified for dist)
    const pkg = JSON.parse(fs.readFileSync(path.join(this.projectPath, 'package.json'), 'utf8'));
    delete pkg.scripts.dev;
    delete pkg.devDependencies;
    pkg.main = pkg.main?.replace('src/', '').replace('.ts', '.js');
    pkg.types = pkg.types?.replace('src/', '').replace('.ts', '.d.ts');
    
    fs.writeFileSync(
      path.join(distDir, 'package.json'),
      JSON.stringify(pkg, null, 2)
    );

    // Copy README, LICENSE, mcp.json
    ['README.md', 'LICENSE', 'mcp.json'].forEach(file => {
      const src = path.join(this.projectPath, file);
      if (fs.existsSync(src)) {
        fs.copyFileSync(src, path.join(distDir, file));
      }
    });
  }

  _runSecurityChecks() {
    const warnings = [];
    const pkgPath = path.join(this.projectPath, 'package.json');
    
    if (fs.existsSync(pkgPath)) {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
      
      // Check for dangerous scripts
      if (pkg.scripts) {
        const dangerous = ['preinstall', 'postinstall', 'install', 'prepublish'];
        for (const script of dangerous) {
          if (pkg.scripts[script]) {
            warnings.push(`Dangerous script detected: ${script}`);
          }
        }
      }

      // Check for pinned dependencies
      if (pkg.dependencies) {
        for (const [name, version] of Object.entries(pkg.dependencies)) {
          if (typeof version === 'string' && (version.startsWith('^') || version.startsWith('~'))) {
            warnings.push(`Unpinned dependency: ${name}@${version}`);
          }
        }
      }
    }

    return warnings;
  }

  // Template generators
  _generatePackageJson(data) {
    const isTS = data.language === 'typescript';
    return {
      name: data.name,
      version: data.version,
      description: data.description,
      main: isTS ? 'dist/index.js' : 'src/index.js',
      types: isTS ? 'dist/index.d.ts' : undefined,
      bin: data.type === 'server' ? { [data.name]: 'dist/index.js' } : undefined,
      scripts: {
        build: isTS ? 'tsc' : 'echo "No build step for JavaScript"',
        test: 'jest',
        'test:watch': 'jest --watch',
        'test:coverage': 'jest --coverage',
        lint: isTS ? 'eslint src --ext .ts' : 'eslint src --ext .js',
        prepublishOnly: 'npm run build && npm test'
      },
      keywords: ['mcp', 'model-context-protocol', 'plugin'],
      author: data.author,
      license: data.license,
      repository: {
        type: 'git',
        url: `https://github.com/${data.author.toLowerCase()}/${data.name}.git`
      },
      bugs: {
        url: `https://github.com/${data.author.toLowerCase()}/${data.name}/issues`
      },
      homepage: `https://github.com/${data.author.toLowerCase()}/${data.name}#readme`,
      engines: {
        node: '>=18.0.0'
      },
      dependencies: {
        '@modelcontextprotocol/sdk': '^1.32.0'
      },
      devDependencies: {
        ...(isTS ? { 'typescript': '^5.0.0', '@types/node': '^20.0.0' } : {}),
        'jest': '^29.0.0',
        'eslint': '^9.0.0',
        '@types/jest': '^29.0.0',
        'ts-jest': '^29.0.0'
      }
    };
  }

  _generateTsConfig() {
    return {
      compilerOptions: {
        target: 'ES2022',
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        lib: ['ES2022'],
        outDir: './dist',
        rootDir: './src',
        strict: true,
        esModuleInterop: true,
        skipLibCheck: true,
        forceConsistentCasingInFileNames: true,
        declaration: true,
        declarationMap: true,
        sourceMap: true,
        resolveJsonModule: true
      },
      include: ['src/**/*'],
      exclude: ['node_modules', 'dist', 'tests']
    };
  }

  _generateMainFile(data) {
    const isTS = data.language === 'typescript';
    
    return `/**
 * ${data.name} - ${data.description}
 * MCP Plugin generated by MCP-Forge
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { 
  CallToolRequestSchema, 
  ListToolsRequestSchema,
  ListResourcesRequestSchema,
  ReadResourceRequestSchema,
  ListPromptsRequestSchema,
  GetPromptRequestSchema
} from '@modelcontextprotocol/sdk/types.js';

${isTS ? "interface ToolHandler {\n  (args: any): Promise<any>;\n}" : ''}

class ${data.name.charAt(0).toUpperCase() + data.name.slice(1)}Server {
  constructor() {
    this.server = new Server(
      {
        name: '${data.name}',
        version: '${data.version}'
      },
      {
        capabilities: {
          tools: {},
          resources: {},
          prompts: {}
        }
      }
    );
    
    this.setupHandlers();
  }

  setupHandlers() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        {
          name: 'example_tool',
          description: 'An example tool',
          inputSchema: {
            type: 'object',
            properties: {
              input: { type: 'string', description: 'Input parameter' }
            },
            required: ['input']
          }
        }
      ]
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      switch (name) {
        case 'example_tool':
          return { 
            content: [{ type: 'text', text: \`Example tool received: \${args.input}\` }] 
          };
        default:
          throw new Error(\`Unknown tool: \${name}\`);
      }
    });

    // Resources (optional)
    this.server.setRequestHandler(ListResourcesRequestSchema, async () => ({
      resources: []
    }));

    // Prompts (optional)
    this.server.setRequestHandler(ListPromptsRequestSchema, async () => ({
      prompts: []
    }));
  }

  async start() {
    const transport = new StdioServerTransport();
    await this.server.connect(transport);
    console.error('🚀 ${data.name} MCP Server started');
  }
}

// Start server
const server = new ${data.name.charAt(0).toUpperCase() + data.name.slice(1)}Server();
server.start().catch(console.error);
`;
  }

  _generateManifest(data) {
    return {
      name: data.name,
      version: data.version,
      description: data.description,
      author: data.author,
      license: data.license,
      repository: `https://github.com/${data.author.toLowerCase()}/${data.name}.git`,
      homepage: `https://github.com/${data.author.toLowerCase()}/${data.name}#readme`,
      entryPoint: data.language === 'typescript' ? 'dist/index.js' : 'src/index.js',
      capabilities: {
        tools: true,
        resources: false,
        prompts: false
      },
      mcpVersion: '1.0.0'
    };
  }

  _generateReadme(data) {
    return `# ${data.name}

${data.description}

## Installation

\`\`\`bash
npm install ${data.name}
\`\`\`

## Usage

### As MCP Server

Add to your MCP configuration:

\`\`\`json
{
  "mcpServers": {
    "${data.name}": {
      "command": "npx",
      "args": ["-y", "${data.name}"]
    }
  }
}
\`\`\`

## Available Tools

- \`example_tool\` - An example tool

## Development

\`\`\`bash
# Install dependencies
npm install

# Run in development mode
npm run dev

# Run tests
npm test

# Build for distribution
npm run build
\`\`\`

## License

${data.license} - ${data.author} (${data.year})
`;
  }

  _generateCI(data) {
    const isTS = data.language === 'typescript';
    return `name: CI

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Run linting
        run: npm run lint
      
      - name: Run tests
        run: npm test
      
      ${isTS ? `- name: Type check
        run: npx tsc --noEmit` : ''}

  publish:
    needs: test
    if: github.event_name == 'push' && github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      
      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          registry-url: 'https://registry.npmjs.org'
      
      - name: Install dependencies
        run: npm ci
      
      - name: Build
        run: npm run build
      
      - name: Publish to npm
        run: npm publish
        env:
          NODE_AUTH_TOKEN: \${{ secrets.NPM_TOKEN }}
`;
  }

  _generateUnitTest(data) {
    return `/**
 * Unit tests for ${data.name}
 */

import { ${data.name.charAt(0).toUpperCase() + data.name.slice(1)}Server } from '../../src/index';

describe('${data.name}Server', () => {
  let server;

  beforeEach(() => {
    server = new ${data.name.charAt(0).toUpperCase() + data.name.slice(1)}Server();
  });

  describe('ListTools', () => {
    it('should return available tools', async () => {
      const result = await server.server._requestHandlers.get('tools/list')({});
      expect(result.tools).toBeDefined();
      expect(Array.isArray(result.tools)).toBe(true);
      expect(result.tools.length).toBeGreaterThan(0);
    });
  });

  describe('CallTool', () => {
    it('should handle example_tool', async () => {
      const result = await server.server._requestHandlers.get('tools/call')({
        params: {
          name: 'example_tool',
          arguments: { input: 'test' }
        }
      });
      
      expect(result.content).toBeDefined();
      expect(result.content[0].text).toContain('test');
    });

    it('should throw for unknown tool', async () => {
      await expect(
        server.server._requestHandlers.get('tools/call')({
          params: {
            name: 'unknown_tool',
            arguments: {}
          }
        })
      ).rejects.toThrow('Unknown tool: unknown_tool');
    });
  });
});
`;
  }

  _generateGitignore() {
    return `# Dependencies
node_modules/

# Build output
dist/
build/

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db

# Logs
*.log
npm-debug.log*

# Test coverage
coverage/

# Environment
.env
.env.local
.env.*.local

# MCP-Forge
.mcp-forge/
`;
  }

  _generateNpmignore() {
    return `# Source files
src/
tests/
*.ts
!dist/

# Config
tsconfig.json
jest.config.js
eslint.config.js
mcp-forge.yaml
.github/

# IDE
.vscode/
.idea/

# OS
.DS_Store

# Logs
*.log
`;
  }
}

module.exports = { ForgeCore };