#!/usr/bin/env node
/**
 * slang-lsp-claude - SystemVerilog LSP MCP Server
 */
import { main } from './server/index.js';

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
