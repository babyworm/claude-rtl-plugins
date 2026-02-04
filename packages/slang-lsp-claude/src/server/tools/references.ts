/**
 * sv_references MCP Tool
 *
 * Find all references to a symbol
 */
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { Logger } from '@claude-plugins/shared';
import { pathToUri, uriToPath } from '@claude-plugins/shared';
import type { SlangLSPClient } from '../../lsp-client/index.js';

const ReferencesInputSchema = z.object({
  uri: z.string().describe('File URI or path to the SystemVerilog file'),
  line: z.number().int().min(0).describe('Line number (0-indexed)'),
  character: z.number().int().min(0).describe('Character position (0-indexed)'),
  includeDeclaration: z.boolean().default(true).describe('Include the declaration in results'),
  content: z.string().optional().describe('Optional file content (for unsaved changes)'),
});

type ReferencesInput = z.infer<typeof ReferencesInputSchema>;

interface ReferenceLocation {
  uri: string;
  path: string;
  range: {
    start: { line: number; character: number };
    end: { line: number; character: number };
  };
}

interface ReferencesOutput {
  references: ReferenceLocation[];
  count: number;
}

export function registerReferencesTool(
  server: McpServer,
  lspClient: SlangLSPClient,
  logger: Logger
): void {
  server.tool(
    'sv_references',
    'Find all references to a symbol at the given position',
    ReferencesInputSchema.shape,
    async (input: ReferencesInput): Promise<ReferencesOutput> => {
      logger.info(`sv_references called at ${input.uri}:${input.line}:${input.character}`);

      const uri = input.uri.startsWith('file://') ? input.uri : pathToUri(input.uri);

      try {
        // Update document if content provided
        if (input.content !== undefined) {
          await lspClient.openDocument(uri, input.content);
        }

        const locations = await lspClient.references(
          uri,
          { line: input.line, character: input.character },
          input.includeDeclaration
        );

        const output: ReferencesOutput = {
          references: locations.map((loc) => ({
            uri: loc.uri,
            path: uriToPath(loc.uri),
            range: loc.range,
          })),
          count: locations.length,
        };

        logger.info(`Found ${output.count} reference(s)`);
        return output;
      } catch (error) {
        logger.error('sv_references error:', error);
        throw error;
      }
    }
  );
}
