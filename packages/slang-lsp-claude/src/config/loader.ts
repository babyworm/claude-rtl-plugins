/**
 * Configuration loader
 */
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { createLogger } from '@claude-plugins/shared';
import { ConfigSchema, type Config } from './schema.js';

const CONFIG_FILES = [
  '.slang-lsp.json',
  '.slang-lsp.config.json',
  'slang-lsp.config.json',
];

const logger = createLogger('ConfigLoader', 'info');

/**
 * Find and load configuration file
 */
export function loadConfig(cwd: string = process.cwd()): Config {
  // Try to find config file
  for (const filename of CONFIG_FILES) {
    const configPath = join(cwd, filename);
    if (existsSync(configPath)) {
      try {
        const content = readFileSync(configPath, 'utf8');
        const parsed = JSON.parse(content);
        const config = ConfigSchema.parse(parsed);
        logger.info(`Loaded config from: ${configPath}`);
        return config;
      } catch (error) {
        logger.warn(`Failed to load config from ${configPath}:`, error);
      }
    }
  }

  // Return default config
  logger.info('Using default configuration');
  return getDefaultConfig();
}

/**
 * Get default configuration
 */
export function getDefaultConfig(): Config {
  return {
    serverPath: undefined, // Auto-detect
    rootUri: undefined, // Use cwd
    project: {
      includePaths: [],
      defines: {},
      sources: ['**/*.sv', '**/*.svh', '**/*.v', '**/*.vh'],
      libraries: [],
    },
    lsp: {
      diagnosticSeverity: 'warning',
      maxCompletionItems: 100,
    },
  };
}

/**
 * Merge configurations
 */
export function mergeConfig(base: Config, override: Partial<Config>): Config {
  return {
    ...base,
    ...override,
    project: {
      ...base.project,
      ...override.project,
    },
    lsp: {
      ...base.lsp,
      ...override.lsp,
    },
  };
}
