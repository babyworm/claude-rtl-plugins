/**
 * slang-lsp-claude MCP Server
 *
 * Provides SystemVerilog language support via MCP tools
 */
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createLogger, type Logger } from '@claude-plugins/shared';
import { SlangLSPClient } from '../lsp-client/index.js';
import { loadConfig, type Config } from '../config/index.js';
import { registerDiagnosticsTool } from './tools/diagnostics.js';
import { registerHoverTool } from './tools/hover.js';
import { registerDefinitionTool } from './tools/definition.js';
import { registerReferencesTool } from './tools/references.js';
import { registerCompletionTool } from './tools/completion.js';
import { registerSymbolsTool } from './tools/symbols.js';

export class SlangMCPServer {
  private server: McpServer;
  private lspClient: SlangLSPClient;
  private logger: Logger;
  private config: Config;

  constructor() {
    this.logger = createLogger('SlangMCPServer', 'info');
    this.config = loadConfig();

    this.server = new McpServer({
      name: 'slang-lsp-claude',
      version: '0.0.1',
    });

    this.lspClient = new SlangLSPClient({
      serverPath: this.config.serverPath,
      rootUri: this.config.rootUri,
    });

    this.registerTools();
    this.setupErrorHandling();
  }

  /**
   * Register all MCP tools
   */
  private registerTools(): void {
    registerDiagnosticsTool(this.server, this.lspClient, this.logger);
    registerHoverTool(this.server, this.lspClient, this.logger);
    registerDefinitionTool(this.server, this.lspClient, this.logger);
    registerReferencesTool(this.server, this.lspClient, this.logger);
    registerCompletionTool(this.server, this.lspClient, this.logger);
    registerSymbolsTool(this.server, this.lspClient, this.logger);
  }

  /**
   * Setup error handling
   */
  private setupErrorHandling(): void {
    this.lspClient.on('error', (error) => {
      this.logger.error('LSP client error:', error);
    });

    this.lspClient.on('diagnostics', (params) => {
      this.logger.debug('Received diagnostics for:', params.uri);
    });

    process.on('uncaughtException', (error) => {
      this.logger.error('Uncaught exception:', error);
    });

    process.on('unhandledRejection', (reason) => {
      this.logger.error('Unhandled rejection:', reason);
    });
  }

  /**
   * Start the MCP server
   */
  async start(): Promise<void> {
    this.logger.info('Starting slang-lsp-claude MCP server');

    // Start LSP client first
    try {
      await this.lspClient.start();
      this.logger.info('LSP client connected');
    } catch (error) {
      this.logger.error('Failed to start LSP client:', error);
      this.logger.warn('Server will run in limited mode without LSP features');
    }

    // Connect MCP server to stdio
    const transport = new StdioServerTransport();
    await this.server.connect(transport);

    this.logger.info('MCP server connected');
  }

  /**
   * Stop the MCP server
   */
  async stop(): Promise<void> {
    this.logger.info('Stopping slang-lsp-claude MCP server');
    await this.lspClient.stop();
  }

  /**
   * Get the LSP client instance
   */
  getLSPClient(): SlangLSPClient {
    return this.lspClient;
  }
}

/**
 * Main entry point
 */
export async function main(): Promise<void> {
  const server = new SlangMCPServer();

  // Handle shutdown signals
  const shutdown = async () => {
    await server.stop();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await server.start();
}
