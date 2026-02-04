import { describe, it, expect } from 'vitest';
import {
  pathToUri,
  uriToPath,
  createPosition,
  createRange,
  isPositionInRange,
} from '@claude-plugins/shared';

describe('pathToUri', () => {
  it('should convert Unix path to URI', () => {
    expect(pathToUri('/home/user/file.sv')).toBe('file:///home/user/file.sv');
  });

  it('should not modify existing URIs', () => {
    const uri = 'file:///home/user/file.sv';
    expect(pathToUri(uri)).toBe(uri);
  });

  it('should handle Windows paths', () => {
    expect(pathToUri('C:\\Users\\file.sv')).toBe('file:///C:/Users/file.sv');
  });
});

describe('uriToPath', () => {
  it('should convert URI to Unix path', () => {
    expect(uriToPath('file:///home/user/file.sv')).toBe('/home/user/file.sv');
  });

  it('should handle non-URI paths', () => {
    expect(uriToPath('/home/user/file.sv')).toBe('/home/user/file.sv');
  });
});

describe('createPosition', () => {
  it('should create a position object', () => {
    const pos = createPosition(10, 5);
    expect(pos).toEqual({ line: 10, character: 5 });
  });
});

describe('createRange', () => {
  it('should create a range object', () => {
    const range = createRange(1, 0, 1, 10);
    expect(range).toEqual({
      start: { line: 1, character: 0 },
      end: { line: 1, character: 10 },
    });
  });
});

describe('isPositionInRange', () => {
  const range = createRange(5, 10, 10, 20);

  it('should return true for position inside range', () => {
    expect(isPositionInRange(createPosition(7, 15), range)).toBe(true);
  });

  it('should return false for position before range', () => {
    expect(isPositionInRange(createPosition(4, 0), range)).toBe(false);
  });

  it('should return false for position after range', () => {
    expect(isPositionInRange(createPosition(11, 0), range)).toBe(false);
  });

  it('should return true for position at start', () => {
    expect(isPositionInRange(createPosition(5, 10), range)).toBe(true);
  });

  it('should return true for position at end', () => {
    expect(isPositionInRange(createPosition(10, 20), range)).toBe(true);
  });
});
