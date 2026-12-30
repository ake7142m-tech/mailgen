import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone: 'success' | 'error' | 'info';
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  if (!toast) return null;

  const Icon =
    toast.tone === 'error'
      ? AlertCircle
      : toast.tone === 'info'
      ? Info
      : CheckCircle2;

  const iconColor =
    toast.tone === 'error'
      ? 'text-[#FCA5A5]'
      : toast.tone === 'info'
      ? 'text-[#93C5FD]'
      : 'text-[#4ADE80]';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 lg:bottom-6 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-[#111827] text-white text-sm font-medium shadow-lg flex items-center gap-2.5 whitespace-nowrap max-w-[92vw] animate-fade-in"
    >
      <Icon size={16} className={`${iconColor} shrink-0`} aria-hidden="true" />
      <span className="truncate">{toast.text}</span>
    </div>
  );
}
