import React from 'react';
import { MessageSquare, Plus, Trash2, Edit2, X, Check } from 'lucide-react';
import { clsx } from 'clsx';

interface Session {
  id: string;
  title: string;
  createdAt: number;
}

interface SidebarProps {
  sessions: Record<string, Session>;
  currentSessionId: string | null;
  onSwitchSession: (id: string) => void;
  onCreateSession: () => void;
  onDeleteSession: (id: string) => void;
  onRenameSession: (id: string, newTitle: string) => void;
}

export function Sidebar({
  sessions,
  currentSessionId,
  onSwitchSession,
  onCreateSession,
  onDeleteSession,
  onRenameSession
}: SidebarProps) {
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editTitle, setEditTitle] = React.useState('');

  const sortedSessions = Object.values(sessions).sort((a, b) => b.createdAt - a.createdAt);

  const startEditing = (session: Session, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(session.id);
    setEditTitle(session.title);
  };

  const saveEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (editingId && editTitle.trim()) {
      onRenameSession(editingId, editTitle.trim());
      setEditingId(null);
    }
  };

  const cancelEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingId(null);
  };

  return (
    <div className="w-64 bg-gray-900 border-r border-gray-800 flex flex-col h-full">
      <div className="p-4">
        <button
          onClick={onCreateSession}
          className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white p-3 rounded-lg transition-colors"
        >
          <Plus size={20} />
          <span>New Chat</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        {sortedSessions.map(session => (
          <div
            key={session.id}
            onClick={() => onSwitchSession(session.id)}
            className={clsx(
              "group flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors",
              currentSessionId === session.id
                ? "bg-gray-800 text-white"
                : "text-gray-400 hover:bg-gray-800/50 hover:text-gray-200"
            )}
          >
            <MessageSquare size={18} />

            {editingId === session.id ? (
              <div className="flex-1 flex items-center gap-1" onClick={e => e.stopPropagation()}>
                <input
                  type="text"
                  value={editTitle}
                  onChange={e => setEditTitle(e.target.value)}
                  className="flex-1 bg-gray-900 border border-gray-700 rounded px-1 py-0.5 text-sm text-white focus:outline-none focus:border-blue-500"
                  autoFocus
                  onKeyDown={e => {
                    if (e.key === 'Enter') saveEdit(e as any);
                    if (e.key === 'Escape') cancelEdit(e as any);
                  }}
                />
                <button onClick={saveEdit} className="text-green-500 hover:text-green-400">
                  <Check size={14} />
                </button>
                <button onClick={cancelEdit} className="text-red-500 hover:text-red-400">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <>
                <span className="flex-1 truncate text-sm">{session.title}</span>
                <div className="hidden group-hover:flex items-center gap-1">
                  <button
                    onClick={(e) => startEditing(session, e)}
                    className="p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-white"
                  >
                    <Edit2 size={14} />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      if (confirm('Delete this chat?')) onDeleteSession(session.id);
                    }}
                    className="p-1 hover:bg-gray-700 rounded text-gray-400 hover:text-red-400"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
