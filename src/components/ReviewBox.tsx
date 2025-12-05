import React, { useState } from 'react';

interface ReviewBoxProps {
  originalText: string;
  sanitizedText: string;
  warning?: string;
  onConfirm: (text: string) => void;
  onCancel: () => void;
}

export function ReviewBox({ originalText, sanitizedText, warning, onConfirm, onCancel }: ReviewBoxProps) {
  const [text, setText] = useState(sanitizedText);

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
      <div className="bg-gray-800 rounded-xl p-6 max-w-2xl w-full shadow-2xl border border-gray-700">
        <h2 className="text-xl font-bold mb-4 text-white">Privacy Review</h2>

        {warning && (
          <div className="mb-4 p-3 bg-yellow-900/50 border border-yellow-700 rounded-lg text-yellow-200 text-sm">
            ⚠️ {warning}
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm font-medium text-gray-400 mb-2">Original (Not Stored)</label>
          <div className="bg-gray-900 p-3 rounded-lg text-gray-500 text-sm">
            {originalText}
          </div>
        </div>

        <div className="mb-6">
          <label className="block text-sm font-medium text-gray-400 mb-2">Sanitized Message (Will be sent)</label>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="w-full bg-gray-900 text-white p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 min-h-[100px]"
          />
          <p className="text-xs text-gray-500 mt-2">
            Please verify that all personal information has been removed or replaced.
          </p>
        </div>

        <div className="flex justify-end gap-3">
          <button
            onClick={onCancel}
            className="px-4 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-white transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(text)}
            className="px-4 py-2 rounded-lg bg-green-600 hover:bg-green-700 text-white transition-colors"
          >
            Confirm & Send
          </button>
        </div>
      </div>
    </div>
  );
}
