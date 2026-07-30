import express from 'express';
import cors from 'cors';
import path from 'path';
import http from 'http';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { ptyManager, PTYSession } from './pty.js';
import { ModalClient } from './modal.js';
import { createWorkspaceManager } from './workspace.js';
const workspaceManager = createWorkspaceManager(ptyManager);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distPath = path.resolve(__dirname, '../dist');

const app = express();
const PORT = parseInt(process.env.PORT || '4000', 10);

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static(distPath));

const server = http.createServer(app);

const wss = new WebSocketServer({ server, path: '/ws' });

interface ClientSession {
  ws: WebSocket;
  workspaceId?: string;
  ptySession?: PTYSession;
  alive: boolean;
  lastHeartbeat: number;
}

const clients: Map<WebSocket, ClientSession> = new Map();

wss.on('connection', (ws: WebSocket) => {
  const session: ClientSession = {
    ws,
    alive: true,
    lastHeartbeat: Date.now(),
  };
  clients.set(ws, session);

  ws.send(JSON.stringify({ type: 'connected', payload: { message: 'Connected to Lay-Edit server' } }));

  ws.on('message', (raw: Buffer) => {
    try {
      const msg = JSON.parse(raw.toString());
      handleMessage(ws, session, msg);
    } catch (err) {
      ws.send(JSON.stringify({ type: 'error', payload: { message: `Invalid message: ${err}` } }));
    }
  });

  ws.on('close', () => {
    clients.delete(ws);
  });

  ws.on('pong', () => {
    session.alive = true;
    session.lastHeartbeat = Date.now();
  });
});

const heartbeatInterval = setInterval(() => {
  for (const [ws, session] of clients) {
    if (!session.alive) {
      ws.terminate();
      clients.delete(ws);
      continue;
    }
    session.alive = false;
    ws.ping();
  }
}, 30000);

function handleMessage(ws: WebSocket, session: ClientSession, msg: any): void {
  const { type, payload } = msg;

  switch (type) {
    case 'heartbeat':
      ws.send(JSON.stringify({ type: 'heartbeat', payload: { time: Date.now() } }));
      break;

    case 'create_workspace': {
      const name = payload?.name || 'Untitled';
      const workspace = workspaceManager.createWorkspace(name);
      session.workspaceId = workspace.id;
      ws.send(JSON.stringify({ type: 'workspace_created', payload: workspace }));
      break;
    }

    case 'get_workspaces': {
      const workspaces = workspaceManager.getAllWorkspaces();
      ws.send(JSON.stringify({ type: 'workspaces', payload: workspaces }));
      break;
    }

    case 'select_workspace': {
      const { workspaceId } = payload || {};
      if (workspaceId) {
        const workspace = workspaceManager.getWorkspace(workspaceId);
        if (workspace) {
          session.workspaceId = workspaceId;
          ws.send(JSON.stringify({ type: 'workspace_selected', payload: workspace }));
        } else {
          ws.send(JSON.stringify({ type: 'error', payload: { message: `Workspace ${workspaceId} not found` } }));
        }
      }
      break;
    }

    case 'delete_workspace': {
      const { workspaceId } = payload || {};
      if (workspaceId) {
        workspaceManager.deleteWorkspace(workspaceId);
        ws.send(JSON.stringify({ type: 'workspace_deleted', payload: { workspaceId } }));
      }
      break;
    }

    case 'update_workspace': {
      const { workspaceId, updates } = payload || {};
      if (workspaceId && updates) {
        const updated = workspaceManager.updateWorkspace(workspaceId, updates);
        if (updated) {
          ws.send(JSON.stringify({ type: 'workspace_updated', payload: updated }));
        }
      }
      break;
    }

    case 'create_sandbox': {
      const { tokenId, tokenSecret, workspaceId } = payload || {};
      if (!tokenId || !tokenSecret) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Modal API credentials required' } }));
        return;
      }
      const client = new ModalClient(tokenId, tokenSecret);
      client.createSandbox()
        .then((sandbox) => {
          if (workspaceId) {
            workspaceManager.setSandbox(workspaceId, sandbox.sandbox_id, tokenId, tokenSecret);
          }
          ws.send(JSON.stringify({
            type: 'sandbox_created',
            payload: { sandboxId: sandbox.sandbox_id, status: sandbox.status },
          }));
        })
        .catch((err) => {
          ws.send(JSON.stringify({ type: 'error', payload: { message: `Sandbox creation failed: ${err.message}` } }));
        });
      break;
    }

    case 'sandbox_status': {
      const { tokenId, tokenSecret, sandboxId } = payload || {};
      if (!tokenId || !tokenSecret || !sandboxId) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Missing parameters' } }));
        return;
      }
      const client = new ModalClient(tokenId, tokenSecret);
      client.getSandbox(sandboxId)
        .then((sandbox) => {
          ws.send(JSON.stringify({
            type: 'sandbox_status',
            payload: { sandboxId: sandbox.sandbox_id, status: sandbox.status },
          }));
        })
        .catch((err) => {
          ws.send(JSON.stringify({ type: 'error', payload: { message: err.message } }));
        });
      break;
    }

    case 'stop_sandbox': {
      const { tokenId, tokenSecret, sandboxId } = payload || {};
      if (!tokenId || !tokenSecret || !sandboxId) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Missing parameters' } }));
        return;
      }
      const client = new ModalClient(tokenId, tokenSecret);
      client.stopSandbox(sandboxId)
        .then(() => {
          ws.send(JSON.stringify({ type: 'sandbox_stopped', payload: { sandboxId } }));
        })
        .catch((err) => {
          ws.send(JSON.stringify({ type: 'error', payload: { message: err.message } }));
        });
      break;
    }

    case 'create_pty': {
      const { workspaceId } = payload || {};
      const ptySession = ptyManager.createSession();
      session.ptySession = ptySession;
      if (workspaceId) {
        workspaceManager.setPTYSession(workspaceId, ptySession.id);
      }
      ptySession.setCallback((event) => {
        if (ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({
            type: 'pty_output',
            payload: { sessionId: ptySession.id, event },
          }));
        }
      });
      ws.send(JSON.stringify({
        type: 'pty_created',
        payload: { sessionId: ptySession.id, pid: ptySession.pid },
      }));
      break;
    }

    case 'pty_input': {
      const { data, sessionId } = payload || {};
      const pty = session.ptySession || (sessionId ? ptyManager.getSession(sessionId) : undefined);
      if (pty) {
        pty.write(data);
      }
      break;
    }

    case 'pty_resize': {
      const { cols, rows, sessionId } = payload || {};
      const pty = session.ptySession || (sessionId ? ptyManager.getSession(sessionId) : undefined);
      if (pty && cols && rows) {
        pty.resize(cols, rows);
      }
      break;
    }

    case 'list_files': {
      const { path: dirPath = '/' } = payload || {};
      const pty = session.ptySession;
      if (!pty) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'No PTY session' } }));
        return;
      }

      const sanitizedPath = sanitizePath(dirPath);
      if (sanitizedPath === null) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid path' } }));
        return;
      }

      const escapedPath = sanitizedPath.replace(/\\/g, '\\\\').replace(/'/g, "'\\''");
      const cmd = `find '${escapedPath}' -maxdepth 1 -not -name '.*' 2>/dev/null | head -10000`;

      const result = ptyManager.createSession({
        cwd: sanitizedPath,
        env: { ...process.env as any },
      });

      const output: string[] = [];
      result.setCallback((event) => {
        if (event.type === 'data' && event.content) {
          output.push(event.content);
        }
        if (event.type === 'exit') {
          result.kill();
          const files = parseFindOutput(output.join(''), sanitizedPath);
          ws.send(JSON.stringify({ type: 'files_listed', payload: { path: sanitizedPath, files } }));
        }
      });

      result.write(cmd + '\nexit\n');
      setTimeout(() => {
        result.kill();
        if (output.length === 0) {
          ws.send(JSON.stringify({ type: 'files_listed', payload: { path: sanitizedPath, files: [] } }));
        }
      }, 10000);
      break;
    }

    case 'read_file': {
      const { path: filePath } = payload || {};
      if (!filePath) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'File path required' } }));
        return;
      }
      const sanitizedPath = sanitizePath(filePath);
      if (sanitizedPath === null) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid path' } }));
        return;
      }

      const pty = ptyManager.createSession();
      const output: string[] = [];
      const originalCallback = pty.setCallback.bind(pty);
      pty.setCallback((event) => {
        if (event.type === 'data' && event.content) {
          output.push(event.content);
        }
        if (event.type === 'exit') {
          pty.kill();
          const content = output.join('').replace(/^.*\n/, '').replace(/\n$/, '');
          ws.send(JSON.stringify({
            type: 'file_read',
            payload: { path: sanitizedPath, content },
          }));
        }
      });

      const escapedPath = sanitizedPath.replace(/\\/g, '\\\\').replace(/'/g, "'\\''");
      pty.write(`cat '${escapedPath}' 2>/dev/null\nexit\n`);
      setTimeout(() => {
        pty.kill();
        if (output.length === 0) {
          ws.send(JSON.stringify({
            type: 'file_read',
            payload: { path: sanitizedPath, content: '' },
          }));
        }
      }, 10000);
      break;
    }

    case 'write_file': {
      const { path: filePath, content } = payload || {};
      if (!filePath) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'File path required' } }));
        return;
      }
      const sanitizedPath = sanitizePath(filePath);
      if (sanitizedPath === null) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid path' } }));
        return;
      }

      const pty = ptyManager.createSession();
      pty.setCallback((event) => {
        if (event.type === 'exit') {
          pty.kill();
          ws.send(JSON.stringify({
            type: 'file_written',
            payload: { path: sanitizedPath },
          }));
        }
      });

      const escapedPath = sanitizedPath.replace(/\\/g, '\\\\').replace(/'/g, "'\\''");
      const escapedContent = content.replace(/\\/g, '\\\\').replace(/'/g, "'\\''").replace(/\n/g, '\\n');
      pty.write(`mkdir -p "$(dirname '${escapedPath}')" 2>/dev/null\n`);
      pty.write(`cat > '${escapedPath}' << 'LAYENDOFFILE'\n${content}\nLAYENDOFFILE\nexit\n`);
      setTimeout(() => pty.kill(), 10000);
      break;
    }

    case 'create_file': {
      const { path: filePath } = payload || {};
      if (!filePath) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'File path required' } }));
        return;
      }
      const sanitizedPath = sanitizePath(filePath);
      if (sanitizedPath === null) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid path' } }));
        return;
      }

      const pty = ptyManager.createSession();
      pty.setCallback((event) => {
        if (event.type === 'exit') {
          pty.kill();
          ws.send(JSON.stringify({ type: 'file_created', payload: { path: sanitizedPath } }));
        }
      });

      const escapedPath = sanitizedPath.replace(/\\/g, '\\\\').replace(/'/g, "'\\''");
      pty.write(`mkdir -p "$(dirname '${escapedPath}')" 2>/dev/null && touch '${escapedPath}'\nexit\n`);
      setTimeout(() => pty.kill(), 10000);
      break;
    }

    case 'create_directory': {
      const { path: dirPath } = payload || {};
      if (!dirPath) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Directory path required' } }));
        return;
      }
      const sanitizedPath = sanitizePath(dirPath);
      if (sanitizedPath === null) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid path' } }));
        return;
      }

      const pty = ptyManager.createSession();
      pty.setCallback((event) => {
        if (event.type === 'exit') {
          pty.kill();
          ws.send(JSON.stringify({ type: 'directory_created', payload: { path: sanitizedPath } }));
        }
      });

      const escapedPath = sanitizedPath.replace(/\\/g, '\\\\').replace(/'/g, "'\\''");
      pty.write(`mkdir -p '${escapedPath}'\nexit\n`);
      setTimeout(() => pty.kill(), 10000);
      break;
    }

    case 'delete_path': {
      const { path: deletePath } = payload || {};
      if (!deletePath) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Path required' } }));
        return;
      }
      const sanitizedPath = sanitizePath(deletePath);
      if (sanitizedPath === null) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid path' } }));
        return;
      }

      const pty = ptyManager.createSession();
      pty.setCallback((event) => {
        if (event.type === 'exit') {
          pty.kill();
          ws.send(JSON.stringify({ type: 'path_deleted', payload: { path: sanitizedPath } }));
        }
      });

      const escapedPath = sanitizedPath.replace(/\\/g, '\\\\').replace(/'/g, "'\\''");
      pty.write(`rm -rf '${escapedPath}'\nexit\n`);
      setTimeout(() => pty.kill(), 10000);
      break;
    }

    case 'rename_path': {
      const { path: oldPath, newPath } = payload || {};
      if (!oldPath || !newPath) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Both old and new paths required' } }));
        return;
      }
      const sanitizedOld = sanitizePath(oldPath);
      const sanitizedNew = sanitizePath(newPath);
      if (sanitizedOld === null || sanitizedNew === null) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Invalid path' } }));
        return;
      }

      const pty = ptyManager.createSession();
      pty.setCallback((event) => {
        if (event.type === 'exit') {
          pty.kill();
          ws.send(JSON.stringify({
            type: 'path_renamed',
            payload: { oldPath: sanitizedOld, newPath: sanitizedNew },
          }));
        }
      });

      const escapedOld = sanitizedOld.replace(/\\/g, '\\\\').replace(/'/g, "'\\''");
      const escapedNew = sanitizedNew.replace(/\\/g, '\\\\').replace(/'/g, "'\\''");
      pty.write(`mkdir -p "$(dirname '${escapedNew}')" 2>/dev/null && mv '${escapedOld}' '${escapedNew}'\nexit\n`);
      setTimeout(() => pty.kill(), 10000);
      break;
    }

    case 'exec_command': {
      const { command, cwd } = payload || {};
      if (!command) {
        ws.send(JSON.stringify({ type: 'error', payload: { message: 'Command required' } }));
        return;
      }

      const pty = ptyManager.createSession({ cwd });
      const output: string[] = [];
      pty.setCallback((event) => {
        if (event.type === 'data' && event.content) {
          output.push(event.content);
        }
        if (event.type === 'exit') {
          pty.kill();
          ws.send(JSON.stringify({
            type: 'command_result',
            payload: { stdout: output.join(''), exitCode: event.exitCode },
          }));
        }
      });
      pty.write(command + '\nexit\n');
      setTimeout(() => {
        pty.kill();
        if (output.length === 0) {
          ws.send(JSON.stringify({
            type: 'command_result',
            payload: { stdout: '', exitCode: -1, error: 'Timeout' },
          }));
        }
      }, 30000);
      break;
    }

    default:
      ws.send(JSON.stringify({ type: 'error', payload: { message: `Unknown message type: ${type}` } }));
  }
}

function sanitizePath(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  if (input.includes('\0')) return null;
  if (input.includes('..')) return null;
  if (input.length > 4096) return null;
  return input;
}

function parseFindOutput(output: string, basePath: string): any[] {
  const lines = output.split('\n').filter((l) => l.trim());
  const files: any[] = [];
  for (const line of lines) {
    const relativePath = line.replace(basePath, '').replace(/^\//, '');
    if (!relativePath) continue;
    files.push({
      name: relativePath.split('/').pop() || relativePath,
      path: line,
      type: 'file',
    });
  }
  return files;
}

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', uptime: process.uptime() });
});

app.get('/api/workspaces', (_req, res) => {
  res.json(workspaceManager.getAllWorkspaces());
});

app.get('/api/workspaces/:id', (req, res) => {
  const ws = workspaceManager.getWorkspace(req.params.id);
  if (ws) {
    res.json(ws);
  } else {
    res.status(404).json({ error: 'Workspace not found' });
  }
});

app.get('*', (_req, res) => {
  res.sendFile(path.join(distPath, 'index.html'));
});

server.listen(PORT, () => {
  console.log(`Lay-Edit server running on http://localhost:${PORT}`);
  console.log(`WebSocket available at ws://localhost:${PORT}/ws`);
});

process.on('SIGTERM', () => {
  clearInterval(heartbeatInterval);
  ptyManager.destroyAll();
  server.close();
});

process.on('SIGINT', () => {
  clearInterval(heartbeatInterval);
  ptyManager.destroyAll();
  server.close();
});
