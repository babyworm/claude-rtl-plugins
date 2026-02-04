/**
 * sv_diagnostics MCP Tool
 *
 * Get diagnostics (errors, warnings) for a SystemVerilog file
 */
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { Logger, DiagnosticSeverity } from '@claude-plugins/shared';
import { pathToUri } from '@claude-plugins/shared';
import type { SlangLSPClient } from '../../lsp-client/index.js';

const DiagnosticsInputSchema = z.object({
  uri: z.string().describe('File URI or path to the SystemVerilog file'),
  content: z.string().optional().describe('Optional file content (for unsaved changes)'),
});

type DiagnosticsInput = z.infer<typeof DiagnosticsInputSchema>;

interface DiagnosticsOutput {
  uri: string;
  diagnostics: Array<{
    range: {
      start: { line: number; character: number };
      end: { line: number; character: number };
    };
    severity: string;
    code?: string | number;
    source?: string;
    message: string;
  }>;
  summary: {
    total: number;
    errors: number;
    warnings: number;
    info: number;
    hints: number;
  };
}

function severityToString(severity: DiagnosticSeverity): string {
  switch (severity) {
    case 1: return 'error';
    case 2: return 'warning';
    case 3: return 'info';
    case 4: return 'hint';
    default: return 'unknown';
  }
}

export function registerDiagnosticsTool(
  server: McpServer,
  lspClient: SlangLSPClient,
  logger: Logger
): void {
  server.tool(
    'sv_diagnostics',
    'Get diagnostics (errors, warnings, etc.) for a SystemVerilog file',
    DiagnosticsInputSchema.shape,
    async (input: DiagnosticsInput): Promise<DiagnosticsOutput> => {
      logger.info('sv_diagnostics called for:', input.uri);

      // Normalize URI
      const uri = input.uri.startsWith('file://') ? input.uri : pathToUri(input.uri);

      try {
        // If content is provided, open/update the document first
        if (input.content !== undefined) {
          await lspClient.openDocument(uri, input.content);
          // Wait a bit for diagnostics to be published
          await new Promise((resolve) => setTimeout(resolve, 500));
        }

        // Get diagnostics from cache
        const diagnostics = lspClient.getDiagnostics(uri);

        // Calculate summary
        const summary = {
          total: diagnostics.length,
          errors: diagnostics.filter((d) => d.severity === 1).length,
          warnings: diagnostics.filter((d) => d.severity === 2).length,
          info: diagnostics.filter((d) => d.severity === 3).length,
          hints: diagnostics.filter((d) => d.severity === 4).length,
        };

        // Format output
        const output: DiagnosticsOutput = {
          uri,
          diagnostics: diagnostics.map((d) => ({
            range: d.range,
            severity: severityToString(d.severity),
            code: d.code,
            source: d.source,
            message: d.message,
          })),
          summary,
        };

        logger.info(`Found ${summary.total} diagnostics for ${uri}`);
        return output;
      } catch (error) {
        logger.error('sv_diagnostics error:', error);
        throw error;
      }
    }
  );
}
