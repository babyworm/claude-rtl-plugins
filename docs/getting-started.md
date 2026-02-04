# Getting Started with claude-plugins

This guide walks you through installing, configuring, and using the claude-plugins monorepo for SystemVerilog development with Claude Code.

## Prerequisites

Before you begin, ensure you have:

- **Node.js** 18.0.0 or higher
- **pnpm** 9.0.0 or higher (npm or yarn work too, but pnpm is recommended)
- **slang-server** binary (for SystemVerilog LSP features)
- A text editor or IDE (VS Code recommended)

### Checking Prerequisites

```bash
# Check Node.js version
node --version
# Expected: v18.0.0 or higher

# Check pnpm version
pnpm --version
# Expected: 9.0.0 or higher

# Check slang-server installation
which slang-server
# Should return the path to slang-server binary
```

## Installation

### 1. Clone the Repository

```bash
# Clone the repository
git clone https://github.com/user/claude-plugins.git
cd claude-plugins

# Or, if you already have it locally:
cd /path/to/claude-plugins
```

### 2. Install Dependencies

```bash
# Install all dependencies for all packages
pnpm install

# This will:
# - Install node_modules for shared package
# - Install node_modules for slang-lsp-claude package
# - Create pnpm-lock.yaml for reproducible installs
```

### 3. Build the Project

```bash
# Build all packages
pnpm build

# This will:
# - Compile TypeScript to JavaScript in dist/ directories
# - Generate type definitions (.d.ts files)
# - Output bundles for distribution

# Verify build succeeded
ls packages/slang-lsp-claude/dist/
# Should show: index.d.ts, index.js
```

### 4. Install slang-server

The SystemVerilog LSP requires the `slang-server` binary. Follow the official installation guide:

**Linux/macOS:**

```bash
# Visit https://hudson-trading.github.io/slang-server/
# Download the latest release for your platform

# Extract and add to PATH
tar xzf slang-server-linux-x64.tar.gz
sudo mv slang-server /usr/local/bin/

# Verify installation
slang-server --version
```

**Docker Alternative:**

```bash
# If you prefer Docker, you can containerize the setup
docker run -it ubuntu:latest
apt-get update && apt-get install -y curl
# Then follow Linux steps above
```

**Troubleshooting Installation:**

If slang-server is not found:

```bash
# Check if it's in your PATH
which slang-server

# If not found, specify the path explicitly in .slang-lsp.json:
{
  "serverPath": "/full/path/to/slang-server"
}
```

## Configuration

### Project Configuration File

Create a `.slang-lsp.json` file in your project root to configure the SystemVerilog LSP:

```json
{
  "serverPath": "slang-server",
  "rootUri": "file:///path/to/project",
  "project": {
    "includePaths": [
      "./include",
      "./rtl",
      "/usr/share/slang-server/builtins"
    ],
    "defines": {
      "SYNTHESIS": "1",
      "FPGA_VENDOR": "XILINX"
    },
    "sources": [
      "rtl/**/*.sv",
      "rtl/**/*.svh",
      "sim/**/*.sv"
    ],
    "libraries": []
  },
  "lsp": {
    "diagnosticSeverity": "warning",
    "maxCompletionItems": 50
  }
}
```

### Configuration Options Explained

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `serverPath` | string | `slang-server` | Path to slang-server binary. Can be absolute or relative. |
| `rootUri` | string | Current directory | Workspace root URI for LSP operations. Format: `file:///absolute/path` |
| `project.includePaths` | array | `[]` | Directories to search for `include` statements |
| `project.defines` | object | `{}` | Preprocessor defines as key-value pairs (values are strings) |
| `project.sources` | array | `[]` | Glob patterns for SystemVerilog source files |
| `project.libraries` | array | `[]` | External library paths |
| `lsp.diagnosticSeverity` | enum | `warning` | Minimum severity level to report: `error`, `warning`, `info`, `hint` |
| `lsp.maxCompletionItems` | number | `100` | Maximum number of completion suggestions to return |

### Environment Variables (Alternative Configuration)

You can also set configuration via environment variables:

```bash
export SLANG_SERVER_PATH="/usr/local/bin/slang-server"
export SLANG_ROOT_URI="file:///home/user/verilog-project"
export SLANG_INCLUDE_PATHS="./include:./rtl"
export SLANG_DEFINES="SYNTHESIS=1:FPGA=XILINX"

pnpm run dev
```

## Running the Server

### Direct Execution

```bash
# Build first
pnpm build

# Run the MCP server directly
node packages/slang-lsp-claude/dist/index.js

# The server will start and connect to Claude Code via stdio
# Press Ctrl+C to stop
```

### In Development (Watch Mode)

```bash
# Terminal 1: Watch for TypeScript changes
pnpm test -- --watch

# Terminal 2: In another terminal, you can manually test
node packages/slang-lsp-claude/dist/index.js
```

### With Claude Code Integration

Once configured in Claude Code:

```bash
# Claude Code will automatically start the server when needed
# The server will handle SystemVerilog file requests

# You can use these tools in Claude Code:
# - sv_diagnostics - Check file for errors
# - sv_hover - Get symbol information
# - sv_definition - Navigate to definitions
# - sv_references - Find all symbol uses
# - sv_completion - Get code suggestions
# - sv_symbols - Search workspace symbols
```

## First Steps: Using the Tools

### 1. Get File Diagnostics

```bash
# In Claude Code, ask:
"Check this SystemVerilog file for errors"

# Or if debugging locally:
curl -X POST http://localhost:3000/rpc \
  -H "Content-Type: application/json" \
  -d '{
    "jsonrpc": "2.0",
    "id": 1,
    "method": "sv_diagnostics",
    "params": {
      "uri": "file:///path/to/file.sv",
      "content": "// SystemVerilog code here"
    }
  }'
```

### 2. Get Hover Information

```bash
# In Claude Code:
"What does this identifier mean at line X, character Y?"

# The server will return:
# - Symbol type (module, signal, type, etc.)
# - Declaration location
# - Documentation/comments
```

### 3. Navigate to Definition

```bash
# In Claude Code:
"Show me the definition of this signal"

# You'll get the file path and line number of the definition
```

### 4. Find References

```bash
# In Claude Code:
"Where is this signal used?"

# You'll get all locations where the symbol appears
```

### 5. Get Code Completions

```bash
# In Claude Code:
"Complete this code: module my_module(...)"

# The server will suggest:
# - Port names and types
# - Available declarations
# - Keywords
```

### 6. Search Symbols

```bash
# In Claude Code:
"Find all modules starting with 'uart'"

# Returns matching symbols from workspace
```

## Testing Your Setup

### Quick Test Script

Create a simple test file to verify everything works:

```bash
# Create test file
mkdir -p test-project/rtl
cat > test-project/rtl/counter.sv << 'EOF'
module counter (
  input clk,
  input rst,
  output reg [7:0] count
);

  always @(posedge clk) begin
    if (rst)
      count <= 8'b0;
    else
      count <= count + 1;
  end

endmodule
EOF

# Create configuration
cat > test-project/.slang-lsp.json << 'EOF'
{
  "serverPath": "slang-server",
  "rootUri": "file://$(pwd)/test-project",
  "project": {
    "sources": ["rtl/**/*.sv"]
  }
}
EOF

# Test with Claude plugins
cd test-project
node ../../dist/index.js

# In another terminal, test a tool call
# (requires MCP client implementation)
```

### Manual Testing

```bash
# Build the project
pnpm build

# Run tests
pnpm test

# Expected output:
# ✓ tests/unit/config.test.ts (5)
# ✓ tests/unit/logger.test.ts (3)
# ✓ tests/unit/utils.test.ts (2)
#
# Test Files  3 passed (3)
#      Tests  10 passed (10)
```

## Troubleshooting

### Issue: "Cannot find module '@claude-plugins/shared'"

**Solution:**

```bash
# Rebuild packages to ensure linking works
pnpm install
pnpm build

# If still failing, check imports use .js extension:
# ✓ import { foo } from './utils.js'
# ✗ import { foo } from './utils'
```

### Issue: "slang-server command not found"

**Solution:**

```bash
# Option 1: Add to PATH
export PATH="/path/to/slang-server:$PATH"

# Option 2: Use absolute path in .slang-lsp.json
{
  "serverPath": "/absolute/path/to/slang-server"
}

# Option 3: Install via package manager
brew install slang-server  # macOS
apt-get install slang-server  # Linux (if available)
```

### Issue: "LSP initialization timeout"

**Solution:**

```bash
# 1. Verify slang-server runs independently
slang-server --version

# 2. Check rootUri is valid
# In .slang-lsp.json, verify:
{
  "rootUri": "file:///valid/absolute/path"
}

# 3. Enable debug logging
DEBUG=SlangLSPClient* node dist/index.js

# 4. Check for port conflicts (if using TCP)
lsof -i :5007  # Default LSP port
```

### Issue: "Type errors on build"

**Solution:**

```bash
# Clear build artifacts and rebuild
pnpm clean
pnpm install
pnpm build

# Check TypeScript configuration
cat tsconfig.json

# Ensure all imports use .js extension
find src -name "*.ts" -exec grep -l "from '[^']*'[^.]" {} \;
# If matches found, add .js extension to imports
```

### Issue: "Package installation fails"

**Solution:**

```bash
# Clear pnpm cache
pnpm store prune

# Reinstall
pnpm install --force

# Or use npm/yarn instead
npm install
# or
yarn install
```

## Next Steps

After successfully setting up the project:

1. **Read the Architecture Guide** - Understand how components interact
   ```bash
   cat docs/architecture.md
   ```

2. **Explore the Code** - Start with entry point and key classes
   ```bash
   ls -la packages/slang-lsp-claude/src/
   ```

3. **Run Examples** - Try different tool calls
   ```bash
   pnpm test -- --run
   ```

4. **Configure Your Project** - Create `.slang-lsp.json` for your codebase
   ```json
   {
     "project": {
       "sources": ["**/*.sv"],
       "includePaths": ["./include"]
     }
   }
   ```

5. **Integrate with Claude Code** - Add to your Claude Code configuration

## Development Workflow

### Making Changes

```bash
# Create a feature branch
git checkout -b feature/my-feature

# Make changes to src/
# Edit TypeScript files

# Run tests to verify
pnpm test

# Run linting
pnpm lint --fix

# Rebuild if needed
pnpm build

# Commit changes
git commit -m "feat: add new feature"

# Push to fork
git push origin feature/my-feature

# Create pull request on GitHub
```

### Debugging

```bash
# Enable detailed logging
DEBUG=* pnpm build

# Run tests with output
pnpm test -- --reporter=verbose

# Inspect the built files
cat packages/slang-lsp-claude/dist/index.js | head -20
```

## Getting Help

If you encounter issues:

1. **Check Documentation**
   - [README.md](../README.md) - Project overview
   - [CLAUDE.md](../CLAUDE.md) - Development guide
   - [docs/architecture.md](./architecture.md) - System design

2. **Search Existing Issues**
   - GitHub Issues: Look for similar problems
   - Check issue comments for solutions

3. **Enable Debug Logging**
   ```bash
   DEBUG=* pnpm test -- tests/unit/config.test.ts
   ```

4. **Test Individual Components**
   ```bash
   # Test just the config loader
   pnpm test -- tests/unit/config.test.ts

   # Test with specific pattern
   pnpm test -- --reporter=verbose
   ```

5. **Ask for Help**
   - Create detailed GitHub issue with:
     - Error message/logs
     - Steps to reproduce
     - Your environment (Node version, OS, etc.)
     - What you've already tried

## Performance Tips

- **Use pnpm** - Faster than npm or yarn, better dependency management
- **Enable watch mode** - Faster iteration during development
- **Use specific package tests** - `pnpm -C packages/slang-lsp-claude test` is faster than full suite
- **Caching** - LSP client caches diagnostics for performance

## Security Considerations

- Never commit `.slang-lsp.json` with sensitive paths
- Use environment variables for paths in CI/CD
- Ensure `slang-server` binary comes from trusted sources
- Review dependencies with `pnpm audit`

## Summary

You now have:

✓ claude-plugins installed and built
✓ slang-server configured
✓ SystemVerilog LSP ready to use
✓ Tests passing
✓ Development environment ready

Proceed to [Architecture Documentation](./architecture.md) to understand the system design.
