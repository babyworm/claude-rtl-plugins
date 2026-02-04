/**
 * sv_definition MCP Tool
 *
 * Go to the definition of a symbol
 */
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { Logger } from '@claude-plugins/shared';
import { pathToUri, uriToPath } from '@claude-plugins/shared';
import type { SlangLSPClient } from '../../lsp-client/index.js';

const DefinitionInputSchema = z.object({
  uri: z.string().describe('File URI or path to the SystemVerilog file'),
  line: z.number().int().min(0).describe('Line number (0-indexed)'),
  character: z.number().int().min(0).describe('Character position (0-indexed)'),
  content: z.string().optional().describe('Optional file content (for unsaved changes)'),
});

type DefinitionInput = z.infer<typeof DefinitionInputSchema>;

interface DefinitionLocation {
  uri: string;
  path: string;
  range: {
    start: { line: number; character: number };
    end: { line: number; character: number };
  };
}

interface DefinitionOutput {
  locations: DefinitionLocation[];
  count: number;
}

export function registerDefinitionTool(
  server: McpServer,
  lspClient: SlangLSPClient,
  logger: Logger
): void {
  server.tool(
    'sv_definition',
    'Go to the definition of a symbol at the given position',
    DefinitionInputSchema.shape,
    async (input: DefinitionInput): Promise<DefinitionOutput> => {
      logger.info(`sv_definition called at ${input.uri}:${input.line}:${input.character}`);

      const uri = input.uri.startsWith('file://') ? input.uri : pathToUri(input.uri);

      try {
        // Update document if content provided
        if (input.content !== undefined) {
          await lspClient.openDocument(uri, input.content);
        }

        const locations = await lspClient.definition(uri, {
          line: input.line,
          character: input.character,
        });

        const output: DefinitionOutput = {
          locations: locations.map((loc) => ({
            uri: loc.uri,
            path: uriToPath(loc.uri),
            range: loc.range,
          })),
          count: locations.length,
        };

        logger.info(`Found ${output.count} definition(s)`);
        return output;
      } catch (error) {
        logger.error('sv_definition error:', error);
        throw error;
      }
    }
  );
}
