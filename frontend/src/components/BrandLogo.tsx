import { useId } from "react";

interface KoraLogoProps {
  size?: number;
  className?: string;
}

/**
 * Kora 专属抽象徽标（与浏览器页签 /favicon.svg 同源设计）
 * 雕塑感莫比乌斯双光棱 + 断口精密轨道环 + 悬浮 Aura 星核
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
          <stop offset="0%" stopColor="#15192E" />
          <stop offset="50%" stopColor="#0B0E1A" />
          <stop offset="100%" stopColor="#06080F" />
        </linearGradient>
        <radialGradient id={`${uid}-tr`} cx="82%" cy="18%" r="55%">
          <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.32" />
          <stop offset="100%" stopColor="#38BDF8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${uid}-bl`} cx="18%" cy="84%" r="58%">
          <stop offset="0%" stopColor="#C084FC" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#C084FC" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-ring`} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.7" />
          <stop offset="50%" stopColor="#818CF8" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#F472B6" stopOpacity="0.65" />
        </linearGradient>
        <linearGradient id={`${uid}-ra`} x1="14" y1="12" x2="50" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#67E8F9" />
          <stop offset="45%" stopColor="#6366F1" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
        <linearGradient id={`${uid}-rb`} x1="50" y1="16" x2="14" y2="52" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#F9A8D4" />
          <stop offset="48%" stopColor="#A855F7" />
          <stop offset="100%" stopColor="#38BDF8" />
        </linearGradient>
        <linearGradient id={`${uid}-edge`} x1="16" y1="16" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.75" />
          <stop offset="50%" stopColor="#E0E7FF" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.55" />
        </linearGradient>
        <radialGradient id={`${uid}-halo`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="45%" stopColor="#C7D2FE" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#6366F1" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={`${uid}-rim`} x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
          <stop offset="45%" stopColor="#818CF8" stopOpacity="0.14" />
          <stop offset="100%" stopColor="#F472B6" stopOpacity="0.28" />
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
      <circle cx="12.8" cy="45.8" r="1.5" fill="#F472B6" />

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
      <circle cx="32" cy="32" r="2.2" fill="#E0E7FF" />
    </svg>
  );
}
