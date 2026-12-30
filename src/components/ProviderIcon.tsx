import { Mail } from 'lucide-react';
import { EmailProvider } from '../types';

export function AppLogoMark({ size = 'md' }: { size?: 'sm' | 'md' | 'lg' }) {
  const dims =
    size === 'lg'
      ? 'w-16 h-16 rounded-2xl'
      : size === 'sm'
      ? 'w-9 h-9 rounded-xl'
      : 'w-12 h-12 rounded-2xl';
  const iconSize = size === 'lg' ? 32 : size === 'sm' ? 18 : 24;

  return (
    <div
      className={`${dims} bg-[#1668FA] text-white flex items-center justify-center shadow-[0_8px_20px_-6px_rgba(22,104,250,0.45)] shrink-0`}
      aria-hidden="true"
    >
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="3"
          y="7"
          width="20"
          height="15"
          rx="3"
          stroke="currentColor"
          strokeWidth="2.2"
        />
        <path
          d="M4.5 9.5L13 15.5L21.5 9.5"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M22.5 2L23.4 4.6L26 5.5L23.4 6.4L22.5 9L21.6 6.4L19 5.5L21.6 4.6L22.5 2Z"
          fill="currentColor"
        />
      </svg>
    </div>
  );
}

export function ProviderBadgeIcon({
  provider,
  size = 18,
}: {
  provider: EmailProvider;
  size?: number;
}) {
  if (provider === 'gmail') {
    return (
      <span
        className="inline-flex items-center justify-center shrink-0 text-[#1668FA]"
        aria-hidden="true"
      >
        <Mail size={size} strokeWidth={2} />
      </span>
    );
  }
  if (provider === 'outlook') {
    return (
      <span
        className="inline-flex items-center justify-center shrink-0 text-[#0284C7]"
        aria-hidden="true"
      >
        <Mail size={size} strokeWidth={2} />
      </span>
    );
  }
  return (
    <span
      className="inline-flex items-center justify-center shrink-0 text-[#6D28D9]"
      aria-hidden="true"
    >
      <Mail size={size} strokeWidth={2} />
    </span>
  );
}
