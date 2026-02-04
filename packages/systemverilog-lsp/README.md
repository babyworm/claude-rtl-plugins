# systemverilog-lsp

SystemVerilog/Verilog Language Server Protocol (LSP) integration for Claude Code.

## Overview

This plugin provides LSP support for hardware description languages:
- **SystemVerilog** (.sv, .svh)
- **Verilog** (.v, .vh)

## Supported Language Servers

Choose one of the following LSP servers:

### 1. svls (Recommended for beginners)

Lightweight SystemVerilog language server written in Rust.

```bash
cargo install svls
```

**Features:**
- Fast startup
- Low memory usage
- Basic diagnostics and hover

### 2. slang-server (Recommended for accuracy)

High-performance LSP built on the slang SystemVerilog compiler.

**Installation:** Download from [slang-server releases](https://hudson-trading.github.io/slang-server/)

**Features:**
- Most accurate SystemVerilog parsing
- Full IEEE 1800-2017 compliance
- Advanced diagnostics

### 3. Verible (Recommended for large projects)

Google/CHIPS Alliance SystemVerilog tools suite.

**Installation:** Download from [Verible releases](https://github.com/chipsalliance/verible/releases)

**Features:**
- Linter and formatter included
- Works well with large codebases
- Active development

## Installation

### Option A: Use with oh-my-claudecode (Recommended)

If you have oh-my-claudecode installed, run the patch script:

```bash
./scripts/patch-omc.sh
```

### Option B: Native Claude Code Plugin

Copy this plugin to your Claude Code plugins directory:

```bash
cp -r packages/systemverilog-lsp ~/.claude/plugins/local/
```

Then restart Claude Code.

## Usage

Once installed and a language server is available, Claude Code will automatically use LSP features for .sv, .svh, .v, and .vh files:

- **Diagnostics**: Real-time error and warning detection
- **Hover**: Type information and documentation
- **Go to Definition**: Navigate to symbol definitions
- **Find References**: Find all usages of a symbol
- **Completion**: Code completion suggestions

## Configuration

Create a `.slang-lsp.json` file in your project root for project-specific settings:

```json
{
  "includePaths": ["./include", "./src"],
  "defines": {
    "SYNTHESIS": "1"
  }
}
```

## Troubleshooting

### LSP not working?

1. Check if the language server is installed:
   ```bash
   which svls
   which slang-server
   which verible-verilog-ls
   ```

2. Verify it works standalone:
   ```bash
   svls --version
   slang-server --version
   verible-verilog-ls --version
   ```

3. Check Claude Code logs for errors

### Wrong diagnostics?

Make sure your include paths are configured correctly in `.slang-lsp.json`.

## License

MIT
