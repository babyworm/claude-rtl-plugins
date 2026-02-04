/**
 * sv_completion MCP Tool
 *
 * Get code completions at a given position
 */
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { Logger, CompletionItemKind } from '@claude-plugins/shared';
import { pathToUri } from '@claude-plugins/shared';
import type { SlangLSPClient } from '../../lsp-client/index.js';

const CompletionInputSchema = z.object({
  uri: z.string().describe('File URI or path to the SystemVerilog file'),
  line: z.number().int().min(0).describe('Line number (0-indexed)'),
  character: z.number().int().min(0).describe('Character position (0-indexed)'),
  content: z.string().optional().describe('Optional file content (for unsaved changes)'),
  maxItems: z.number().int().min(1).max(500).default(100).describe('Maximum number of items to return'),
});

type CompletionInput = z.infer<typeof CompletionInputSchema>;

function kindToString(kind?: CompletionItemKind): string {
  if (!kind) return 'text';
  const kindMap: Record<number, string> = {
    1: 'text',
    2: 'method',
    3: 'function',
    4: 'constructor',
    5: 'field',
    6: 'variable',
    7: 'class',
    8: 'interface',
    9: 'module',
    10: 'property',
    14: 'keyword',
    15: 'snippet',
  };
  return kindMap[kind] || 'text';
}

interface CompletionOutput {
  items: Array<{
    label: string;
    kind: string;
    detail?: string;
    documentation?: string;
    insertText?: string;
  }>;
  count: number;
  truncated: boolean;
}

export function registerCompletionTool(
  server: McpServer,
  lspClient: SlangLSPClient,
  logger: Logger
): void {
  server.tool(
    'sv_completion',
    'Get code completions at the given position',
    CompletionInputSchema.shape,
    async (input: CompletionInput): Promise<CompletionOutput> => {
      logger.info(`sv_completion called at ${input.uri}:${input.line}:${input.character}`);

      const uri = input.uri.startsWith('file://') ? input.uri : pathToUri(input.uri);

      try {
        // Update document if content provided
        if (input.content !== undefined) {
          await lspClient.openDocument(uri, input.content);
        }

        const items = await lspClient.completion(uri, {
          line: input.line,
          character: input.character,
        });

        const truncated = items.length > input.maxItems;
        const limitedItems = items.slice(0, input.maxItems);

        const output: CompletionOutput = {
          items: limitedItems.map((item) => ({
            label: item.label,
            kind: kindToString(item.kind),
            detail: item.detail,
            documentation: typeof item.documentation === 'string'
              ? item.documentation
              : item.documentation?.value,
            insertText: item.insertText,
          })),
          count: limitedItems.length,
          truncated,
        };

        logger.info(`Found ${items.length} completion(s), returning ${output.count}`);
        return output;
      } catch (error) {
        logger.error('sv_completion error:', error);
        throw error;
      }
    }
  );
}
