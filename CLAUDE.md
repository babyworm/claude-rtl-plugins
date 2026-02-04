# Claude Code Instructions

This is the claude-plugins monorepo for developing Claude Code plugins and MCP servers. The project provides a scalable foundation for building SystemVerilog language tools and other Claude Code integrations.

## SystemVerilog LSP Setup (For Claude)

> **이 섹션은 Claude가 SystemVerilog 프로젝트에서 LSP 기능을 활용할 수 있도록 자동 설치를 안내합니다.**

### 사용자가 "SystemVerilog LSP 설치해줘"라고 요청하면:

1. **먼저 설치 여부 확인:**
   ```bash
   which verible-verilog-ls || which slang-server || which svls
   ```

2. **설치되어 있지 않으면 Verible 설치 (권장):**
   ```bash
   # 설치 스크립트 실행
   ./scripts/install-lsp.sh verible

   # 또는 수동 설치 (GitHub에서 binary 다운로드)
   # https://github.com/chipsalliance/verible/releases 에서 플랫폼에 맞는 파일 다운로드
   ```

3. **Claude Code에 MCP 서버 등록 (선택):**
   - `~/.claude/settings.json` 또는 프로젝트의 `.claude/settings.json`에 추가:
   ```json
   {
     "mcpServers": {
       "slang-lsp": {
         "command": "node",
         "args": ["<project-root>/packages/slang-lsp-claude/dist/index.js"]
       }
     }
   }
   ```

4. **상세 설치 가이드:** [`README.md`](./README.md)의 "📦 빠른 시작" 섹션 참조

### LSP 서버 선택 기준:
| 서버 | 언제 선택 |
|------|----------|
| **Verible** | 빠른 설치 필요, 대부분의 경우 (binary 다운로드) |
| **slang-server** | IEEE 1800-2017 완전 준수 필요 (소스 빌드, CMake 필요) |
| **svls** | Rust toolchain이 이미 설치된 경우 |

---

## Project Overview

The monorepo consists of two main packages:

1. **@claude-plugins/shared** - Shared TypeScript utilities, types, and logging infrastructure
2. **@claude-plugins/slang-lsp-claude** - SystemVerilog LSP integration via MCP protocol

### Key Technologies

- **TypeScript** - Strict type checking for reliability
- **ESM Modules** - Modern JavaScript module system with `.js` extensions for imports
- **Zod** - Runtime schema validation for configuration
- **MCP (Model Context Protocol)** - Integration layer for Claude Code
- **LSP (Language Server Protocol)** - Standard for language intelligence features
- **Vitest** - Fast unit and integration testing

## Development Workflow

### Getting Started

```bash
# Install all dependencies
pnpm install

# Build all packages
pnpm build

# Run tests
pnpm test

# Run in watch mode
pnpm test -- --watch

# Lint code
pnpm lint

# Format code
pnpm format
```

### Project Commands Reference

| Command | Description | Scope |
|---------|-------------|-------|
| `pnpm install` | Install dependencies | All packages |
| `pnpm build` | Build all packages | All packages |
| `pnpm test` | Run test suite | All packages |
| `pnpm lint` | Run ESLint | All packages |
| `pnpm format` | Run Prettier | All packages |
| `pnpm clean` | Remove build artifacts | All packages |
| `pnpm -C packages/PKG build` | Build specific package | Single package |

### Building the Project

The project uses **tsup** for bundling TypeScript:

```bash
# Build all packages
pnpm build

# Build with source maps
pnpm -C packages/slang-lsp-claude build

# Output files
# - dist/index.js (ESM bundle)
# - dist/index.d.ts (TypeScript declarations)
```

## Key Patterns & Conventions

### Directory Structure

```
packages/
├── shared/
│   ├── src/
│   │   ├── types/
│   │   │   └── index.ts        # LSP types, diagnostics, symbols, etc.
│   │   ├── logger/
│   │   │   └── index.ts        # Logger factory and utilities
│   │   ├── utils/
│   │   │   └── index.ts        # URI conversions, helpers
│   │   └── index.ts            # Barrel exports
│   └── package.json
└── slang-lsp-claude/
    ├── src/
    │   ├── index.ts            # Entry point (#!/usr/bin/env node)
    │   ├── server/
    │   │   ├── index.ts        # SlangMCPServer class, main()
    │   │   └── tools/          # MCP tool implementations
    │   │       ├── diagnostics.ts
    │   │       ├── hover.ts
    │   │       ├── definition.ts
    │   │       ├── references.ts
    │   │       ├── completion.ts
    │   │       ├── symbols.ts
    │   │       └── index.ts
    │   ├── lsp-client/
    │   │   ├── index.ts        # SlangLSPClient class
    │   │   ├── client.ts       # LSP client implementation
    │   │   ├── process.ts      # Process management
    │   │   └── protocol.ts     # LSP type definitions
    │   └── config/
    │       ├── index.ts        # Config barrel export
    │       ├── schema.ts       # Zod schemas
    │       └── loader.ts       # Config file loading
    ├── tests/
    │   ├── unit/               # Unit tests
    │   │   ├── logger.test.ts
    │   │   ├── config.test.ts
    │   │   └── utils.test.ts
    │   └── fixtures/           # Test data files
    └── package.json
```

### MCP Server Development

MCP servers in this repo follow strict conventions:

#### 1. Tool Registration Pattern

```typescript
// src/server/tools/my-tool.ts
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { Logger } from '@claude-plugins/shared';

const InputSchema = z.object({
  param: z.string().describe('Parameter description'),
});

type Input = z.infer<typeof InputSchema>;

interface Output {
  result: string;
}

export function registerMyTool(
  server: McpServer,
  lspClient: SlangLSPClient,
  logger: Logger
): void {
  server.tool(
    'my_tool',
    'Tool description',
    InputSchema.shape,
    async (input: Input): Promise<Output> => {
      logger.info('Tool called with:', input);
      try {
        // Implementation
        return { result: 'value' };
      } catch (error) {
        logger.error('Tool error:', error);
        throw error;
      }
    }
  );
}
```

#### 2. Tool Registration in Server

```typescript
// src/server/index.ts
private registerTools(): void {
  registerDiagnosticsTool(this.server, this.lspClient, this.logger);
  registerHoverTool(this.server, this.lspClient, this.logger);
  // ... other tools
}
```

#### 3. Configuration with Zod

```typescript
// src/config/schema.ts
import { z } from 'zod';

export const ConfigSchema = z.object({
  serverPath: z.string().optional().describe('Path to slang-server'),
  rootUri: z.string().optional().describe('Workspace root'),
  project: z.object({
    includePaths: z.array(z.string()).optional(),
    defines: z.record(z.string()).optional(),
  }).optional(),
});

export type Config = z.infer<typeof ConfigSchema>;
```

### TypeScript Configuration

**Key Settings:**

```json
{
  "compilerOptions": {
    "module": "esnext",
    "target": "ES2020",
    "moduleResolution": "bundler",
    "strict": true,
    "skipLibCheck": true,
    "esModuleInterop": true,
    "allowSyntheticDefaultImports": true
  }
}
```

**Import Rules:**

- Always use `.js` extensions for ESM imports (required for type checking)
- Example: `import { foo } from './utils.js'` (not `'./utils'`)
- This is ESM best practice and required by TypeScript with `--moduleResolution bundler`

### Testing

**Test Structure:**

```typescript
// tests/unit/my-feature.test.ts
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { MyFeature } from '../../src/my-feature.js';

describe('MyFeature', () => {
  let feature: MyFeature;

  beforeEach(() => {
    feature = new MyFeature();
  });

  afterEach(() => {
    feature.cleanup?.();
  });

  it('should work correctly', () => {
    const result = feature.doSomething();
    expect(result).toBe(expectedValue);
  });

  it('should handle errors', () => {
    expect(() => feature.throwsError()).toThrow(Error);
  });
});
```

**Test Commands:**

```bash
# Run all tests
pnpm test

# Run tests in watch mode
pnpm test -- --watch

# Run specific test file
pnpm test -- tests/unit/config.test.ts

# Run with coverage
pnpm test -- --coverage

# Run for a specific package
pnpm -C packages/slang-lsp-claude test
```

### Error Handling

**Logging Pattern:**

```typescript
import { createLogger, type Logger } from '@claude-plugins/shared';

class MyService {
  private logger: Logger;

  constructor() {
    this.logger = createLogger('MyService', 'info');
  }

  async doWork(): Promise<void> {
    try {
      this.logger.info('Starting work');
      // work
      this.logger.debug('Work details');
    } catch (error) {
      this.logger.error('Work failed:', error);
      throw error;
    }
  }
}
```

## Configuration Files

### .slang-lsp.json

Project-specific configuration for the SystemVerilog LSP:

```json
{
  "serverPath": "/usr/local/bin/slang-server",
  "rootUri": "file:///path/to/project",
  "project": {
    "includePaths": ["./include", "./rtl"],
    "defines": {
      "SYNTHESIS": "1",
      "FPGA": "ALTERA"
    },
    "sources": ["rtl/**/*.sv", "rtl/**/*.svh"]
  },
  "lsp": {
    "diagnosticSeverity": "warning",
    "maxCompletionItems": 100
  }
}
```

**Configuration Loading Order:**

1. Command-line environment variables
2. `.slang-lsp.json` in project root
3. Default values

### .mcp.json

MCP server metadata and configuration:

```json
{
  "name": "slang-lsp-claude",
  "version": "0.0.1",
  "description": "SystemVerilog LSP for Claude Code",
  "type": "stdio"
}
```

## LSP Client Architecture

The LSP client manages communication with slang-server:

```
Claude Code
    ↓
MCP Server (slang-lsp-claude)
    ↓
LSP Client (SlangLSPClient)
    ↓
slang-server (C++ binary, stdio transport)
```

### Process Management

The `SlangServerProcess` class handles:

- Process lifecycle (start, stop)
- Message routing (send/receive)
- Error handling and recovery
- stdio communication

### Message Protocol

```typescript
// Request
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "textDocument/hover",
  "params": { ... }
}

// Response
{
  "jsonrpc": "2.0",
  "id": 1,
  "result": { ... }
}

// Notification
{
  "jsonrpc": "2.0",
  "method": "textDocument/publishDiagnostics",
  "params": { ... }
}
```

## Debugging

### Enable Debug Logging

Set environment variable before running:

```bash
# Very verbose logging
DEBUG=* pnpm build

# LSP client logging only
DEBUG=SlangLSPClient* pnpm test
```

### Debugging Tools

**VS Code Debugger:**

```json
{
  "version": "0.2.0",
  "configurations": [
    {
      "type": "node",
      "request": "launch",
      "name": "Debug Tests",
      "runtimeExecutable": "pnpm",
      "runtimeArgs": ["test", "--run", "--inspect-brk"],
      "console": "integratedTerminal",
      "internalConsoleOptions": "neverOpen"
    }
  ]
}
```

## CI/CD Integration

The project uses GitHub Actions for:

- **Linting** - ESLint code quality checks
- **Testing** - Vitest test suite execution
- **Building** - TypeScript compilation and bundling

Configuration files:

- `.github/workflows/test.yml` - Test and lint on push/PR
- `.github/workflows/build.yml` - Build artifacts for releases

## Package Publishing

To publish packages to npm:

```bash
# Update version
pnpm version patch  # or minor, major

# Build
pnpm build

# Publish (requires npm authentication)
pnpm publish -r
```

**Access Control:**

- Scoped packages: `@claude-plugins/*` are published to npm
- Publishing requires org ownership and npm token

## Performance Considerations

### LSP Client Optimization

1. **Caching** - Diagnostic results cached locally
2. **Timeout Handling** - 30-second timeout for LSP requests
3. **Process Pooling** - Single shared slang-server instance
4. **Error Recovery** - Graceful degradation if LSP fails

### Code Splitting

- Tools kept in separate files for better organization
- Each tool is ~100-200 lines of focused code
- Exports via index.ts barrel pattern

## Troubleshooting

### Common Issues

**Issue: "slang-server not found"**

Solution:
```bash
# Ensure slang-server is installed
which slang-server

# Or specify path in .slang-lsp.json
{
  "serverPath": "/path/to/slang-server"
}
```

**Issue: "LSP client initialization timeout"**

Solution:
- Check slang-server is running correctly
- Verify rootUri is valid
- Review LSP client logs with `DEBUG=SlangLSPClient*`

**Issue: "Type errors on import"**

Solution:
- Ensure `.js` extensions on all imports
- Run `pnpm build` to generate `.d.ts` files
- Check `tsconfig.json` moduleResolution

## Related Documentation

- [README.md](./README.md) - Project overview and features
- [docs/getting-started.md](./docs/getting-started.md) - Installation and usage
- [docs/architecture.md](./docs/architecture.md) - System design and data flow
- [LSP Specification](https://microsoft.github.io/language-server-protocol/) - Official LSP docs
- [slang Documentation](https://github.com/MikePopoloski/slang) - SystemVerilog analysis
- [MCP Documentation](https://modelcontextprotocol.io/) - Model Context Protocol

## Adding New Features

### Adding a New Tool

1. Create `src/server/tools/my-tool.ts`
2. Implement tool handler with Zod schema
3. Export from `src/server/tools/index.ts`
4. Register in `src/server/index.ts`
5. Add tests in `tests/unit/my-tool.test.ts`
6. Document in README.md

### Adding a Shared Utility

1. Create `packages/shared/src/utils/my-utility.ts`
2. Export from `packages/shared/src/utils/index.ts`
3. Add tests in `packages/shared/tests/my-utility.test.ts`
4. Import in other packages: `import { myUtility } from '@claude-plugins/shared'`

## Git Workflow

```bash
# Create feature branch
git checkout -b feature/my-feature

# Make changes and test
pnpm test
pnpm lint --fix

# Commit with semantic commit messages
git commit -m "feat: add new tool

- Tool implementation
- Test coverage
- Documentation"

# Push and create PR
git push origin feature/my-feature
```

**Commit Message Convention:**

- `feat:` - New feature
- `fix:` - Bug fix
- `docs:` - Documentation
- `test:` - Test updates
- `refactor:` - Code refactoring
- `perf:` - Performance improvement
- `chore:` - Build, dependencies, configuration

## Release Process

1. Update version in package.json files
2. Update CHANGELOG.md
3. Run `pnpm build` and `pnpm test`
4. Tag release: `git tag v0.1.0`
5. Push tags: `git push --tags`
6. Publish to npm: `pnpm publish -r`
7. Create GitHub release with changelog

## Support & Questions

For questions or issues:

1. Check existing documentation in `docs/`
2. Review TypeScript types for API contracts
3. Check test files for usage examples
4. Search GitHub issues
5. Create new issue with details
