import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useWorkspace } from '../../context/WorkspaceContext';

export default function ToastContainer() {
  const { toasts, dismissToast } = useWorkspace();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none px-4 sm:px-0"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="pointer-events-auto flex items-start gap-3 bg-[#17231D] border border-[#2A3F33] rounded-lg px-4 py-3 shadow-xl text-sm text-[#F2F3EF]"
        >
          {toast.type === 'success' && (
            <CheckCircle2 className="w-4 h-4 text-[#10B981] shrink-0 mt-0.5" />
          )}
          {toast.type === 'error' && (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          )}
          {toast.type === 'info' && (
            <Info className="w-4 h-4 text-[#D5B77A] shrink-0 mt-0.5" />
          )}
          <span className="flex-1 leading-snug">{toast.message}</span>
          <button
            type="button"
            onClick={() => dismissToast(toast.id)}
            className="text-[#A5B0A8] hover:text-[#F2F3EF] transition-colors"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
