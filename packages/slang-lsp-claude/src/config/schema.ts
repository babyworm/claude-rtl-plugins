/**
 * Configuration schema using Zod
 */
import { z } from 'zod';

export const ProjectConfigSchema = z.object({
  includePaths: z.array(z.string()).optional(),
  defines: z.record(z.string()).optional(),
  sources: z.array(z.string()).optional(),
  libraries: z.array(z.string()).optional(),
});

export const LSPConfigSchema = z.object({
  diagnosticSeverity: z.enum(['error', 'warning', 'info', 'hint']).optional(),
  maxCompletionItems: z.number().positive().optional(),
});

export const ConfigSchema = z.object({
  serverPath: z.string().optional(),
  rootUri: z.string().optional(),
  project: ProjectConfigSchema.optional(),
  lsp: LSPConfigSchema.optional(),
});

export type ProjectConfig = z.infer<typeof ProjectConfigSchema>;
export type LSPConfig = z.infer<typeof LSPConfigSchema>;
export type Config = z.infer<typeof ConfigSchema>;
