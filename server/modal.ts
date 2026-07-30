

const MODAL_API = 'https://api.modal.com/v1';

interface SandboxSpec {
  app_id?: string;
  task_id?: string;
  image: string;
  command: string[];
  cpu: number;
  memory: number;
  timeout_secs: number;
  env?: Record<string, string>;
}

interface SandboxResponse {
  sandbox_id: string;
  status: string;
  url: string;
}

export class ModalClient {
  private tokenId: string;
  private tokenSecret: string;

  constructor(tokenId: string, tokenSecret: string) {
    this.tokenId = tokenId;
    this.tokenSecret = tokenSecret;
  }

  private get authHeader(): string {
    return `Basic ${Buffer.from(`${this.tokenId}:${this.tokenSecret}`).toString('base64')}`;
  }

  async createSandbox(env: Record<string, string> = {}): Promise<SandboxResponse> {
    const spec: SandboxSpec = {
      image: 'ubuntu:22.04',
      command: ['/bin/bash', '-c', 'sleep 36000'],
      cpu: 2,
      memory: 8192,
      timeout_secs: 36000,
      env: {
        TERM: 'xterm-256color',
        ...env,
      },
    };

    const res = await fetch(`${MODAL_API}/sandboxes`, {
      method: 'POST',
      headers: {
        Authorization: this.authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(spec),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Modal API error ${res.status}: ${text}`);
    }

    return res.json() as Promise<SandboxResponse>;
  }

  async getSandbox(sandboxId: string): Promise<SandboxResponse> {
    const res = await fetch(`${MODAL_API}/sandboxes/${sandboxId}`, {
      headers: { Authorization: this.authHeader },
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Modal API error ${res.status}: ${text}`);
    }

    return res.json() as Promise<SandboxResponse>;
  }

  async stopSandbox(sandboxId: string): Promise<void> {
    const res = await fetch(`${MODAL_API}/sandboxes/${sandboxId}`, {
      method: 'DELETE',
      headers: { Authorization: this.authHeader },
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Modal API error ${res.status}: ${text}`);
    }
  }

  async execCommand(sandboxId: string, command: string[]): Promise<{ stdout: string; stderr: string; exit_code: number }> {
    const res = await fetch(`${MODAL_API}/sandboxes/${sandboxId}/exec`, {
      method: 'POST',
      headers: {
        Authorization: this.authHeader,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ command, wait: true }),
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Modal API error ${res.status}: ${text}`);
    }

    return res.json() as Promise<{ stdout: string; stderr: string; exit_code: number }>;
  }

  getExecWebSocketUrl(sandboxId: string, env: Record<string, string> = {}): string {
    const envParam = encodeURIComponent(JSON.stringify(env));
    return `wss://api.modal.com/v1/sandboxes/${sandboxId}/exec?env=${envParam}`;
  }
}

export function createModalClient(tokenId: string, tokenSecret: string): ModalClient {
  return new ModalClient(tokenId, tokenSecret);
}
