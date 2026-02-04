/**
 * sv_hover MCP Tool
 *
 * Get hover information for a symbol at a given position
 */
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { Logger } from '@claude-plugins/shared';
import { pathToUri } from '@claude-plugins/shared';
import type { SlangLSPClient } from '../../lsp-client/index.js';

const HoverInputSchema = z.object({
  uri: z.string().describe('File URI or path to the SystemVerilog file'),
  line: z.number().int().min(0).describe('Line number (0-indexed)'),
  character: z.number().int().min(0).describe('Character position (0-indexed)'),
  content: z.string().optional().describe('Optional file content (for unsaved changes)'),
});

type HoverInput = z.infer<typeof HoverInputSchema>;

interface HoverOutput {
  contents: string;
  contentType: 'markdown' | 'plaintext';
  range?: {
    start: { line: number; character: number };
    end: { line: number; character: number };
  };
}

export function registerHoverTool(
  server: McpServer,
  lspClient: SlangLSPClient,
  logger: Logger
): void {
  server.tool(
    'sv_hover',
    'Get hover information (type, documentation) for a symbol at a given position',
    HoverInputSchema.shape,
    async (input: HoverInput): Promise<HoverOutput | null> => {
      logger.info(`sv_hover called at ${input.uri}:${input.line}:${input.character}`);

      const uri = input.uri.startsWith('file://') ? input.uri : pathToUri(input.uri);

      try {
        // Update document if content provided
        if (input.content !== undefined) {
          await lspClient.openDocument(uri, input.content);
        }

        const result = await lspClient.hover(uri, {
          line: input.line,
          character: input.character,
        });

        if (!result) {
          logger.info('No hover information found');
          return null;
        }

        // Format the result
        const output: HoverOutput = {
          contents: typeof result.contents === 'string'
            ? result.contents
            : result.contents.value,
          contentType: typeof result.contents === 'string'
            ? 'plaintext'
            : (result.contents.kind as 'markdown' | 'plaintext'),
          range: result.range,
        };

        logger.info('Hover information found');
        return output;
      } catch (error) {
        logger.error('sv_hover error:', error);
        throw error;
      }
    }
  );
}
