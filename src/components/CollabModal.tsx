import { useState } from 'react';
import { Check, Copy, Plus, Users, X } from 'lucide-react';
import type { ConnectionStatus } from '../hooks/useCollaboration';
import type { Collaborator } from '../shared/types';
import { LANGUAGE_META } from '../shared/types';

interface CollabModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: string;
  selfId: string | null;
  displayName: string;
  status: ConnectionStatus;
  collaborators: Collaborator[];
  onUpdateDisplayName: (name: string) => void;
  onJoinRoom: (roomId: string) => boolean;
  onCreateNewRoom: () => void;
}

const STATUS_LABELS: Record<ConnectionStatus, string> = {
  connected: 'Connected to room server',
  connecting: 'Connecting...',
  reconnecting: 'Reconnecting...',
  offline: 'Disconnected',
};

export function CollabModal({
  isOpen,
  onClose,
  roomId,
  selfId,
  displayName,
  status,
  collaborators,
  onUpdateDisplayName,
  onJoinRoom,
  onCreateNewRoom,
}: CollabModalProps) {
  const [nameInput, setNameInput] = useState(displayName);
  const [joinInput, setJoinInput] = useState('');
  const [joinError, setJoinError] = useState('');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const shareUrl = `${window.location.origin}${window.location.pathname}?room=${encodeURIComponent(roomId)}`;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateDisplayName(nameInput);
  };

  const handleJoinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = onJoinRoom(joinInput);
    if (!ok) {
      setJoinError('Enter 3 to 32 letters, numbers, dashes, or underscores.');
      return;
    }
    setJoinError('');
    setJoinInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-[1px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="collab-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <h2 id="collab-dialog-title" className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Collaborative Room
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close collaboration dialog"
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Room Invite Link */}
          <div className="space-y-2">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Room <span className="font-mono">{roomId}</span>
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {STATUS_LABELS[status]}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                aria-label="Shareable room link"
                value={shareUrl}
                className="flex-1 min-w-0 font-mono text-xs px-3 py-2 rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 text-slate-700 dark:text-slate-300"
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="px-3 py-2 rounded-md text-xs font-medium bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Copied' : 'Copy link'}</span>
              </button>
            </div>
            <button
              type="button"
              onClick={onCreateNewRoom}
              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Create a fresh room
            </button>
          </div>

          {/* Your Display Name */}
          <form onSubmit={handleNameSubmit} className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800">
            <label htmlFor="display-name-input" className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
              Your display name
            </label>
            <div className="flex items-center gap-2">
              <input
                id="display-name-input"
                type="text"
                maxLength={28}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="flex-1 min-w-0 text-sm px-3 py-2 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                Update
              </button>
            </div>
          </form>

          {/* Join Another Room */}
          <form onSubmit={handleJoinSubmit} className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800">
            <label htmlFor="join-room-input" className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
              Join another room
            </label>
            <div className="flex items-center gap-2">
              <input
                id="join-room-input"
                type="text"
                value={joinInput}
                onChange={(e) => setJoinInput(e.target.value)}
                placeholder="Enter room code (e.g. algo-pair)"
                className="flex-1 min-w-0 font-mono text-xs px-3 py-2 rounded-md border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
              <button
                type="submit"
                className="px-3.5 py-2 rounded-md text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                Join room
              </button>
            </div>
            {joinError && <p className="text-xs text-red-600 dark:text-red-400">{joinError}</p>}
          </form>

          {/* Active Collaborators */}
          <div className="space-y-2.5 pt-4 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Active in this room ({collaborators.length})
            </h3>
            {collaborators.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Connecting to presence list...
              </p>
            ) : (
              <ul className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {collaborators.map((c) => {
                  const isYou = c.clientId === selfId;
                  return (
                    <li key={c.clientId} className="flex items-center justify-between py-2 text-xs">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: c.color }}
                          aria-hidden="true"
                        />
                        <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {c.name}{isYou ? ' (you)' : ''}
                        </span>
                      </div>
                      <span className="text-slate-500 dark:text-slate-400 font-mono tabular-nums whitespace-nowrap ml-3">
                        {LANGUAGE_META[c.language].label} · Line {c.cursorLine}
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
