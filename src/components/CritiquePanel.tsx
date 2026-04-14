'use client';

import type { CritiqueItem } from '@/utils/analyze';

const SECTION_LABELS: Record<CritiqueItem['section'], string> = {
  SCALABILITY: '📈 Scalability',
  SECURITY: '🔒 Security',
  COST_ESTIMATE: '💰 Cost Estimate',
  SUMMARY: '✅ Summary',
};

const SEVERITY_STYLES: Record<CritiqueItem['severity'], string> = {
  warning: 'border-l-4 border-orange-400 bg-orange-50',
  info: 'border-l-4 border-blue-400 bg-blue-50',
  success: 'border-l-4 border-green-400 bg-green-50',
};

interface CritiquePanelProps {
  critiques: CritiqueItem[];
  onHelpful: (helpful: boolean) => void;
  feedbackGiven: boolean;
}

export function CritiquePanel({ critiques, onHelpful, feedbackGiven }: CritiquePanelProps) {
  if (critiques.length === 0) {
    return (
      <div className="w-72 bg-white border-l border-gray-200 p-4 flex items-center justify-center text-gray-400 text-sm">
        Click "Analyze Design" to see feedback
      </div>
    );
  }

  return (
    <div className="w-72 bg-white border-l border-gray-200 p-4 overflow-y-auto flex flex-col gap-4">
      <h2 className="text-sm font-semibold text-gray-700 uppercase tracking-wider">
        AI Feedback
      </h2>

      {critiques.map((item, i) => (
        <div key={i} className={`rounded-lg p-3 ${SEVERITY_STYLES[item.severity]}`}>
          <p className="text-xs font-semibold text-gray-500 mb-1">
            {SECTION_LABELS[item.section]}
          </p>
          <p className="text-sm font-medium text-gray-800 mb-1">{item.title}</p>
          <p className="text-xs text-gray-600 whitespace-pre-line">{item.body}</p>
        </div>
      ))}

      {/* Feedback buttons */}
      <div className="mt-2 pt-3 border-t border-gray-100">
        {feedbackGiven ? (
          <p className="text-xs text-gray-400 text-center">Thanks for your feedback!</p>
        ) : (
          <div className="flex flex-col gap-1">
            <p className="text-xs text-gray-500 text-center mb-1">Was this helpful?</p>
            <div className="flex gap-2 justify-center">
              <button
                onClick={() => onHelpful(true)}
                className="px-4 py-1 text-sm bg-green-50 hover:bg-green-100 border border-green-200 rounded-full transition-colors"
              >
                👍 Yes
              </button>
              <button
                onClick={() => onHelpful(false)}
                className="px-4 py-1 text-sm bg-red-50 hover:bg-red-100 border border-red-200 rounded-full transition-colors"
              >
                👎 No
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
