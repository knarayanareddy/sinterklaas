"use client";

import { AVATARS } from "@/lib/shared";

export const pidKey = (code: string) => `pakjes:pid:${code.toUpperCase()}`;
export const NAME_KEY = "pakjes:name";
export const AVATAR_KEY = "pakjes:avatar";

export function AvatarPicker({
  value,
  onChange,
}: {
  value: string;
  onChange: (a: string) => void;
}) {
  return (
    <div className="grid grid-cols-6 gap-2">
      {AVATARS.map((a) => (
        <button
          key={a}
          type="button"
          onClick={() => onChange(a)}
          className={`rounded-xl border-2 py-2 text-2xl transition ${
            value === a
              ? "scale-110 border-[var(--gold)] bg-[var(--gold)]/25"
              : "border-white/15 bg-white/5 hover:bg-white/15"
          }`}
        >
          {a}
        </button>
      ))}
    </div>
  );
}

/** Sinterklaas portrait: mijter, white beard, rosy cheeks. No Piet faces on purpose. */
export function SintAvatar({ size = 64 }: { size?: number }) {
  return (
    <svg viewBox="0 0 80 90" width={size} height={size * 1.125} aria-hidden>
      {/* mijter */}
      <path d="M22 34 L30 4 Q40 -4 50 4 L58 34 Z" fill="#c8102e" />
      <path d="M40 2 V34" stroke="#ffd34d" strokeWidth="5" />
      <path d="M31 17 H49" stroke="#ffd34d" strokeWidth="4" />
      <circle cx="40" cy="12" r="3.2" fill="#ffd34d" />
      <rect x="18" y="32" width="44" height="8" rx="3" fill="#ffd34d" />
      {/* face */}
      <circle cx="40" cy="50" r="17" fill="#f6c9a0" />
      <circle cx="31" cy="53" r="4" fill="#f09a8a" opacity="0.7" />
      <circle cx="49" cy="53" r="4" fill="#f09a8a" opacity="0.7" />
      <circle cx="34" cy="47" r="1.8" fill="#2a1a10" />
      <circle cx="46" cy="47" r="1.8" fill="#2a1a10" />
      <path d="M26 44 Q34 40 38 44" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      <path d="M54 44 Q46 40 42 44" stroke="#fff" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      {/* beard */}
      <path d="M23 52 Q22 82 40 86 Q58 82 57 52 Q50 62 40 60 Q30 62 23 52 Z" fill="#fff" />
      <path d="M33 60 Q40 66 47 60 Q40 63 33 60 Z" fill="#e8a79a" />
    </svg>
  );
}

export function SintSays({ text }: { text: string }) {
  return (
    <div className="flex items-end gap-3">
      <div className="anim-bob shrink-0">
        <SintAvatar size={56} />
      </div>
      <div className="relative rounded-2xl rounded-bl-sm bg-white px-4 py-3 text-sm font-semibold text-[#3a2410] shadow-lg">
        {text}
      </div>
    </div>
  );
}
