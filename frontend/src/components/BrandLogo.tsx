import { useId } from "react";

interface KoraLogoProps {
  size?: number;
  className?: string;
}

/**
 * Kora 统一品牌徽标：深空黑曜石底座 + 钴蓝/冰川天青/青碧双轨莫比乌斯光棱
 */
export function KoraLogo({ size = 32, className }: KoraLogoProps) {
  const uid = useId().replace(/:/g, "");

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden
    >
      <defs>
        <linearGradient id={`${uid}-bg`} x1="4" y1="2" x2="60" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#0F172A" />
          <stop offset="55%" stopColor="#0B1120" />
          <stop offset="100%" stopColor="#060913" />
        </linearGradient>
        <radialGradient id={`${uid}-tr`} cx="82%" cy="18%" r="55%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.34" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-bl`} cx="18%" cy="84%" r="58%">
          <stop offset="0%" stopColor="#14B8A6" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#14B8A6" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-ring`} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.75" />
          <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.7" />
        </linearGradient>
        <linearGradient id={`${uid}-ra`} x1="14" y1="12" x2="50" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="48%" stopColor="#3B82F6" />
          <stop offset="100%" stopColor="#1D4ED8" />
        </linearGradient>
        <linearGradient id={`${uid}-rb`} x1="50" y1="16" x2="14" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5EEAD4" />
          <stop offset="50%" stopColor="#0EA5E9" />
          <stop offset="100%" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id={`${uid}-edge`} x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.8" />
          <stop offset="50%" stopColor="#DBEAFE" stopOpacity="0.2" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.6" />
        </linearGradient>
        <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#BAE6FD" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-rim`} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="50%" stopColor="#38BDF8" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.28" />
        </linearGradient>
      </defs>

      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${uid}-bg)`} />
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${uid}-tr)`} />
      <rect x="2" y="2" width="60" height="60" rx="16" fill={`url(#${uid}-bl)`} />
      <rect x="2.75" y="2.75" width="58.5" height="58.5" rx="15.25" stroke={`url(#${uid}-rim)`} strokeWidth="1.5" />

      <path
        d="M17.5 14.8A22.5 22.5 0 0 1 51.8 24.5"
        stroke={`url(#${uid}-ring)`}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M46.5 49.2A22.5 22.5 0 0 1 12.2 39.5"
        stroke={`url(#${uid}-ring)`}
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <circle cx="51.2" cy="18.2" r="1.5" fill="#7DD3FC" />
      <circle cx="12.8" cy="45.8" r="1.5" fill="#2DD4BF" />

      <path
        d="M15.5 42.5C12.8 33.8 17.8 21.8 29.6 15.8C36.6 12.2 44.2 12.8 48.2 16.6C42.4 16.4 35.8 19.6 31.2 25.4C26.4 31.4 24.4 39.2 26.8 45.8C22.2 47.4 17.2 46.2 15.5 42.5Z"
        fill={`url(#${uid}-ra)`}
      />

      <path
        d="M48.5 21.5C51.2 30.2 46.2 42.2 34.4 48.2C27.4 51.8 19.8 51.2 15.8 47.4C21.6 47.6 28.2 44.4 32.8 38.6C37.6 32.6 39.6 24.8 37.2 18.2C41.8 16.6 46.8 17.8 48.5 21.5Z"
        fill={`url(#${uid}-rb)`}
      />

      <path
        d="M18.6 39.8C16.8 32.8 20.8 23.2 30.2 18.2C35.2 15.5 40.4 15.2 44.4 16.6"
        stroke={`url(#${uid}-edge)`}
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M45.4 24.2C47.2 31.2 43.2 40.8 33.8 45.8C28.8 48.5 23.6 48.8 19.6 47.4"
        stroke={`url(#${uid}-edge)`}
        strokeWidth="1.2"
        strokeLinecap="round"
      />

      <circle cx="32" cy="32" r="10" fill={`url(#${uid}-halo)`} />
      <path
        d="M32 23.2L34.4 29.6L40.8 32L34.4 34.4L32 40.8L29.6 34.4L23.2 32L29.6 29.6L32 23.2Z"
        fill="#FFFFFF"
      />
      <circle cx="32" cy="32" r="2.2" fill="#E0F2FE" />
    </svg>
  );
}
