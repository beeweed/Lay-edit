import { useEffect } from 'react';
import { Layout } from './components/Layout/Layout';
import { useWebSocket } from './hooks/useWebSocket';
import { useStore } from './store';

export default function App() {
  const { connect, isConnected } = useWebSocket();
  const theme = useStore((s) => s.theme);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.classList.toggle('light', theme === 'light');
  }, [theme]);

  useEffect(() => {
    const savedTokenId = localStorage.getItem('modal_token_id');
    const savedTokenSecret = localStorage.getItem('modal_token_secret');
    if (savedTokenId && savedTokenSecret) {
      useStore.getState().setModalCredentials(savedTokenId, savedTokenSecret);
    }
  }, []);

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#11111b]">
        <div className="flex flex-col items-center gap-6">
          <div className="relative">
            <div className="w-16 h-16 border-2 border-surface-700 rounded-xl flex items-center justify-center">
              <svg className="w-8 h-8 text-accent-500 animate-pulse-slow" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
            </div>
          </div>
          <div className="text-center">
            <h2 className="text-lg font-semibold text-white mb-1">Connecting to Lay-Edit</h2>
            <p className="text-sm text-surface-500">Establishing secure connection...</p>
          </div>
          <div className="flex gap-1.5">
            <div className="w-2 h-2 bg-accent-500 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
            <div className="w-2 h-2 bg-accent-500 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
            <div className="w-2 h-2 bg-accent-500 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
          </div>
          <button
            onClick={connect}
            className="btn-primary mt-4"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return <Layout />;
}
