#!/usr/bin/env node
/**
 * Download slang-server binary for the current platform
 */
import { execSync } from 'child_process';
import { existsSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const binDir = join(__dirname, '..', 'bin', 'slang-server');

const SLANG_SERVER_VERSION = 'v1.0.0'; // Update as needed
const GITHUB_REPO = 'MikePopoloski/slang';

async function main() {
  console.log('Checking for slang-server binary...');

  if (!existsSync(binDir)) {
    mkdirSync(binDir, { recursive: true });
  }

  const platform = process.platform;
  const arch = process.arch;

  console.log(`Platform: ${platform}, Arch: ${arch}`);
  console.log('Note: slang-server must be installed separately.');
  console.log('See: https://github.com/MikePopoloski/slang');
  console.log('Or: https://hudson-trading.github.io/slang-server/');
}

main().catch(console.error);
