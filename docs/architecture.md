# Architecture Documentation

This document describes the system architecture, component interactions, and data flow of the claude-plugins project, specifically the slang-lsp-claude MCP server.

## System Overview

The slang-lsp-claude system provides SystemVerilog language intelligence to Claude Code through a chain of integrations:

```
┌─────────────────────────────────────────────────────────────┐
│                      Claude Code IDE                         │
│  - Code editor                                               │
│  - Language integration layer                                │
│  - MCP client for tool invocation                            │
└────────────────────────────┬────────────────────────────────┘
                             │
                    stdio (JSON-RPC 2.0)
                             │
┌────────────────────────────▼────────────────────────────────┐
│              slang-lsp-claude (MCP Server)                   │
│  ┌──────────────────────────────────────────────────────┐  │
│  │             SlangMCPServer                            │  │
│  │  - MCP protocol implementation                        │  │
│  │  - Tool registration and dispatch                     │  │
│  │  - Error handling and logging                         │  │
│  └──────────────────────────┬───────────────────────────┘  │
│  ┌──────────────────────────▼───────────────────────────┐  │
│  │             MCP Tools (src/server/tools/)             │  │
│  │  - sv_diagnostics      - sv_completion               │  │
│  │  - sv_definition       - sv_references               │  │
│  │  - sv_hover            - sv_symbols                  │  │
│  └──────────────────────────┬───────────────────────────┘  │
│  ┌──────────────────────────▼───────────────────────────┐  │
│  │           SlangLSPClient (LSP Implementation)         │  │
│  │  - LSP protocol handling                              │  │
│  │  - Message routing (request/response/notification)   │  │
│  │  - Caching (diagnostics, symbols)                     │  │
│  │  - Event management                                   │  │
│  └──────────────────────────┬───────────────────────────┘  │
│  ┌──────────────────────────▼───────────────────────────┐  │
│  │         SlangServerProcess (Process Manager)          │  │
│  │  - Process lifecycle (spawn, monitor, cleanup)        │  │
│  │  - stdio communication with slang-server              │  │
│  │  - Error detection and recovery                       │  │
│  └──────────────────────────┬───────────────────────────┘  │
└────────────────────────────┼────────────────────────────────┘
                             │
                    stdio (LSP messages)
                             │
┌────────────────────────────▼────────────────────────────────┐
│                    slang-server                              │
│  - SystemVerilog compiler and analyzer                       │
│  - C++ implementation                                        │
│  - LSP protocol over stdio                                   │
│  - File parsing and symbol resolution                        │
└─────────────────────────────────────────────────────────────┘
```

## Component Architecture

### 1. MCP Server Layer (`src/server/`)

**Purpose:** Bridge between Claude Code and SystemVerilog language features

**Key Classes:**

```typescript
class SlangMCPServer {
  - server: McpServer                    // MCP protocol handler
  - lspClient: SlangLSPClient           // LSP interface
  - config: Config                       // Configuration management
  - logger: Logger                       // Logging utility
}
```

**Responsibilities:**

- Initialize MCP server with stdio transport
- Register all available tools
- Manage tool lifecycle and error handling
- Coordinate between MCP requests and LSP operations

**Tool Registration Pattern:**

Each tool follows a consistent registration pattern:

```typescript
server.tool(
  'tool_name',
  'Tool description',
  InputSchema.shape,
  async (input) => {
    // Input validation already done by MCP SDK
    // Call LSP client with validated input
    // Format and return results
  }
);
```

### 2. MCP Tools (`src/server/tools/`)

**Six Core Tools:**

#### sv_diagnostics
- **Input:** File URI and optional content
- **Output:** Array of diagnostics with severity and position
- **Purpose:** Get all compilation errors, warnings, and info messages
- **Flow:** Content → LSP didOpen → Cache retrieval → Format output

#### sv_hover
- **Input:** File URI, line, character position
- **Output:** Hover information (type, documentation, location)
- **Purpose:** Show symbol information on hover
- **Flow:** Position → LSP hover request → Format response

#### sv_definition
- **Input:** File URI, line, character position
- **Output:** Array of definition locations (file, line, character)
- **Purpose:** Navigate to symbol declaration
- **Flow:** Position → LSP definition request → Normalize paths

#### sv_references
- **Input:** File URI, line, character, include declaration flag
- **Output:** Array of reference locations
- **Purpose:** Find all uses of a symbol
- **Flow:** Position → LSP references request → Collect results

#### sv_completion
- **Input:** File URI, line, character, optional prefix
- **Output:** Array of completion items with documentation
- **Purpose:** Provide code completion suggestions
- **Flow:** Position → LSP completion → Filter by prefix → Format results

#### sv_symbols
- **Input:** Query string (optional), limit (optional)
- **Output:** Array of matching symbols with location and kind
- **Purpose:** Search workspace for symbols by name
- **Flow:** Query → LSP workspace/symbol → Filter and limit results

### 3. LSP Client Layer (`src/lsp-client/`)

**Purpose:** Manage LSP protocol communication with slang-server

**Key Classes:**

```typescript
class SlangLSPClient extends EventEmitter {
  - serverProcess: SlangServerProcess    // Process management
  - pendingRequests: Map<id, Promise>    // Request tracking
  - diagnosticsCache: Map<uri, Diag[]>   // Cached diagnostics
  - openDocuments: Map<uri, version>     // Document tracking
  - initialized: boolean                 // LSP state
}
```

**Message Flow:**

```
Request Flow:
┌──────────────┐
│ MCP Tool     │
└──────┬───────┘
       │ async call
       ▼
┌──────────────────────┐
│ LSP Client Method    │ (hover, definition, etc.)
│ - Allocate ID        │
│ - Format LSP request │
│ - Register promise   │
└──────┬───────────────┘
       │ send()
       ▼
┌──────────────────────┐
│ Process (stdio)      │
│ - Serialize JSON     │
│ - Write to stdin     │
└──────┬───────────────┘
       │ JSON-RPC message
       ▼
┌──────────────────────┐
│ slang-server         │
│ - Parse request      │
│ - Compute result     │
│ - Send response      │
└──────┬───────────────┘
       │ stdout
       ▼
┌──────────────────────┐
│ handleMessage()      │
│ - Parse response     │
│ - Match with ID      │
│ - Resolve promise    │
└──────┬───────────────┘
       │ resolve
       ▼
┌──────────────────────┐
│ MCP Tool Handler     │
│ - Format output      │
│ - Return to Claude   │
└──────────────────────┘
```

**Event System:**

```typescript
LSP Client Events:
- 'initialized'    // LSP initialized successfully
- 'diagnostics'    // Diagnostics published
- 'error'          // Error occurred
- 'shutdown'       // Server shutting down
```

**Diagnostic Caching:**

The LSP client maintains a cache of the latest diagnostics for each file:

```typescript
private diagnosticsCache: Map<string, Diagnostic[]>

// Updated on textDocument/publishDiagnostics notification
// Accessed by sv_diagnostics tool
// Never requires re-querying from slang-server
```

### 4. Process Manager (`src/lsp-client/process.ts`)

**Purpose:** Handle slang-server process lifecycle and communication

**Key Class:**

```typescript
class SlangServerProcess extends EventEmitter {
  - childProcess: ChildProcess            // Node child process
  - messageBuffer: Buffer                 // Partial message buffer
  - logger: Logger                        // Logging
}
```

**Lifecycle:**

```
start()
  ├─ Spawn slang-server process
  ├─ Setup stdin/stdout handlers
  ├─ Return promise (resolves when ready)
  └─ Emit 'started' event

stop()
  ├─ Send SIGTERM to process
  ├─ Wait for graceful shutdown
  ├─ Force SIGKILL if needed
  ├─ Cleanup streams
  └─ Emit 'stopped' event

Error Handling
  ├─ Capture stderr for errors
  ├─ Detect unexpected exit
  ├─ Emit 'error' event
  └─ Allow recovery
```

**Message Protocol:**

```
Received data → Buffer accumulation
                    ↓
            [Complete JSON message?]
                    ↓
           Parse and emit 'message'
                    ↓
           Continue reading
```

### 5. Configuration Layer (`src/config/`)

**Purpose:** Load and validate configuration from files and environment

**Architecture:**

```
config/
├── schema.ts        # Zod schemas for validation
├── loader.ts        # Configuration file loader
└── index.ts         # Barrel export
```

**Configuration Sources (Priority Order):**

```
1. Environment Variables (highest priority)
   - SLANG_SERVER_PATH
   - SLANG_ROOT_URI
   - etc.

2. .slang-lsp.json file
   - Located in project root
   - JSON format
   - Merged with defaults

3. Built-in Defaults (lowest priority)
   - serverPath: 'slang-server' (use system PATH)
   - rootUri: current working directory
   - empty project config
```

**Schema:**

```typescript
ConfigSchema = z.object({
  serverPath: z.string().optional(),
  rootUri: z.string().optional(),
  project: z.object({
    includePaths: z.array(z.string()).optional(),
    defines: z.record(z.string()).optional(),
    sources: z.array(z.string()).optional(),
    libraries: z.array(z.string()).optional(),
  }).optional(),
  lsp: z.object({
    diagnosticSeverity: z.enum(['error', 'warning', 'info', 'hint']).optional(),
    maxCompletionItems: z.number().positive().optional(),
  }).optional(),
})
```

### 6. Shared Library (`packages/shared/`)

**Purpose:** Provide common types, logging, and utilities

**Components:**

#### Types (`types/index.ts`)

LSP protocol types and definitions:

```typescript
// LSP Core Types
- Position { line, character }
- Location { uri, range }
- Range { start, end }
- Diagnostic { range, severity, message, ... }
- CompletionItem { label, detail, documentation, ... }
- SymbolInformation { name, kind, location, ... }
- Hover { contents, range }

// Protocol Message Types
- LSPRequest { jsonrpc, id, method, params }
- LSPResponse { jsonrpc, id, result, error }
- LSPNotification { jsonrpc, method, params }
```

#### Logger (`logger/index.ts`)

Simple logging utility:

```typescript
function createLogger(name: string, level: LogLevel): Logger

interface Logger {
  info(message: string, ...args: any[]): void
  debug(message: string, ...args: any[]): void
  warn(message: string, ...args: any[]): void
  error(message: string, ...args: any[]): void
}
```

#### Utils (`utils/index.ts`)

Helper functions:

```typescript
// Path/URI conversion
pathToUri(path: string): string       // Convert filesystem path to file:// URI
uriToPath(uri: string): string        // Convert file:// URI to filesystem path
```

## Data Flow Examples

### Example 1: Get Diagnostics

```
User Request:
"Check this SystemVerilog file for errors"
    ↓
Claude Code MCP Tool Call:
  sv_diagnostics({
    uri: "file:///path/to/file.sv",
    content: "module test; endmodule"
  })
    ↓
MCP Tool Handler (registerDiagnosticsTool):
  1. Normalize URI
  2. If content provided, call lspClient.openDocument()
  3. Wait 500ms for diagnostics
  4. Call lspClient.getDiagnostics(uri)
  5. Format diagnostics with summary counts
    ↓
LSP Client:
  - getDiagnostics() returns cached diagnostics
  - Cache updated by textDocument/publishDiagnostics notification
    ↓
Format Output:
  {
    uri: "file:///path/to/file.sv",
    diagnostics: [
      {
        range: { start: {line: 0, char: 0}, end: {...} },
        severity: "error",
        message: "Module body expected"
      }
    ],
    summary: { total: 1, errors: 1, warnings: 0, ... }
  }
    ↓
Claude Code Response:
"Found 1 error in file:
 - Line 1: Module body expected"
```

### Example 2: Navigate to Definition

```
User Request:
"Show me the definition of 'my_signal'"
    ↓
Claude Code MCP Tool Call:
  sv_definition({
    uri: "file:///path/to/file.sv",
    position: { line: 24, character: 15 }
  })
    ↓
MCP Tool Handler:
  1. Validate input
  2. Create LSP TextDocumentPositionParams
  3. Call lspClient.definition(uri, position)
    ↓
LSP Client:
  1. Allocate request ID (e.g., 42)
  2. Create LSP request:
     {
       jsonrpc: "2.0",
       id: 42,
       method: "textDocument/definition",
       params: {
         textDocument: { uri: "..." },
         position: { line: 24, character: 15 }
       }
     }
  3. Register promise for ID 42
  4. Send via process.send()
    ↓
Process Manager:
  - Serialize to JSON
  - Write to slang-server stdin
    ↓
slang-server (external):
  - Parse request
  - Find symbol at position
  - Compute definition location
  - Send response back
    ↓
Process Manager:
  - Read stdout
  - Parse JSON response
  - Emit 'message' event with response
    ↓
LSP Client handleMessage():
  1. Extract ID 42 from response
  2. Find pending promise
  3. Resolve with result (Location or Location[])
  4. Delete from pending map
    ↓
Definition Result:
  [
    {
      uri: "file:///path/to/declarations.sv",
      range: {
        start: { line: 10, character: 0 },
        end: { line: 10, character: 10 }
      }
    }
  ]
    ↓
Format and Return:
  "Definition found at:
   /path/to/declarations.sv:11:1
   in module my_module"
```

### Example 3: Real-time Diagnostics Flow

```
Initial State:
- User has file.sv open in editor
- File has syntax errors
    ↓
Initialization:
1. SlangMCPServer.start()
2. SlangLSPClient.start()
3. Send LSP initialize request
4. Send LSP initialized notification
5. Register all tools
    ↓
File Opened in Editor:
Claude Code calls:
  sv_diagnostics({ uri: "file.sv", content: "..." })
    ↓
LSP Client:
1. openDocument("file.sv", content)
2. Send textDocument/didOpen notification
3. Wait 500ms for diagnostics
    ↓
slang-server (background):
1. Parse file
2. Detect errors
3. Send textDocument/publishDiagnostics notification
    ↓
LSP Client:
1. Receive textDocument/publishDiagnostics notification
2. Update diagnosticsCache[uri] = diagnostics
3. Emit 'diagnostics' event
    ↓
MCP Tool:
1. Call getDiagnostics(uri)
2. Return cached diagnostics
3. Send results to Claude Code
    ↓
User sees:
"Found 2 errors:
 - Line 5: Unexpected token
 - Line 12: Module body expected"
```

## Key Design Decisions

### 1. Single slang-server Process

**Decision:** Share a single slang-server instance across all tools

**Rationale:**
- Reduces resource usage (fewer processes)
- Maintains unified compilation context
- Simpler state management
- Faster successive requests (caching)

**Trade-off:**
- Single point of failure (mitigation: error recovery)
- One request at a time (LSP handles queuing)

### 2. Diagnostic Caching

**Decision:** Cache diagnostics locally instead of requesting on each call

**Rationale:**
- Reduces latency for tool calls
- Matches editor behavior (diagnostics updated asynchronously)
- Prevents request storms

**Implementation:**
```typescript
// Updated by textDocument/publishDiagnostics notification
diagnosticsCache.set(uri, diagnostics);

// Accessed by getDiagnostics()
getDiagnostics(uri): Diagnostic[] {
  return diagnosticsCache.get(uri) || [];
}
```

### 3. Timeout Handling

**Decision:** 30-second timeout for LSP requests

**Rationale:**
- Prevents hanging on slow slang-server operations
- Allows graceful degradation
- Matches typical IDE timeout behavior

**Implementation:**
```typescript
setTimeout(() => {
  if (pendingRequests.has(id)) {
    pendingRequests.delete(id);
    reject(new Error(`Request timeout: ${method}`));
  }
}, 30000);
```

### 4. stdio Communication

**Decision:** Use stdio (stdin/stdout) for LSP communication

**Rationale:**
- Standard for language servers
- No port conflicts
- Secure (no network exposure)
- Works in containers/remote environments

### 5. Zod for Configuration

**Decision:** Runtime validation with Zod schemas

**Rationale:**
- Catches configuration errors early
- Type-safe configuration access
- Clear error messages to users
- No additional dependencies (already used in MCP SDK)

## Error Handling Strategy

### Tier 1: LSP Client Errors

```typescript
try {
  await lspClient.hover(uri, position);
} catch (error) {
  logger.error('LSP hover failed:', error);
  // Return graceful error to user
  return { error: 'Could not retrieve hover information' };
}
```

### Tier 2: Process Errors

```typescript
serverProcess.on('error', (error) => {
  logger.error('Process error:', error);
  // Attempt recovery or graceful shutdown
  lspClient.emit('error', error);
});
```

### Tier 3: Tool Errors

```typescript
server.tool('sv_definitions', schema, async (input) => {
  try {
    // tool implementation
  } catch (error) {
    logger.error('Tool error:', error);
    throw error; // MCP SDK handles and returns to user
  }
});
```

## Performance Characteristics

### Request Latency

| Operation | Typical Time | Notes |
|-----------|--------------|-------|
| Get diagnostics | 100-300ms | First request triggers compilation |
| Hover info | 50-150ms | Cached if already compiled |
| Definition lookup | 50-200ms | Cache-friendly |
| Symbol search | 100-500ms | Full workspace scan |
| Completion | 100-300ms | Depends on context size |

### Resource Usage

- **Memory:** ~80-150MB (slang-server + node process)
- **CPU:** ~0% idle, 30-60% during compilation
- **Disk:** Minimal (metadata only, no cache files)

## Extension Points

### Adding a New Tool

1. Create new file in `src/server/tools/`
2. Define Zod input schema
3. Implement tool handler
4. Register in `src/server/index.ts`
5. Add to existing exports

### Adding New LSP Features

1. Add method to `SlangLSPClient`
2. Implement message sending logic
3. Create tool using the new method
4. Register tool in server

### Customizing Configuration

1. Extend `ConfigSchema` in `src/config/schema.ts`
2. Update loader logic if needed
3. Use in tools via `this.config`

## Testing Architecture

### Unit Tests

Test individual components in isolation:

```typescript
// Test Config Schema
test('validates project config', () => {
  const valid = { includePaths: ['./src'] };
  expect(() => ConfigSchema.parse(valid)).not.toThrow();
});

// Test Logger
test('logs messages', () => {
  const logger = createLogger('test', 'info');
  expect(() => logger.info('test')).not.toThrow();
});
```

### Integration Tests

Test component interactions:

```typescript
// Test MCP Tool with LSP Client
test('sv_diagnostics returns formatted results', async () => {
  const server = new SlangMCPServer();
  await server.start();
  // ... test tool call
  await server.stop();
});
```

## Deployment Considerations

### Docker

```dockerfile
FROM node:18-alpine

# Install slang-server
RUN apk add --no-cache build-base
COPY slang-server /usr/local/bin/

WORKDIR /app
COPY dist/ .

ENTRYPOINT ["node", "index.js"]
```

### Cloud Functions

Works with serverless platforms that support stdio-based processes:

- AWS Lambda (with container image)
- Google Cloud Functions (with container)
- Azure Functions (with custom handler)

### Edge Cases

**Multiple workspaces:**
- Each workspace needs separate `.slang-lsp.json`
- Each instance gets its own slang-server process
- No cross-workspace interference

**Large files:**
- Slang-server handles incrementally
- LSP client caches by URI
- No memory issues with reasonable file sizes

**Network environments:**
- stdio works in all network types
- No DNS resolution needed
- Works through SSH, containers, VMs

## Summary

The architecture provides:

✓ Clear separation of concerns (MCP → LSP → Process)
✓ Efficient caching and error handling
✓ Standard protocol compliance (LSP, JSON-RPC)
✓ Extensible tool system
✓ Robust process management
✓ Type-safe configuration

The design prioritizes reliability, performance, and maintainability while providing a clean interface for Claude Code integration.
