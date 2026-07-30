import { useState, useCallback } from 'react';
import { useStore } from '../../store';

export function Settings() {
  const modalTokenId = useStore((s) => s.modalTokenId);
  const modalTokenSecret = useStore((s) => s.modalTokenSecret);
  const setModalCredentials = useStore((s) => s.setModalCredentials);
  const sandboxId = useStore((s) => s.sandboxId);
  const sandboxStatus = useStore((s) => s.sandboxStatus);
  const isSandboxReady = useStore((s) => s.isSandboxReady);
  const ws = useStore((s) => s.ws);

  const [tokenIdInput, setTokenIdInput] = useState(modalTokenId);
  const [tokenSecretInput, setTokenSecretInput] = useState(modalTokenSecret);
  const [saving, setSaving] = useState(false);
  const [creating, setCreating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleSaveCredentials = useCallback(() => {
    setSaving(true);
    setModalCredentials(tokenIdInput, tokenSecretInput);
    localStorage.setItem('modal_token_id', tokenIdInput);
    localStorage.setItem('modal_token_secret', tokenSecretInput);
    setStatusMessage('Credentials saved successfully');
    setTimeout(() => setStatusMessage(null), 3000);
    setSaving(false);
  }, [tokenIdInput, tokenSecretInput, setModalCredentials]);

  const handleCreateSandbox = useCallback(() => {
    if (!tokenIdInput || !tokenSecretInput) {
      setStatusMessage('Please enter Modal API credentials first');
      return;
    }
    setCreating(true);
    setStatusMessage('Creating sandbox...');

    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({
        type: 'create_sandbox',
        payload: { tokenId: tokenIdInput, tokenSecret: tokenSecretInput },
      }));
    }

    setTimeout(() => {
      setCreating(false);
      setStatusMessage('Sandbox created (simulated)');
    }, 2000);
  }, [tokenIdInput, tokenSecretInput, ws]);

  return (
    <div className="h-full flex flex-col">
      <div className="panel-header border-b border-[#1e1e2e] h-9 flex items-center px-4">
        <span>Settings</span>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        <div>
          <h3 className="text-xs font-semibold text-white/80 mb-3 uppercase tracking-wider">Modal Sandbox</h3>
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-[#6c7086] mb-1">Token ID</label>
              <input
                type="text"
                value={tokenIdInput}
                onChange={(e) => setTokenIdInput(e.target.value)}
                placeholder="Enter Modal Token ID"
                className="input text-xs"
              />
            </div>
            <div>
              <label className="block text-xs text-[#6c7086] mb-1">Token Secret</label>
              <input
                type="password"
                value={tokenSecretInput}
                onChange={(e) => setTokenSecretInput(e.target.value)}
                placeholder="Enter Modal Token Secret"
                className="input text-xs"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleSaveCredentials}
                disabled={saving}
                className="btn-primary text-xs flex-1"
              >
                {saving ? 'Saving...' : 'Save Credentials'}
              </button>
              <button
                onClick={handleCreateSandbox}
                disabled={creating || !tokenIdInput || !tokenSecretInput}
                className="btn-secondary text-xs flex-1"
              >
                {creating ? 'Creating...' : 'Create Sandbox'}
              </button>
            </div>
          </div>
        </div>

        <div className="h-px bg-[#313244]" />

        <div>
          <h3 className="text-xs font-semibold text-white/80 mb-3 uppercase tracking-wider">Sandbox Status</h3>
          <div className="bg-[#1e1e2e] rounded-lg p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6c7086]">Status</span>
              <span className={`text-xs font-medium ${isSandboxReady ? 'text-green-400' : sandboxId ? 'text-yellow-400' : 'text-[#6c7086]'}`}>
                {isSandboxReady ? 'Ready' : sandboxId ? 'Initializing' : 'Not created'}
              </span>
            </div>
            {sandboxId && (
              <div className="flex items-center justify-between">
                <span className="text-xs text-[#6c7086]">Sandbox ID</span>
                <span className="text-xs text-white/60 font-mono truncate max-w-[150px]">{sandboxId}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6c7086]">Connection</span>
              <div className="flex items-center gap-1.5">
                <div className={`w-1.5 h-1.5 rounded-full ${ws?.readyState === WebSocket.OPEN ? 'bg-green-500' : 'bg-red-500'}`} />
                <span className="text-xs text-white/60">{ws?.readyState === WebSocket.OPEN ? 'Connected' : 'Disconnected'}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#6c7086]">Resources</span>
              <span className="text-xs text-white/60">2 CPU · 8 GB RAM</span>
            </div>
          </div>
        </div>

        {statusMessage && (
          <div className="bg-accent-500/10 border border-accent-500/30 rounded-lg px-3 py-2">
            <p className="text-xs text-accent-300">{statusMessage}</p>
          </div>
        )}
      </div>
    </div>
  );
}
