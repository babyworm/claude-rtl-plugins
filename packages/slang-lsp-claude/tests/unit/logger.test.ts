import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createLogger } from '@claude-plugins/shared';

describe('Logger', () => {
  const originalConsole = { ...console };

  beforeEach(() => {
    console.log = vi.fn();
    console.warn = vi.fn();
    console.error = vi.fn();
  });

  afterEach(() => {
    console.log = originalConsole.log;
    console.warn = originalConsole.warn;
    console.error = originalConsole.error;
  });

  it('should log info messages', () => {
    const logger = createLogger('Test', 'info');
    logger.info('test message');
    expect(console.log).toHaveBeenCalled();
  });

  it('should log warn messages', () => {
    const logger = createLogger('Test', 'info');
    logger.warn('test warning');
    expect(console.warn).toHaveBeenCalled();
  });

  it('should log error messages', () => {
    const logger = createLogger('Test', 'info');
    logger.error('test error');
    expect(console.error).toHaveBeenCalled();
  });

  it('should not log debug when minLevel is info', () => {
    const logger = createLogger('Test', 'info');
    logger.debug('test debug');
    expect(console.log).not.toHaveBeenCalled();
  });

  it('should log debug when minLevel is debug', () => {
    const logger = createLogger('Test', 'debug');
    logger.debug('test debug');
    expect(console.log).toHaveBeenCalled();
  });
});
