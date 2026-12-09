import React, { useState, useEffect, useRef } from 'react';
import { ArrowRight, RefreshCw } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { PhoneInput } from '../components/ui/Input';
import { Logo } from '../components/brand/Logo';
import { api, setToken } from '../lib/api';
import { useToast } from '../components/ui/Toast';

interface AuthPageProps {
  onSuccess: (userId: string, needsOnboarding: boolean) => void;
}

const DEMO_PHONE = '9876543210';
const CODE_LENGTH = 4;

export const AuthPage: React.FC<AuthPageProps> = ({ onSuccess }) => {
  const { success, error } = useToast();
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  const [phone, setPhone] = useState<string>(import.meta.env.DEV ? DEMO_PHONE : '');
  const [digits, setDigits] = useState<string[]>(Array(CODE_LENGTH).fill(''));
  const [demoCode, setDemoCode] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const boxes = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (step !== 'OTP' || countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [step, countdown]);

  const requestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (phone.length !== 10) {
      error('Enter a 10-digit mobile number');
      return;
    }
    setLoading(true);
    try {
      const res = await api.requestOtp(phone);
      setDemoCode(res.demoCode ?? '');
      setDigits(Array(CODE_LENGTH).fill(''));
      setStep('OTP');
      setCountdown(30);
      setTimeout(() => boxes.current[0]?.focus(), 100);
    } catch (err) {
      error('Could not send the code', err instanceof Error ? err.message : undefined);
    } finally {
      setLoading(false);
    }
  };

  const verify = async (code: string) => {
    if (code.length !== CODE_LENGTH) return;
    setLoading(true);
    try {
      const res = await api.verifyOtp(phone, code);
      setToken(res.token);
      onSuccess(res.userId, res.needsOnboarding);
    } catch (err) {
      error('That code did not work', err instanceof Error ? err.message : undefined);
      setDigits(Array(CODE_LENGTH).fill(''));
      boxes.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  // Accepts one digit, several typed quickly, or a pasted code: fills from the box that changed.
  const fill = (index: number, value: string) => {
    const incoming = value.replace(/\D/g, '');
    if (!incoming) {
      setDigits((d) => d.map((x, i) => (i === index ? '' : x)));
      return;
    }
    const next = [...digits];
    incoming.split('').forEach((ch, i) => {
      if (index + i < CODE_LENGTH) next[index + i] = ch;
    });
    setDigits(next);
    boxes.current[Math.min(index + incoming.length, CODE_LENGTH - 1)]?.focus();
    if (next.every(Boolean)) verify(next.join(''));
  };

  const onKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) boxes.current[index - 1]?.focus();
  };

  return (
    <div className="min-h-screen bg-[#F6F2E9] lg:grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      {/* Brand panel: desktop only */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#0A1510] text-white p-12">
        <div className="flex items-center gap-3">
          <Logo size={40} />
          <span className="text-lg font-semibold">SWMS</span>
        </div>
        <div className="max-w-md">
          <h1 className="text-4xl font-semibold leading-tight">Waste collected from your door. Rewards for doing it right.</h1>
          <p className="mt-5 text-gray-300 leading-relaxed">
            Book a pickup in under a minute, watch the collector arrive on the map, and earn points for every kilo you recycle.
          </p>
        </div>
        <p className="text-sm text-gray-500">Serving Mangaluru and Dakshina Kannada</p>
      </aside>

      <main className="flex min-h-screen items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <Logo size={36} />
            <span className="text-lg font-semibold text-[#0F1B15]">SWMS</span>
          </div>

          {step === 'PHONE' ? (
            <form onSubmit={requestOtp} className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-[#0F1B15]">Sign in</h2>
                <p className="mt-1.5 text-sm text-[#5C6A62]">Enter your mobile number. We will text you a 4-digit code.</p>
              </div>
              <PhoneInput value={phone} onChange={setPhone} label="Mobile number" disabled={loading} />
              {import.meta.env.DEV && (
                <p className="text-xs text-[#5C6A62]">Development build: demo number {DEMO_PHONE} is filled in for you.</p>
              )}
              <Button type="submit" size="lg" loading={loading} className="w-full">
                <span>Send code</span>
                <ArrowRight className="ml-2 h-5 w-5" aria-hidden />
              </Button>
              <p className="text-xs text-[#5C6A62] leading-relaxed">
                Next you will see how we use your data and choose what you agree to.
              </p>
            </form>
          ) : (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold text-[#0F1B15]">Enter the code</h2>
                <p className="mt-1.5 text-sm text-[#5C6A62]">
                  Sent to +91 {phone}.{' '}
                  <button type="button" onClick={() => setStep('PHONE')} className="font-medium text-[#0E7C57] underline">
                    Change number
                  </button>
                </p>
              </div>

              <div className="flex gap-3" role="group" aria-label="4-digit code">
                {digits.map((d, i) => (
                  <input
                    key={i}
                    ref={(el) => { boxes.current[i] = el; }}
                    value={d}
                    onChange={(e) => fill(i, e.target.value)}
                    onKeyDown={(e) => onKeyDown(i, e)}
                    onFocus={(e) => e.target.select()}
                    inputMode="numeric"
                    autoComplete={i === 0 ? 'one-time-code' : 'off'}
                    aria-label={`Digit ${i + 1}`}
                    disabled={loading}
                    className="h-14 w-full rounded-lg border border-[#E7DFCD] bg-white text-center text-2xl font-semibold text-[#0F1B15] focus:border-[#0E7C57] focus:outline-none focus:ring-2 focus:ring-[#0E7C57]/40"
                  />
                ))}
              </div>

              {demoCode && (
                <button
                  type="button"
                  onClick={() => { setDigits(demoCode.split('')); verify(demoCode); }}
                  className="text-xs text-[#5C6A62] underline"
                >
                  Development build: use demo code {demoCode}
                </button>
              )}

              <Button size="lg" onClick={() => verify(digits.join(''))} loading={loading} disabled={digits.some((x) => !x)} className="w-full">
                Verify and continue
              </Button>

              <div className="flex items-center justify-between text-sm text-[#5C6A62]">
                <span>Did not get it?</span>
                {countdown > 0 ? (
                  <span>Resend in {countdown}s</span>
                ) : (
                  <button type="button" onClick={() => requestOtp()} className="inline-flex items-center gap-1.5 font-medium text-[#0E7C57]">
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Resend code
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
