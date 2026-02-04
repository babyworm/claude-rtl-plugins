import { describe, it, expect } from 'vitest';
import { getDefaultConfig } from '../../src/config/index.js';

describe('Config', () => {
  describe('getDefaultConfig', () => {
    it('should return default configuration', () => {
      const config = getDefaultConfig();

      expect(config.serverPath).toBeUndefined();
      expect(config.rootUri).toBeUndefined();
      expect(config.project).toBeDefined();
      expect(config.project?.includePaths).toEqual([]);
      expect(config.project?.defines).toEqual({});
      expect(config.project?.sources).toEqual(['**/*.sv', '**/*.svh', '**/*.v', '**/*.vh']);
      expect(config.lsp?.diagnosticSeverity).toBe('warning');
      expect(config.lsp?.maxCompletionItems).toBe(100);
    });
  });
});
