/**
 * sv_symbols MCP Tool
 *
 * Search for symbols in the workspace
 */
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { Logger, SymbolKind } from '@claude-plugins/shared';
import { pathToUri, uriToPath } from '@claude-plugins/shared';
import type { SlangLSPClient } from '../../lsp-client/index.js';

const SymbolsInputSchema = z.object({
  query: z.string().default('').describe('Search query for symbol names (empty for all)'),
  uri: z.string().optional().describe('Limit search to a specific file'),
  maxItems: z.number().int().min(1).max(500).default(100).describe('Maximum number of items to return'),
});

type SymbolsInput = z.infer<typeof SymbolsInputSchema>;

function symbolKindToString(kind: SymbolKind): string {
  const kindMap: Record<number, string> = {
    1: 'file',
    2: 'module',
    3: 'namespace',
    4: 'package',
    5: 'class',
    6: 'method',
    7: 'property',
    8: 'field',
    9: 'constructor',
    10: 'enum',
    11: 'interface',
    12: 'function',
    13: 'variable',
    14: 'constant',
  };
  return kindMap[kind] || 'unknown';
}

interface SymbolOutput {
  symbols: Array<{
    name: string;
    kind: string;
    containerName?: string;
    location: {
      uri: string;
      path: string;
      range: {
        start: { line: number; character: number };
        end: { line: number; character: number };
      };
    };
  }>;
  count: number;
  truncated: boolean;
}

export function registerSymbolsTool(
  server: McpServer,
  lspClient: SlangLSPClient,
  logger: Logger
): void {
  server.tool(
    'sv_symbols',
    'Search for symbols in the workspace or a specific file',
    SymbolsInputSchema.shape,
    async (input: SymbolsInput): Promise<SymbolOutput> => {
      logger.info(`sv_symbols called with query: "${input.query}"`);

      try {
        let symbols;

        if (input.uri) {
          // Document symbols
          const uri = input.uri.startsWith('file://') ? input.uri : pathToUri(input.uri);
          symbols = await lspClient.documentSymbols(uri);

          // Filter by query if provided
          if (input.query) {
            const query = input.query.toLowerCase();
            symbols = symbols.filter((s) =>
              s.name.toLowerCase().includes(query)
            );
          }
        } else {
          // Workspace symbols
          symbols = await lspClient.workspaceSymbols(input.query);
        }

        const truncated = symbols.length > input.maxItems;
        const limitedSymbols = symbols.slice(0, input.maxItems);

        const output: SymbolOutput = {
          symbols: limitedSymbols.map((s) => ({
            name: s.name,
            kind: symbolKindToString(s.kind),
            containerName: s.containerName,
            location: {
              uri: s.location.uri,
              path: uriToPath(s.location.uri),
              range: s.location.range,
            },
          })),
          count: limitedSymbols.length,
          truncated,
        };

        logger.info(`Found ${symbols.length} symbol(s), returning ${output.count}`);
        return output;
      } catch (error) {
        logger.error('sv_symbols error:', error);
        throw error;
      }
    }
  );
}
