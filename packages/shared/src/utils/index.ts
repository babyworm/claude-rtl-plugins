import type { Position, Range } from '../types/index.js';

/**
 * Convert a file path to a file URI
 */
export function pathToUri(path: string): string {
  if (path.startsWith('file://')) {
    return path;
  }
  // Handle Windows paths
  if (/^[a-zA-Z]:/.test(path)) {
    return `file:///${path.replace(/\\/g, '/')}`;
  }
  return `file://${path}`;
}

/**
 * Convert a file URI to a file path
 */
export function uriToPath(uri: string): string {
  if (!uri.startsWith('file://')) {
    return uri;
  }
  let path = uri.slice(7);
  // Handle Windows paths (file:///C:/...)
  if (/^\/[a-zA-Z]:/.test(path)) {
    path = path.slice(1);
  }
  return path;
}

/**
 * Create a Position object
 */
export function createPosition(line: number, character: number): Position {
  return { line, character };
}

/**
 * Create a Range object
 */
export function createRange(
  startLine: number,
  startChar: number,
  endLine: number,
  endChar: number
): Range {
  return {
    start: createPosition(startLine, startChar),
    end: createPosition(endLine, endChar),
  };
}

/**
 * Check if a position is within a range
 */
export function isPositionInRange(position: Position, range: Range): boolean {
  if (position.line < range.start.line || position.line > range.end.line) {
    return false;
  }
  if (position.line === range.start.line && position.character < range.start.character) {
    return false;
  }
  if (position.line === range.end.line && position.character > range.end.character) {
    return false;
  }
  return true;
}
