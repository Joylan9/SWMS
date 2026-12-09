import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '../components/UI.jsx';
import { Logo } from '../components/brand/Logo.jsx';
import { requestLoginCode, verifyLoginCode } from '../lib/api.js';
import { setSession } from '../lib/store.js';

const LENGTH = 4;

/** Collectors sign in with the phone number registered by the municipality office. */
export function Login({ onSignedIn }) {
  const [step, setStep] = useState('phone');
  const [phone, setPhone] = useState('');
  const [digits, setDigits] = useState(Array(LENGTH).fill(''));
  const [demoCode, setDemoCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState('');
  const [countdown, setCountdown] = useState(30);
  const boxes = useRef([]);

  useEffect(() => {
    if (step !== 'code' || countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [step, countdown]);

  async function sendCode(e) {
    e?.preventDefault();
    if (phone.length !== 10) return setProblem('Enter your 10-digit mobile number.');
    setBusy(true);
    setProblem('');
    try {
      const res = await requestLoginCode(phone);
      setDemoCode(res.demoCode || '');
      setDigits(Array(LENGTH).fill(''));
      setCountdown(30);
      setStep('code');
      setTimeout(() => boxes.current[0]?.focus(), 100);
    } catch (err) {
      setProblem(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function verify(code) {
    if (code.length !== LENGTH) return;
    setBusy(true);
    setProblem('');
    try {
      const res = await verifyLoginCode(phone, code);
      setSession({ token: res.token, collector: res.collector });
      onSignedIn();
    } catch (err) {
      setProblem(err.message);
      setDigits(Array(LENGTH).fill(''));
      boxes.current[0]?.focus();
    } finally {
      setBusy(false);
    }
  }

  function fill(index, value) {
    const incoming = value.replace(/\D/g, '');
    if (!incoming) {
      setDigits((d) => d.map((x, i) => (i === index ? '' : x)));
      return;
    }
    const next = [...digits];
    incoming.split('').forEach((ch, i) => {
      if (index + i < LENGTH) next[index + i] = ch;
    });
    setDigits(next);
    boxes.current[Math.min(index + incoming.length, LENGTH - 1)]?.focus();
    if (next.every(Boolean)) verify(next.join(''));
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F6F2E9] px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <Logo size={40} />
          <div>
            <p className="text-lg font-semibold leading-tight text-[#0F1B15]">SWMS Collector</p>
            <p className="text-xs text-[#5C6A62]">For registered collection staff</p>
          </div>
        </div>

        {step === 'phone' ? (
          <form onSubmit={sendCode} className="space-y-5">
            <div>
              <h1 className="text-2xl text-[#0F1B15]">Sign in</h1>
              <p className="mt-1.5 text-sm text-[#5C6A62]">Use the mobile number registered with your municipality office.</p>
            </div>
            <div>
              <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-[#0F1B15]">Mobile number</label>
              <div className="flex min-h-[48px] overflow-hidden rounded-lg border border-[#E7DFCD] bg-white focus-within:border-[#0E7C57] focus-within:ring-2 focus-within:ring-[#0E7C57]/40">
                <span className="flex items-center border-r border-[#E7DFCD] bg-gray-50 px-4 text-sm font-medium text-[#0F1B15]">+91</span>
                <input
                  id="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  className="flex-1 bg-transparent px-4 py-3 outline-none"
                  disabled={busy}
                />
              </div>
            </div>
            {problem && <p role="alert" className="text-sm text-red-700">{problem}</p>}
            <Button type="submit" size="lg" loading={busy} className="w-full">Send code</Button>
          </form>
        ) : (
          <div className="space-y-5">
            <div>
              <h1 className="text-2xl text-[#0F1B15]">Enter the code</h1>
              <p className="mt-1.5 text-sm text-[#5C6A62]">
                Sent to +91 {phone}.{' '}
                <button type="button" onClick={() => setStep('phone')} className="font-medium text-[#0E7C57] underline">Change number</button>
              </p>
            </div>
            <div className="flex gap-3" role="group" aria-label="4-digit code">
              {digits.map((d, i) => (
                <input
                  key={i}
                  ref={(el) => { boxes.current[i] = el; }}
                  value={d}
                  onChange={(e) => fill(i, e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Backspace' && !digits[i] && i > 0) boxes.current[i - 1]?.focus(); }}
                  onFocus={(e) => e.target.select()}
                  inputMode="numeric"
                  autoComplete={i === 0 ? 'one-time-code' : 'off'}
                  aria-label={`Digit ${i + 1}`}
                  disabled={busy}
                  className="h-14 w-full rounded-lg border border-[#E7DFCD] bg-white text-center text-2xl font-semibold focus:border-[#0E7C57] focus:outline-none focus:ring-2 focus:ring-[#0E7C57]/40"
                />
              ))}
            </div>
            {demoCode && (
              <button type="button" onClick={() => { setDigits(demoCode.split('')); verify(demoCode); }} className="text-xs text-[#5C6A62] underline">
                Development build: use demo code {demoCode}
              </button>
            )}
            {problem && <p role="alert" className="text-sm text-red-700">{problem}</p>}
            <Button size="lg" loading={busy} disabled={digits.some((x) => !x)} onClick={() => verify(digits.join(''))} className="w-full">
              Verify and continue
            </Button>
            <div className="flex items-center justify-between text-sm text-[#5C6A62]">
              <span>Did not get it?</span>
              {countdown > 0 ? (
                <span>Resend in {countdown}s</span>
              ) : (
                <button type="button" onClick={sendCode} className="inline-flex items-center gap-1.5 font-medium text-[#0E7C57]">
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden /> Resend code
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
