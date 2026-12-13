import React from 'react';

interface EmptyStateProps {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export default function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  secondaryLabel,
  onSecondary,
}: EmptyStateProps) {
  return (
    <div className="bg-[#17231D] border border-[#24362C] rounded-xl p-10 text-center max-w-xl mx-auto">
      <h3 className="text-lg font-semibold text-[#F2F3EF]">{title}</h3>
      <p className="mt-2 text-sm text-[#A5B0A8] leading-relaxed">{description}</p>
      {(actionLabel || secondaryLabel) && (
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          {actionLabel && onAction && (
            <button
              type="button"
              onClick={onAction}
              className="px-4 py-2 text-sm font-medium bg-[#16A34A] hover:bg-[#15803D] text-white rounded-lg transition-colors whitespace-nowrap"
            >
              {actionLabel}
            </button>
          )}
          {secondaryLabel && onSecondary && (
            <button
              type="button"
              onClick={onSecondary}
              className="px-4 py-2 text-sm font-medium border border-[#2E4639] hover:bg-[#1E3027] text-[#F2F3EF] rounded-lg transition-colors whitespace-nowrap"
            >
              {secondaryLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
