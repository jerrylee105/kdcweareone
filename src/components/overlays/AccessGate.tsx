import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock } from 'lucide-react';

const ACCESS_STORAGE_KEY = 'kdc_2011_access_unlocked';
const PASSCODE_SALT = 'kdc-bts-2026:';
const EXPECTED_HASH = '049df19b4107f01fd00298474cff8b96f848d6d0c11f01206b1eefad815d23a3';

const ACCESS_GATE_STYLES = `
@keyframes kdcGateShake {
  0%, 100% { transform: translate3d(0, 0, 0); }
  20% { transform: translate3d(-8px, 0, 0); }
  40% { transform: translate3d(8px, 0, 0); }
  60% { transform: translate3d(-5px, 0, 0); }
  80% { transform: translate3d(5px, 0, 0); }
}
.kdc-gate-shake {
  animation: kdcGateShake 360ms ease-in-out;
}
@media (prefers-reduced-motion: reduce) {
  .kdc-gate-shake {
    animation: none !important;
  }
}
`;

function sha256Fallback(ascii: string): string {
  const bytes = new TextEncoder().encode(ascii);
  const k = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const h = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  const bitLen = bytes.length * 8;
  const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(bytes);
  padded[bytes.length] = 0x80;
  const view = new DataView(padded.buffer);
  view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(paddedLen - 4, bitLen >>> 0, false);

  const w = new Uint32Array(64);
  const rotr = (v: number, n: number) => (v >>> n) | (v << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let [a, b, c, d, e, f, g, hh] = h;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (hh + S1 + ch + k[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      hh = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h[0] = (h[0] + a) >>> 0;
    h[1] = (h[1] + b) >>> 0;
    h[2] = (h[2] + c) >>> 0;
    h[3] = (h[3] + d) >>> 0;
    h[4] = (h[4] + e) >>> 0;
    h[5] = (h[5] + f) >>> 0;
    h[6] = (h[6] + g) >>> 0;
    h[7] = (h[7] + hh) >>> 0;
  }

  return Array.from(h)
    .map((v) => v.toString(16).padStart(8, '0'))
    .join('');
}

async function hashPasscode(code: string): Promise<string> {
  const payload = `${PASSCODE_SALT}${code}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const data = new TextEncoder().encode(payload);
      const digest = await window.crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      return sha256Fallback(payload);
    }
  }
  return sha256Fallback(payload);
}

function readUnlockedSession(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(ACCESS_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

function writeUnlockedSession(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(ACCESS_STORAGE_KEY, '1');
  } catch {
    // Ignore storage restriction errors in private browsing
  }
}

interface AccessGateProps {
  children: ReactNode;
}

export function AccessGate({ children }: AccessGateProps) {
  const [unlocked, setUnlocked] = useState<boolean>(() => readUnlockedSession());
  const [code, setCode] = useState<string>('');
  const [showCode, setShowCode] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [isShaking, setIsShaking] = useState<boolean>(false);
  const [isChecking, setIsChecking] = useState<boolean>(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const shakeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (shakeTimerRef.current !== null) {
        window.clearTimeout(shakeTimerRef.current);
      }
    };
  }, []);

  if (unlocked) {
    return <>{children}</>;
  }

  const triggerShake = () => {
    setIsShaking(false);
    if (shakeTimerRef.current !== null) {
      window.clearTimeout(shakeTimerRef.current);
    }
    window.requestAnimationFrame(() => {
      setIsShaking(true);
      shakeTimerRef.current = window.setTimeout(() => {
        setIsShaking(false);
      }, 380);
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const cleaned = code.trim();
    if (!cleaned) {
      setError('Vui lòng nhập mã truy cập.');
      triggerShake();
      inputRef.current?.focus();
      return;
    }

    setIsChecking(true);
    try {
      const hashed = await hashPasscode(cleaned);
      if (hashed === EXPECTED_HASH) {
        writeUnlockedSession();
        setError('');
        setUnlocked(true);
      } else {
        setError('Mã truy cập không đúng. Vui lòng thử lại.');
        triggerShake();
        inputRef.current?.select();
      }
    } finally {
      setIsChecking(false);
    }
  };

  return (
    <main className="relative min-h-[100dvh] w-full overflow-hidden bg-gradient-to-br from-[#fff7ed] via-[#ffedd5] to-[#fed7aa] flex items-center justify-center p-4 sm:p-6">
      <style>{ACCESS_GATE_STYLES}</style>

      {/* Decorative ambient glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 h-72 w-72 rounded-full bg-orange-400/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -right-24 h-80 w-80 rounded-full bg-amber-500/20 blur-3xl"
      />

      <section
        aria-label="Cổng xác thực mã truy cập"
        className={`relative z-10 w-full max-w-md rounded-3xl border border-orange-200/80 bg-white/90 p-6 sm:p-8 shadow-[0_24px_60px_-20px_rgba(234,88,12,0.28)] backdrop-blur-md ${
          isShaking ? 'kdc-gate-shake' : ''
        }`}
      >
        <div className="flex flex-col items-center text-center">
          <img
            src="/kdc_logo_orange.webp"
            alt="KDC Education"
            className="h-12 sm:h-14 w-auto object-contain mb-4 select-none"
          />

          <div className="inline-flex items-center gap-1.5 rounded-full bg-orange-100/90 px-3 py-1 text-xs font-semibold text-orange-700 mb-3">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Khu vực được bảo vệ</span>
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-stone-900">
            Báo Tường Số KDC Education
          </h1>
          <p className="mt-1.5 text-sm text-stone-600">
            Vui lòng nhập mã số truy cập để mở trang.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
          <div>
            <label
              htmlFor="kdc-access-code"
              className="block text-xs font-semibold uppercase tracking-wider text-stone-500 mb-2"
            >
              Mã truy cập
            </label>
            <div className="relative">
              <input
                ref={inputRef}
                id="kdc-access-code"
                type={showCode ? 'text' : 'password'}
                inputMode="numeric"
                autoComplete="off"
                autoFocus
                maxLength={16}
                value={code}
                onChange={(e) => {
                  setCode(e.target.value);
                  if (error) setError('');
                }}
                placeholder="Nhập mã số..."
                aria-invalid={Boolean(error)}
                aria-describedby={error ? 'kdc-access-error' : undefined}
                className={`w-full rounded-2xl border bg-white px-4 py-3.5 pr-12 text-center text-lg font-bold tracking-[0.25em] text-stone-900 placeholder:tracking-normal placeholder:font-normal placeholder:text-stone-400 outline-none transition ${
                  error
                    ? 'border-red-400 ring-2 ring-red-100 focus:border-red-500 focus:ring-red-200'
                    : 'border-orange-200 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowCode((prev) => !prev)}
                aria-label={showCode ? 'Ẩn mã truy cập' : 'Hiện mã truy cập'}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl p-2 text-stone-400 hover:bg-orange-50 hover:text-orange-600 transition cursor-pointer"
              >
                {showCode ? (
                  <EyeOff className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Eye className="h-5 w-5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <div
              id="kdc-access-error"
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700"
            >
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={isChecking}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-orange-500 to-amber-500 px-5 py-3.5 text-base font-bold text-white shadow-lg shadow-orange-500/25 hover:from-orange-600 hover:to-amber-600 active:scale-[0.99] disabled:opacity-60 transition cursor-pointer"
          >
            <span>{isChecking ? 'Đang kiểm tra...' : 'Mở khóa truy cập'}</span>
            <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </form>
      </section>
    </main>
  );
}
