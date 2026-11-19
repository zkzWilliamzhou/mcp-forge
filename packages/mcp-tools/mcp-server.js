/**
 * MCP-Forge MCP Server
 * Model Context Protocol server for MCP plugin ecosystem management
 */

const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { CallToolRequestSchema, ListToolsRequestSchema } = require('@modelcontextprotocol/sdk/types.js');
const { ForgeCore } = require('../forge-core/forge-core');

class MCPForgeMCPServer {
  constructor(options = {}) {
    this.forgeCore = new ForgeCore({ projectPath: options.projectPath || process.cwd() });
    this.server = new Server(
      {
        name: 'mcp-forge',
        version: '1.0.0'
      },
      {
        capabilities: {
          tools: {}
        }
      }
    );

    this._setupTools();
  }

  _setupTools() {
    // List available tools
    this.server.setRequestHandler(ListToolsRequestSchema, async () => ({
      tools: [
        // Plugin creation
        {
          name: 'forge_create_plugin',
          description: 'Create a new MCP plugin project',
          inputSchema: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Plugin name' },
              type: { type: 'string', enum: ['server', 'client', 'both'], default: 'server' },
              language: { type: 'string', enum: ['typescript', 'javascript', 'python'], default: 'typescript' }
            },
            required: ['name']
          }
        },
        // Testing
        {
          name: 'forge_run_tests',
          description: 'Run MCP plugin tests',
          inputSchema: {
            type: 'object',
            properties: {
              watch: { type: 'boolean', default: false },
              coverage: { type: 'boolean', default: false }
            }
          }
        },
        // Building
        {
          name: 'forge_build',
          description: 'Build MCP plugin for distribution',
          inputSchema: {
            type: 'object',
            properties: {
              target: { type: 'string', enum: ['npm', 'docker', 'binary'], default: 'npm' }
            }
          }
        },
        // Publishing
        {
          name: 'forge_publish',
          description: 'Publish MCP plugin to registry',
          inputSchema: {
            type: 'object',
            properties: {
              registry: { type: 'string', description: 'Registry URL' },
              token: { type: 'string', description: 'Auth token' }
            }
          }
        },
        // Installing
        {
          name: 'forge_install',
          description: 'Install MCP plugin from registry',
          inputSchema: {
            type: 'object',
            properties: {
              name: { type: 'string', description: 'Plugin name' },
              version: { type: 'string', description: 'Version to install' }
            },
            required: ['name']
          }
        },
        // Security scan
        {
          name: 'forge_scan',
          description: 'Security scan for MCP plugin',
          inputSchema: {
            type: 'object',
            properties: {
              fix: { type: 'boolean', default: false }
            }
          }
        },
        // Registry management
        {
          name: 'forge_add_registry',
          description: 'Add a plugin registry',
          inputSchema: {
            type: 'object',
            properties: {
              url: { type: 'string', description: 'Registry URL' }
            },
            required: ['url']
          }
        },
        {
          name: 'forge_list_registries',
          description: 'List all configured registries',
          inputSchema: { type: 'object', properties: {} }
        },
        {
          name: 'forge_search',
          description: 'Search for plugins in registry',
          inputSchema: {
            type: 'object',
            properties: {
              query: { type: 'string', description: 'Search query' }
            },
            required: ['query']
          }
        }
      ]
    }));

    // Handle tool calls
    this.server.setRequestHandler(CallToolRequestSchema, async (request) => {
      const { name, arguments: args } = request.params;

      try {
        await this.forgeCore.initialize();

        switch (name) {
          case 'forge_create_plugin': {
            await this.forgeCore.createPlugin(args.name, {
              type: args.type,
              language: args.language
            });
            return { content: [{ type: 'text', text: `MCP plugin "${args.name}" created successfully` }] };
          }

          case 'forge_run_tests': {
            await this.forgeCore.runTests({
              watch: args.watch,
              coverage: args.coverage
            });
            return { content: [{ type: 'text', text: 'Tests completed' }] };
          }

          case 'forge_build': {
            await this.forgeCore.build(args.target || 'npm');
            return { content: [{ type: 'text', text: `Build completed for target: ${args.target || 'npm'}` }] };
          }

          case 'forge_publish': {
            await this.forgeCore.publish({
              registry: args.registry,
              token: args.token
            });
            return { content: [{ type: 'text', text: 'Plugin published successfully' }] };
          }

          case 'forge_install': {
            await this.forgeCore.install(args.name, args.version);
            return { content: [{ type: 'text', text: `Plugin "${args.name}" installed` }] };
          }

          case 'forge_scan': {
            const results = await this.forgeCore.scan(args.fix || false);
            return { content: [{ type: 'text', text: JSON.stringify(results, null, 2) }] };
          }

          case 'forge_add_registry': {
            await this.forgeCore.addRegistry(args.url);
            return { content: [{ type: 'text', text: `Registry added: ${args.url}` }] };
          }

          case 'forge_list_registries': {
            const registries = await this.forgeCore.listRegistries();
            return { content: [{ type: 'text', text: JSON.stringify(registries, null, 2) }] };
          }

          case 'forge_search': {
            const results = await this.forgeCore.searchRegistry(args.query);
            return { content: [{ type: 'text', text: JSON.stringify(results, null, 2) }] };
          }

          default:
            throw new Error(`Unknown tool: ${name}`);
        }
      } catch (error) {
        return {
          content: [{ type: 'text', text: `Error: ${error.message}` }],
          isError: true
        };
      }
    });
  }

  async start() {
    await this.forgeCore.initialize();

    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    console.error('🔨 MCP-Forge MCP Server started');
  }
}

async function startMCPServer(port = 3032, dev = false) {
  const server = new MCPForgeMCPServer({ projectPath: process.cwd() });
  await server.start();
}

module.exports = { MCPForgeMCPServer, startMCPServer };
