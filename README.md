# MCP-Forge - MCP Plugin Ecosystem Builder

> **Install note (2026-12-03):** the unscoped name on the public registry belongs to a different project. This repository is not published there. Source version is 1.0.0. Use the GitHub install command below until the scoped package `@zkzwilliamzhou/mcp-forge` is released.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Complete MCP plugin development, testing, and deployment platform to accelerate MCP ecosystem growth.

## 🚀 Core Value

- **MCP-Studio**: Visual MCP plugin development IDE
- **Live-Test**: Real-time MCP server testing environment
- **PluginHub**: MCP plugin center, similar to NPM but designed specifically for MCP
- **SafeCheck**: Dependency security validation for AI assistant introductions

## 📦 Installation

```bash
npm install -g github:zkzWilliamzhou/mcp-forge
```

## 🔧 Usage Examples

```bash
# Create a new MCP plugin
mcp-forge init my-plugin --type server --language typescript

# Start development environment
mcp-forge dev --studio

# Run tests
mcp-forge test --coverage

# Build for distribution
mcp-forge build --target npm

# Publish to registry
mcp-forge publish

# Install a plugin
mcp-forge install plugin-name

# Security scan
mcp-forge scan --fix
```

## 📋 CLI Commands

| Command | Description |
|---------|-------------|
| `init <name>` | Initialize a new MCP plugin project |
| `dev` | Start development server with live reload |
| `test` | Run MCP plugin tests |
| `build` | Build MCP plugin for distribution |
| `publish` | Publish MCP plugin to registry |
| `install <name>` | Install MCP plugin from registry |
| `scan` | Security scan for MCP plugin |
| `studio` | Launch MCP Studio - Visual MCP plugin IDE |
| `registry` | Manage plugin registry |

## 🔌 MCP Integration

Add to your Cursor/Claude Code/Windsurf MCP configuration:

```json
{
  "mcpServers": {
    "mcp-forge": {
      "command": "npx",
      "args": ["-y", "mcp-forge"],
      "env": {}
    }
  }
}
```

## 🛡️ Security

- No hardcoded secrets or API keys
- Uses stdio transport for MCP (no external HTTP endpoints)
- MIT License (permissive)
- `npm audit fix` integration for vulnerability remediation
- Dangerous script detection (preinstall, postinstall, install)

## 📜 License

MIT License

## 🗺️ Roadmap

- [ ] PluginHub registry with search and discovery
- [ ] Visual MCP Studio GUI for no-code plugin creation
- [ ] Live-reload development environment
- [ ] Automated security scanning and patching
- [ ] Multi-registry support (npm, GitHub Packages, custom)
- [ ] CI/CD pipeline templates for MCP plugins