/**
 * slang-server process management
 */
import { spawn, type ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import { existsSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { createLogger, type Logger } from '@claude-plugins/shared';

const __dirname = dirname(fileURLToPath(import.meta.url));

export interface ProcessManagerOptions {
  serverPath?: string;
  args?: string[];
  env?: Record<string, string>;
  cwd?: string;
}

export interface ProcessManagerEvents {
  started: [];
  stopped: [code: number | null, signal: string | null];
  error: [error: Error];
  message: [data: Buffer];
}

export class SlangServerProcess extends EventEmitter {
  private process: ChildProcess | null = null;
  private logger: Logger;
  private options: ProcessManagerOptions;
  private messageBuffer: Buffer = Buffer.alloc(0);
  private contentLength: number = -1;

  constructor(options: ProcessManagerOptions = {}) {
    super();
    this.options = options;
    this.logger = createLogger('SlangServerProcess', 'info');
  }

  /**
   * Find the slang-server binary path
   */
  private findServerPath(): string {
    // 1. Check explicit path from options
    if (this.options.serverPath) {
      if (existsSync(this.options.serverPath)) {
        return this.options.serverPath;
      }
      throw new Error(`slang-server not found at: ${this.options.serverPath}`);
    }

    // 2. Check bundled binary
    const bundledPath = join(__dirname, '..', '..', 'bin', 'slang-server', 'slang-server');
    if (existsSync(bundledPath)) {
      return bundledPath;
    }

    // 3. Check PATH
    const pathDirs = (process.env.PATH || '').split(':');
    for (const dir of pathDirs) {
      const serverPath = join(dir, 'slang-server');
      if (existsSync(serverPath)) {
        return serverPath;
      }
    }

    // 4. Common installation locations
    const commonPaths = [
      '/usr/local/bin/slang-server',
      '/usr/bin/slang-server',
      join(process.env.HOME || '', '.local', 'bin', 'slang-server'),
    ];

    for (const p of commonPaths) {
      if (existsSync(p)) {
        return p;
      }
    }

    throw new Error(
      'slang-server not found. Please install it from: https://hudson-trading.github.io/slang-server/'
    );
  }

  /**
   * Start the slang-server process
   */
  async start(): Promise<void> {
    if (this.process) {
      this.logger.warn('Server already running');
      return;
    }

    const serverPath = this.findServerPath();
    this.logger.info(`Starting slang-server: ${serverPath}`);

    const args = this.options.args || ['--stdio'];
    const env = {
      ...process.env,
      ...this.options.env,
    };

    this.process = spawn(serverPath, args, {
      cwd: this.options.cwd || process.cwd(),
      env,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    this.process.stdout?.on('data', (data: Buffer) => {
      this.handleData(data);
    });

    this.process.stderr?.on('data', (data: Buffer) => {
      this.logger.error(`slang-server stderr: ${data.toString()}`);
    });

    this.process.on('error', (error) => {
      this.logger.error('Process error:', error);
      this.emit('error', error);
    });

    this.process.on('exit', (code, signal) => {
      this.logger.info(`slang-server exited: code=${code}, signal=${signal}`);
      this.process = null;
      this.emit('stopped', code, signal);
    });

    this.emit('started');
  }

  /**
   * Handle incoming data from the LSP server
   */
  private handleData(data: Buffer): void {
    this.messageBuffer = Buffer.concat([this.messageBuffer, data]);

    // eslint-disable-next-line no-constant-condition
    while (true) {
      if (this.contentLength === -1) {
        // Looking for headers
        const headerEnd = this.messageBuffer.indexOf('\r\n\r\n');
        if (headerEnd === -1) {
          return; // Need more data
        }

        const header = this.messageBuffer.subarray(0, headerEnd).toString('utf8');
        const match = header.match(/Content-Length: (\d+)/i);
        if (!match) {
          this.logger.error('Invalid LSP header:', header);
          this.messageBuffer = this.messageBuffer.subarray(headerEnd + 4);
          continue;
        }

        this.contentLength = parseInt(match[1], 10);
        this.messageBuffer = this.messageBuffer.subarray(headerEnd + 4);
      }

      if (this.messageBuffer.length < this.contentLength) {
        return; // Need more data
      }

      const messageData = this.messageBuffer.subarray(0, this.contentLength);
      this.messageBuffer = this.messageBuffer.subarray(this.contentLength);
      this.contentLength = -1;

      this.emit('message', messageData);
    }
  }

  /**
   * Send a message to the LSP server
   */
  send(message: object): void {
    if (!this.process?.stdin) {
      throw new Error('Server not running');
    }

    const content = JSON.stringify(message);
    const header = `Content-Length: ${Buffer.byteLength(content, 'utf8')}\r\n\r\n`;

    this.process.stdin.write(header + content);
  }

  /**
   * Stop the slang-server process
   */
  async stop(): Promise<void> {
    if (!this.process) {
      return;
    }

    this.logger.info('Stopping slang-server');

    return new Promise((resolve) => {
      if (!this.process) {
        resolve();
        return;
      }

      this.process.once('exit', () => {
        resolve();
      });

      this.process.kill('SIGTERM');

      // Force kill after timeout
      setTimeout(() => {
        if (this.process) {
          this.process.kill('SIGKILL');
        }
      }, 5000);
    });
  }

  /**
   * Check if the server is running
   */
  isRunning(): boolean {
    return this.process !== null;
  }
}
