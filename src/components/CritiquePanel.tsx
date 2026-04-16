'use client';

import { useState, useRef, useEffect } from 'react';

interface Message {
  role: 'user' | 'assistant';
  content: string;
  _isDiagram?: boolean;
}

interface CritiquePanelProps {
  streamedText: string;
  isStreaming: boolean;
  messages: Message[];
  onSendFollowUp: (question: string) => void;
  onHelpful: (helpful: boolean) => void;
  feedbackGiven: boolean;
}

export function CritiquePanel({
  streamedText,
  isStreaming,
  messages,
  onSendFollowUp,
  onHelpful,
  feedbackGiven,
}: CritiquePanelProps) {
  const [input, setInput] = useState('');
  const bottomRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom as new content streams in
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [streamedText, messages.length]);

  const handleSend = () => {
    const q = input.trim();
    if (!q || isStreaming) return;
    setInput('');
    onSendFollowUp(q);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // Conversation messages (exclude the hidden diagram sentinel)
  const visibleMessages = messages.filter((m) => !m._isDiagram);

  if (!isStreaming && streamedText === '' && visibleMessages.length === 0) {
    return (
      <div className="w-80 bg-white border-l border-gray-200 p-4 flex items-center justify-center text-gray-400 text-sm">
        Click &ldquo;Analyze Design&rdquo; to see feedback
      </div>
    );
  }

  return (
    <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
      <div className="px-4 py-3 border-b border-gray-100 flex items-center gap-2">
        <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider flex-1">
          AI Review
        </h2>
        {isStreaming && (
          <span className="flex items-center gap-1 text-xs text-indigo-500">
            <span className="animate-pulse">●</span> Analyzing...
          </span>
        )}
      </div>

      {/* Scrollable message area */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-4 min-h-0">
        {/* Show conversation history (assistant turns only, skip diagram msg) */}
        {visibleMessages.map((msg, i) => (
          <div key={i}>
            {msg.role === 'user' ? (
              <div className="flex justify-end">
                <div className="bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 max-w-[90%]">
                  <p className="text-xs text-indigo-800 whitespace-pre-wrap">{msg.content}</p>
                </div>
              </div>
            ) : (
              <div className="text-xs text-gray-700 whitespace-pre-wrap leading-relaxed">
                {msg.content}
              </div>
            )}
          </div>
        ))}

        {/* Current streaming text */}
        {streamedText && (
          <div className="text-xs text-gray-700 whitespace-pre-wrap leading-relaxed">
            {streamedText}
            {isStreaming && <span className="animate-pulse text-indigo-400"> ▌</span>}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Feedback */}
      {!isStreaming && streamedText && visibleMessages.length === 1 && (
        <div className="px-4 py-2 border-t border-gray-100">
          {feedbackGiven ? (
            <p className="text-xs text-gray-400 text-center">Thanks for your feedback!</p>
          ) : (
            <div className="flex items-center justify-center gap-2">
              <span className="text-xs text-gray-500">Helpful?</span>
              <button
                onClick={() => onHelpful(true)}
                className="px-3 py-0.5 text-xs bg-green-50 hover:bg-green-100 border border-green-200 rounded-full"
              >
                👍
              </button>
              <button
                onClick={() => onHelpful(false)}
                className="px-3 py-0.5 text-xs bg-red-50 hover:bg-red-100 border border-red-200 rounded-full"
              >
                👎
              </button>
            </div>
          )}
        </div>
      )}

      {/* Follow-up input */}
      <div className="px-3 py-3 border-t border-gray-100">
        <div className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isStreaming}
            placeholder={isStreaming ? 'Waiting for response...' : 'Ask a follow-up question...'}
            className="flex-1 text-xs border border-gray-200 rounded px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-300 disabled:bg-gray-50 disabled:text-gray-400"
          />
          <button
            onClick={handleSend}
            disabled={isStreaming || !input.trim()}
            className="text-xs px-3 py-1.5 bg-indigo-600 text-white rounded hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
