'use client';

/**
 * PolarBear - The TenantPeak mascot.
 * A friendly polar bear that appears throughout the app in different poses/moods.
 * Professional enough for property managers, fun enough to remember.
 */

interface PolarBearProps {
  mood?: 'happy' | 'waving' | 'thinking' | 'sleeping' | 'celebrating' | 'concerned' | 'working';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  message?: string;
}

const sizes = {
  sm: 'w-10 h-10',
  md: 'w-16 h-16',
  lg: 'w-24 h-24',
  xl: 'w-36 h-36',
};

const sizePx = { sm: 40, md: 64, lg: 96, xl: 144 };

export function PolarBear({ mood = 'happy', size = 'md', className = '', message }: PolarBearProps) {
  return (
    <div className={`inline-flex flex-col items-center gap-1 ${className}`}>
      <div className={`${sizes[size]} relative`}>
        <svg viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          {/* Body */}
          <ellipse cx="60" cy="78" rx="32" ry="28" fill="#F0F4F8" stroke="#CBD5E1" strokeWidth="1.5" />

          {/* Head */}
          <circle cx="60" cy="42" r="28" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.5" />

          {/* Ears */}
          <circle cx="38" cy="22" r="10" fill="#F0F4F8" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="38" cy="22" r="5" fill="#E2E8F0" />
          <circle cx="82" cy="22" r="10" fill="#F0F4F8" stroke="#CBD5E1" strokeWidth="1.5" />
          <circle cx="82" cy="22" r="5" fill="#E2E8F0" />

          {/* Snout */}
          <ellipse cx="60" cy="48" rx="12" ry="9" fill="#E2E8F0" />
          <ellipse cx="60" cy="45" rx="4" ry="3" fill="#1E293B" />

          {/* Eyes - change based on mood */}
          {mood === 'sleeping' ? (
            <>
              <path d="M48 38 C50 40, 54 40, 56 38" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />
              <path d="M64 38 C66 40, 70 40, 72 38" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" fill="none" />
              {/* Z's */}
              <text x="85" y="25" fill="#94A3B8" fontSize="12" fontWeight="bold" fontFamily="sans-serif">z</text>
              <text x="92" y="18" fill="#94A3B8" fontSize="10" fontWeight="bold" fontFamily="sans-serif">z</text>
              <text x="97" y="12" fill="#94A3B8" fontSize="8" fontWeight="bold" fontFamily="sans-serif">z</text>
            </>
          ) : mood === 'concerned' ? (
            <>
              <circle cx="50" cy="38" r="4" fill="#1E293B" />
              <circle cx="70" cy="38" r="4" fill="#1E293B" />
              <circle cx="51" cy="37" r="1.5" fill="white" />
              <circle cx="71" cy="37" r="1.5" fill="white" />
              {/* Worried eyebrows */}
              <path d="M44 32 L54 30" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
              <path d="M66 30 L76 32" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="50" cy="38" r="4" fill="#1E293B" />
              <circle cx="70" cy="38" r="4" fill="#1E293B" />
              {/* Eye sparkle */}
              <circle cx="51" cy="37" r="1.5" fill="white" />
              <circle cx="71" cy="37" r="1.5" fill="white" />
            </>
          )}

          {/* Mouth - changes with mood */}
          {mood === 'happy' || mood === 'waving' || mood === 'celebrating' ? (
            <path d="M54 52 C56 56, 64 56, 66 52" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          ) : mood === 'thinking' ? (
            <circle cx="65" cy="53" r="2.5" fill="#1E293B" />
          ) : mood === 'concerned' ? (
            <path d="M54 55 C56 52, 64 52, 66 55" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" fill="none" />
          ) : mood === 'working' ? (
            <path d="M55 53 L65 53" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
          ) : (
            <path d="M55 53 L65 53" stroke="#1E293B" strokeWidth="1.5" strokeLinecap="round" />
          )}

          {/* Cheek blush */}
          <circle cx="42" cy="46" r="4" fill="#FCA5A5" opacity="0.3" />
          <circle cx="78" cy="46" r="4" fill="#FCA5A5" opacity="0.3" />

          {/* Arms - change based on mood */}
          {mood === 'waving' ? (
            <>
              <path d="M30 72 C20 60, 15 50, 22 42" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" fill="none" />
              <path d="M90 72 C95 78, 92 85, 88 88" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" fill="none" />
              {/* Waving hand lines */}
              <path d="M18 38 L14 34" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
              <path d="M22 36 L20 30" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
              <path d="M26 38 L28 32" stroke="#FBBF24" strokeWidth="2" strokeLinecap="round" />
            </>
          ) : mood === 'celebrating' ? (
            <>
              <path d="M30 72 C18 58, 16 48, 20 40" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" fill="none" />
              <path d="M90 72 C102 58, 104 48, 100 40" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" fill="none" />
              {/* Party sparkles */}
              <text x="8" y="38" fontSize="12">&#x2728;</text>
              <text x="98" y="38" fontSize="12">&#x2728;</text>
            </>
          ) : mood === 'thinking' ? (
            <>
              <path d="M30 72 C22 65, 20 60, 24 55" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" fill="none" />
              <path d="M90 72 C95 78, 92 85, 88 88" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" fill="none" />
              {/* Thought bubble */}
              <circle cx="18" cy="30" r="2" fill="#CBD5E1" />
              <circle cx="14" cy="24" r="3" fill="#CBD5E1" />
              <ellipse cx="10" cy="14" rx="8" ry="6" fill="#CBD5E1" />
              <text x="5" y="17" fontSize="8" fill="#475569" fontFamily="sans-serif">?</text>
            </>
          ) : mood === 'working' ? (
            <>
              <path d="M30 72 C24 68, 22 64, 26 58" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" fill="none" />
              <path d="M90 72 C96 68, 98 64, 94 58" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" fill="none" />
              {/* Laptop */}
              <rect x="30" y="56" rx="2" width="60" height="5" fill="#64748B" />
              <rect x="35" y="52" rx="1" width="50" height="5" fill="#94A3B8" />
            </>
          ) : (
            <>
              <path d="M30 72 C22 78, 20 85, 25 90" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" fill="none" />
              <path d="M90 72 C98 78, 100 85, 95 90" stroke="#CBD5E1" strokeWidth="6" strokeLinecap="round" fill="none" />
            </>
          )}

          {/* Belly patch */}
          <ellipse cx="60" cy="82" rx="16" ry="14" fill="#F8FAFC" opacity="0.7" />

          {/* Feet */}
          <ellipse cx="45" cy="104" rx="10" ry="5" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1" />
          <ellipse cx="75" cy="104" rx="10" ry="5" fill="#E2E8F0" stroke="#CBD5E1" strokeWidth="1" />
        </svg>
      </div>
      {message && (
        <div className="relative mt-1 rounded-xl bg-white border border-gray-200 px-3 py-1.5 text-xs text-gray-600 shadow-sm max-w-[200px] text-center">
          <div className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-white border-l border-t border-gray-200" />
          <span className="relative">{message}</span>
        </div>
      )}
    </div>
  );
}

/** Compact logo-only bear head for navigation/favicon */
export function PolarBearLogo({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg" className={className}>
      {/* Head */}
      <circle cx="20" cy="22" r="14" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
      {/* Ears */}
      <circle cx="9" cy="12" r="5" fill="#F0F4F8" stroke="#CBD5E1" strokeWidth="1" />
      <circle cx="9" cy="12" r="2.5" fill="#E2E8F0" />
      <circle cx="31" cy="12" r="5" fill="#F0F4F8" stroke="#CBD5E1" strokeWidth="1" />
      <circle cx="31" cy="12" r="2.5" fill="#E2E8F0" />
      {/* Snout */}
      <ellipse cx="20" cy="25" rx="6" ry="4.5" fill="#E2E8F0" />
      <ellipse cx="20" cy="23.5" rx="2" ry="1.5" fill="#1E293B" />
      {/* Eyes */}
      <circle cx="15" cy="20" r="2" fill="#1E293B" />
      <circle cx="25" cy="20" r="2" fill="#1E293B" />
      <circle cx="15.5" cy="19.5" r="0.8" fill="white" />
      <circle cx="25.5" cy="19.5" r="0.8" fill="white" />
      {/* Smile */}
      <path d="M17 27 C18 29, 22 29, 23 27" stroke="#1E293B" strokeWidth="1" strokeLinecap="round" fill="none" />
      {/* Blush */}
      <circle cx="12" cy="24" r="2" fill="#FCA5A5" opacity="0.3" />
      <circle cx="28" cy="24" r="2" fill="#FCA5A5" opacity="0.3" />
    </svg>
  );
}
