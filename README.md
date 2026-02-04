# Claude Plugins

A monorepo for Claude Code plugins and skills development.

## Overview

This repository contains various plugins and tools designed to enhance Claude Code's capabilities. The first project is **slang-lsp-claude**, a SystemVerilog Language Server Protocol (LSP) integration that brings advanced code intelligence to SystemVerilog development.

## Packages

| Package | Description | Status |
|---------|-------------|--------|
| [@claude-plugins/shared](./packages/shared) | Shared utilities, types, and logging | Stable |
| [@claude-plugins/slang-lsp-claude](./packages/slang-lsp-claude) | SystemVerilog LSP for Claude Code via MCP | Stable |

## Quick Start

### Prerequisites

- Node.js 18 or higher
- pnpm 9 or higher
- slang-server (for SystemVerilog LSP functionality)

### Installation

```bash
# Clone the repository
git clone https://github.com/user/claude-plugins.git
cd claude-plugins

# Install dependencies
pnpm install

# Build all packages
pnpm build
```

### Development

```bash
# Run tests
pnpm test

# Lint code
pnpm lint

# Format code
pnpm format
```

## Project Structure

```
claude-plugins/
├── packages/
│   ├── shared/
│   │   ├── src/
│   │   │   ├── types/         # Shared TypeScript types
│   │   │   ├── logger/        # Logging utilities
│   │   │   └── utils/         # Common utility functions
│   │   └── package.json
│   └── slang-lsp-claude/
│       ├── src/
│       │   ├── index.ts       # Entry point
│       │   ├── server/        # MCP server implementation
│       │   │   └── tools/     # MCP tool handlers
│       │   ├── lsp-client/    # LSP client for slang-server
│       │   └── config/        # Configuration management
│       ├── tests/             # Test suite
│       └── package.json
├── docs/                      # Documentation
├── scripts/                   # Build and utility scripts
└── package.json
```

## Key Features

### slang-lsp-claude

**SystemVerilog LSP for Claude Code**

Provides comprehensive SystemVerilog language support through MCP tools:

- **sv_diagnostics** - Real-time error and warning checking
- **sv_hover** - Symbol information on hover
- **sv_definition** - Navigate to symbol definitions
- **sv_references** - Find all symbol references
- **sv_completion** - Code completion suggestions
- **sv_symbols** - Workspace symbol search

## Documentation

- [Getting Started Guide](./docs/getting-started.md) - Installation and setup instructions
- [Architecture Documentation](./docs/architecture.md) - System design and data flow
- [CLAUDE.md](./CLAUDE.md) - Claude Code configuration and development guidelines

## Development Workflows

### Adding a New Tool

1. Create a new file in `packages/slang-lsp-claude/src/server/tools/`
2. Define the tool with input schema using Zod
3. Implement the tool handler function
4. Export and register the tool in `src/server/index.ts`

Example:
```typescript
// src/server/tools/my-tool.ts
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

const InputSchema = z.object({
  param: z.string().describe('Parameter description'),
});

export function registerMyTool(server: McpServer, lspClient: SlangLSPClient, logger: Logger): void {
  server.tool('my_tool', 'Tool description', InputSchema.shape, async (input) => {
    // Implementation
    return { result: 'value' };
  });
}
```

### Running Tests

```bash
# Run all tests
pnpm test

# Run tests for a specific package
pnpm -C packages/slang-lsp-claude test

# Run tests in watch mode
pnpm test -- --watch

# Run tests with coverage
pnpm test -- --coverage
```

### Code Quality

```bash
# Run ESLint
pnpm lint

# Fix linting issues
pnpm lint -- --fix

# Format code with Prettier
pnpm format
```

## Configuration

### slang-lsp-claude Configuration

Create a `.slang-lsp.json` file in your project root:

```json
{
  "serverPath": "/path/to/slang-server",
  "rootUri": "file:///path/to/workspace",
  "project": {
    "includePaths": ["./include", "./src"],
    "defines": {
      "SYNTHESIS": "1",
      "SIMULATION": "1"
    },
    "sources": ["**/*.sv", "**/*.svh"]
  },
  "lsp": {
    "diagnosticSeverity": "warning",
    "maxCompletionItems": 50
  }
}
```

**Configuration Options:**

- `serverPath` - Path to slang-server binary (defaults to system PATH)
- `rootUri` - Workspace root URI (defaults to current working directory)
- `project.includePaths` - List of include directories for compilation
- `project.defines` - Preprocessor defines as key-value pairs
- `project.sources` - Glob patterns for source files to include
- `lsp.diagnosticSeverity` - Minimum diagnostic level to report
- `lsp.maxCompletionItems` - Maximum completion suggestions

## Contributing

We welcome contributions! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/my-feature`)
3. Make your changes and add tests
4. Run `pnpm lint` and `pnpm format` to ensure code quality
5. Run `pnpm test` to verify tests pass
6. Commit with clear, descriptive messages
7. Push to your fork and submit a pull request

## License

MIT - See LICENSE file for details

## Support

For issues, questions, or feature requests:

1. Check [existing issues](https://github.com/user/claude-plugins/issues)
2. Review [documentation](./docs/)
3. Create a new issue with detailed information

## Related Projects

- [slang](https://github.com/MikePopoloski/slang) - SystemVerilog language tools
- [slang-server](https://hudson-trading.github.io/slang-server/) - SystemVerilog LSP server
- [Claude Code](https://claude.com/claude-code) - Claude's code editor and assistant
