/**
 * LSP Protocol types and message definitions
 */
import type {
  Position,
  Range,
  Diagnostic,
  CompletionItem,
  MarkupContent,
} from '@claude-plugins/shared';

// LSP Request/Response types
export interface InitializeParams {
  processId: number | null;
  rootUri: string | null;
  capabilities: ClientCapabilities;
  workspaceFolders?: WorkspaceFolder[] | null;
}

export interface ClientCapabilities {
  textDocument?: TextDocumentClientCapabilities;
  workspace?: WorkspaceClientCapabilities;
}

export interface TextDocumentClientCapabilities {
  synchronization?: {
    dynamicRegistration?: boolean;
    willSave?: boolean;
    willSaveWaitUntil?: boolean;
    didSave?: boolean;
  };
  completion?: {
    dynamicRegistration?: boolean;
    completionItem?: {
      snippetSupport?: boolean;
      documentationFormat?: string[];
    };
  };
  hover?: {
    dynamicRegistration?: boolean;
    contentFormat?: string[];
  };
  definition?: {
    dynamicRegistration?: boolean;
    linkSupport?: boolean;
  };
  references?: {
    dynamicRegistration?: boolean;
  };
  documentSymbol?: {
    dynamicRegistration?: boolean;
    hierarchicalDocumentSymbolSupport?: boolean;
  };
  publishDiagnostics?: {
    relatedInformation?: boolean;
    versionSupport?: boolean;
  };
}

export interface WorkspaceClientCapabilities {
  workspaceFolders?: boolean;
  configuration?: boolean;
}

export interface WorkspaceFolder {
  uri: string;
  name: string;
}

export interface InitializeResult {
  capabilities: ServerCapabilities;
  serverInfo?: {
    name: string;
    version?: string;
  };
}

export interface ServerCapabilities {
  textDocumentSync?: number | TextDocumentSyncOptions;
  completionProvider?: CompletionOptions;
  hoverProvider?: boolean;
  definitionProvider?: boolean;
  referencesProvider?: boolean;
  documentSymbolProvider?: boolean;
  workspaceSymbolProvider?: boolean;
}

export interface TextDocumentSyncOptions {
  openClose?: boolean;
  change?: number;
  save?: { includeText?: boolean };
}

export interface CompletionOptions {
  triggerCharacters?: string[];
  resolveProvider?: boolean;
}

// Text Document types
export interface TextDocumentIdentifier {
  uri: string;
}

export interface VersionedTextDocumentIdentifier extends TextDocumentIdentifier {
  version: number;
}

export interface TextDocumentItem {
  uri: string;
  languageId: string;
  version: number;
  text: string;
}

export interface TextDocumentContentChangeEvent {
  range?: Range;
  rangeLength?: number;
  text: string;
}

// Request parameter types
export interface TextDocumentPositionParams {
  textDocument: TextDocumentIdentifier;
  position: Position;
}

export interface CompletionParams extends TextDocumentPositionParams {
  context?: CompletionContext;
}

export interface CompletionContext {
  triggerKind: number;
  triggerCharacter?: string;
}

export interface ReferenceParams extends TextDocumentPositionParams {
  context: ReferenceContext;
}

export interface ReferenceContext {
  includeDeclaration: boolean;
}

export interface DocumentSymbolParams {
  textDocument: TextDocumentIdentifier;
}

export interface WorkspaceSymbolParams {
  query: string;
}

// Response types
export interface Hover {
  contents: MarkupContent | string;
  range?: Range;
}

export interface CompletionList {
  isIncomplete: boolean;
  items: CompletionItem[];
}

// Notification types
export interface PublishDiagnosticsParams {
  uri: string;
  version?: number;
  diagnostics: Diagnostic[];
}

// LSP Message types
export interface LSPMessage {
  jsonrpc: '2.0';
}

export interface LSPRequest extends LSPMessage {
  id: number | string;
  method: string;
  params?: unknown;
}

export interface LSPResponse extends LSPMessage {
  id: number | string | null;
  result?: unknown;
  error?: LSPError;
}

export interface LSPNotification extends LSPMessage {
  method: string;
  params?: unknown;
}

export interface LSPError {
  code: number;
  message: string;
  data?: unknown;
}

// LSP Error codes
export const LSPErrorCodes = {
  ParseError: -32700,
  InvalidRequest: -32600,
  MethodNotFound: -32601,
  InvalidParams: -32602,
  InternalError: -32603,
  ServerNotInitialized: -32002,
  UnknownErrorCode: -32001,
  RequestCancelled: -32800,
  ContentModified: -32801,
} as const;
