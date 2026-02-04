# slang-lsp-claude

SystemVerilog Language Server Protocol (LSP) integration for Claude Code, powered by [slang](https://github.com/MikePopoloski/slang).

## Features

- Real-time diagnostics and linting
- Code completion (IntelliSense)
- Go to definition
- Find references
- Hover information
- Symbol search

## Installation

This plugin requires `slang-server` to be installed separately.

### Installing slang-server

See [slang-server documentation](https://hudson-trading.github.io/slang-server/) for installation instructions.

## Usage

Once installed, the following MCP tools are available:

- `sv_diagnostics` - Get diagnostics for a SystemVerilog file
- `sv_completion` - Get code completions at a position
- `sv_definition` - Go to symbol definition
- `sv_references` - Find all references to a symbol
- `sv_hover` - Get hover information
- `sv_symbols` - Search for symbols

## Configuration

Create a `.slang-lsp.json` file in your project root:

```json
{
  "serverPath": "/path/to/slang-server",
  "project": {
    "includePaths": ["./include", "./src"],
    "defines": {
      "SYNTHESIS": "1"
    },
    "sources": ["**/*.sv", "**/*.svh"]
  }
}
```

## License

MIT
