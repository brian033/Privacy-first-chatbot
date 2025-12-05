import React, { useEffect, useRef } from 'react';
import clsx from 'clsx';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
}

interface ChatHistoryProps {
  messages: Message[];
}

export function ChatHistory({ messages }: ChatHistoryProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4">
      {messages.map((msg) => (
        <div
          key={msg.id}
          className={clsx(
            "max-w-[80%] p-4 rounded-2xl",
            msg.role === 'user'
              ? "ml-auto bg-blue-600 text-white rounded-br-none"
              : "mr-auto bg-gray-800 text-gray-100 rounded-bl-none"
          )}
        >
          <div className="whitespace-pre-wrap">{msg.content}</div>
        </div>
      ))}
      <div ref={bottomRef} />
    </div>
  );
}
