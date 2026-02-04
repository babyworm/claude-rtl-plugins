/**
 * LSP Client wrapper for slang-server
 */
import { EventEmitter } from 'events';
import { createLogger, type Logger, pathToUri } from '@claude-plugins/shared';
import type {
  Position,
  Location,
  Diagnostic,
  CompletionItem,
  SymbolInformation,
} from '@claude-plugins/shared';
import { SlangServerProcess, type ProcessManagerOptions } from './process.js';
import type {
  LSPRequest,
  LSPNotification,
  InitializeParams,
  InitializeResult,
  TextDocumentItem,
  TextDocumentPositionParams,
  CompletionParams,
  ReferenceParams,
  DocumentSymbolParams,
  WorkspaceSymbolParams,
  Hover,
  CompletionList,
  PublishDiagnosticsParams,
} from './protocol.js';

export interface LSPClientOptions extends ProcessManagerOptions {
  rootUri?: string;
}

export interface LSPClientEvents {
  initialized: [];
  diagnostics: [params: PublishDiagnosticsParams];
  error: [error: Error];
  shutdown: [];
}

export class SlangLSPClient extends EventEmitter {
  private serverProcess: SlangServerProcess;
  private logger: Logger;
  private options: LSPClientOptions;
  private requestId: number = 0;
  private pendingRequests: Map<number, {
    resolve: (value: unknown) => void;
    reject: (error: Error) => void;
  }> = new Map();
  private initialized: boolean = false;
  private openDocuments: Map<string, number> = new Map(); // uri -> version
  private diagnosticsCache: Map<string, Diagnostic[]> = new Map();

  constructor(options: LSPClientOptions = {}) {
    super();
    this.options = options;
    this.logger = createLogger('SlangLSPClient', 'info');
    this.serverProcess = new SlangServerProcess(options);

    this.serverProcess.on('message', (data) => {
      this.handleMessage(data);
    });

    this.serverProcess.on('error', (error) => {
      this.emit('error', error);
    });

    this.serverProcess.on('stopped', () => {
      this.initialized = false;
      this.emit('shutdown');
    });
  }

  /**
   * Start the client and initialize the LSP connection
   */
  async start(): Promise<void> {
    await this.serverProcess.start();
    await this.initialize();
  }

  /**
   * Initialize the LSP connection
   */
  private async initialize(): Promise<void> {
    const params: InitializeParams = {
      processId: process.pid,
      rootUri: this.options.rootUri || pathToUri(process.cwd()),
      capabilities: {
        textDocument: {
          synchronization: {
            dynamicRegistration: false,
            willSave: false,
            didSave: true,
          },
          completion: {
            completionItem: {
              snippetSupport: false,
              documentationFormat: ['markdown', 'plaintext'],
            },
          },
          hover: {
            contentFormat: ['markdown', 'plaintext'],
          },
          definition: {
            linkSupport: false,
          },
          references: {},
          documentSymbol: {
            hierarchicalDocumentSymbolSupport: true,
          },
          publishDiagnostics: {
            relatedInformation: true,
            versionSupport: true,
          },
        },
        workspace: {
          workspaceFolders: true,
          configuration: true,
        },
      },
      workspaceFolders: this.options.rootUri
        ? [{ uri: this.options.rootUri, name: 'workspace' }]
        : null,
    };

    const result = await this.sendRequest<InitializeResult>('initialize', params);
    this.logger.info('Server capabilities:', result.capabilities);

    // Send initialized notification
    this.sendNotification('initialized', {});
    this.initialized = true;
    this.emit('initialized');
  }

  /**
   * Handle incoming LSP messages
   */
  private handleMessage(data: Buffer): void {
    try {
      const message = JSON.parse(data.toString('utf8'));

      if ('id' in message && message.id !== null) {
        // Response to a request
        const pending = this.pendingRequests.get(message.id);
        if (pending) {
          this.pendingRequests.delete(message.id);
          if (message.error) {
            pending.reject(new Error(message.error.message));
          } else {
            pending.resolve(message.result);
          }
        }
      } else if ('method' in message) {
        // Server notification
        this.handleNotification(message as LSPNotification);
      }
    } catch (error) {
      this.logger.error('Failed to parse message:', error);
    }
  }

  /**
   * Handle server notifications
   */
  private handleNotification(notification: LSPNotification): void {
    switch (notification.method) {
      case 'textDocument/publishDiagnostics': {
        const params = notification.params as PublishDiagnosticsParams;
        this.diagnosticsCache.set(params.uri, params.diagnostics);
        this.emit('diagnostics', params);
        break;
      }
      case 'window/logMessage':
      case 'window/showMessage':
        this.logger.info('Server message:', notification.params);
        break;
      default:
        this.logger.debug('Unhandled notification:', notification.method);
    }
  }

  /**
   * Send a request to the LSP server
   */
  private sendRequest<T>(method: string, params?: unknown): Promise<T> {
    return new Promise((resolve, reject) => {
      const id = ++this.requestId;

      const request: LSPRequest = {
        jsonrpc: '2.0',
        id,
        method,
        params,
      };

      this.pendingRequests.set(id, {
        resolve: resolve as (value: unknown) => void,
        reject,
      });

      try {
        this.serverProcess.send(request);
      } catch (error) {
        this.pendingRequests.delete(id);
        reject(error);
      }

      // Request timeout
      setTimeout(() => {
        if (this.pendingRequests.has(id)) {
          this.pendingRequests.delete(id);
          reject(new Error(`Request timeout: ${method}`));
        }
      }, 30000);
    });
  }

  /**
   * Send a notification to the LSP server
   */
  private sendNotification(method: string, params?: unknown): void {
    const notification: LSPNotification = {
      jsonrpc: '2.0',
      method,
      params,
    };

    this.serverProcess.send(notification);
  }

  /**
   * Open a text document
   */
  async openDocument(uri: string, text: string, languageId: string = 'systemverilog'): Promise<void> {
    const version = 1;
    this.openDocuments.set(uri, version);

    const item: TextDocumentItem = {
      uri,
      languageId,
      version,
      text,
    };

    this.sendNotification('textDocument/didOpen', { textDocument: item });
  }

  /**
   * Update a text document
   */
  async updateDocument(uri: string, text: string): Promise<void> {
    const version = (this.openDocuments.get(uri) || 0) + 1;
    this.openDocuments.set(uri, version);

    this.sendNotification('textDocument/didChange', {
      textDocument: { uri, version },
      contentChanges: [{ text }],
    });
  }

  /**
   * Close a text document
   */
  async closeDocument(uri: string): Promise<void> {
    this.openDocuments.delete(uri);
    this.sendNotification('textDocument/didClose', {
      textDocument: { uri },
    });
  }

  /**
   * Get cached diagnostics for a document
   */
  getDiagnostics(uri: string): Diagnostic[] {
    return this.diagnosticsCache.get(uri) || [];
  }

  /**
   * Get hover information
   */
  async hover(uri: string, position: Position): Promise<Hover | null> {
    const params: TextDocumentPositionParams = {
      textDocument: { uri },
      position,
    };

    return this.sendRequest<Hover | null>('textDocument/hover', params);
  }

  /**
   * Get completions
   */
  async completion(uri: string, position: Position): Promise<CompletionItem[]> {
    const params: CompletionParams = {
      textDocument: { uri },
      position,
      context: { triggerKind: 1 }, // Invoked
    };

    const result = await this.sendRequest<CompletionList | CompletionItem[] | null>(
      'textDocument/completion',
      params
    );

    if (!result) return [];
    if (Array.isArray(result)) return result;
    return result.items;
  }

  /**
   * Get definition locations
   */
  async definition(uri: string, position: Position): Promise<Location[]> {
    const params: TextDocumentPositionParams = {
      textDocument: { uri },
      position,
    };

    const result = await this.sendRequest<Location | Location[] | null>(
      'textDocument/definition',
      params
    );

    if (!result) return [];
    if (Array.isArray(result)) return result;
    return [result];
  }

  /**
   * Find references
   */
  async references(uri: string, position: Position, includeDeclaration: boolean = true): Promise<Location[]> {
    const params: ReferenceParams = {
      textDocument: { uri },
      position,
      context: { includeDeclaration },
    };

    const result = await this.sendRequest<Location[] | null>('textDocument/references', params);
    return result || [];
  }

  /**
   * Get document symbols
   */
  async documentSymbols(uri: string): Promise<SymbolInformation[]> {
    const params: DocumentSymbolParams = {
      textDocument: { uri },
    };

    const result = await this.sendRequest<SymbolInformation[] | null>(
      'textDocument/documentSymbol',
      params
    );

    return result || [];
  }

  /**
   * Search workspace symbols
   */
  async workspaceSymbols(query: string): Promise<SymbolInformation[]> {
    const params: WorkspaceSymbolParams = { query };

    const result = await this.sendRequest<SymbolInformation[] | null>(
      'workspace/symbol',
      params
    );

    return result || [];
  }

  /**
   * Stop the client
   */
  async stop(): Promise<void> {
    if (this.initialized) {
      try {
        await this.sendRequest('shutdown', null);
        this.sendNotification('exit', null);
      } catch {
        // Ignore errors during shutdown
      }
    }

    await this.serverProcess.stop();
    this.initialized = false;
  }

  /**
   * Check if the client is initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }
}
