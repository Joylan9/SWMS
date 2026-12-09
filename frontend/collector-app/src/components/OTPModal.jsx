import React, { useRef, useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import { Modal, Button } from './UI.jsx';
import { verifyDoorstepOtp } from '../lib/api.js';
import { useToast } from './Toast.jsx';

/**
 * OTPModal — collector enters the 4-digit PIN shown on the customer's phone.
 * On success calls onVerified() so parent can advance pickup to VERIFIED.
 */
export function OTPModal({ isOpen, onClose, pickupId, onVerified }) {
  const { success, error } = useToast();
  const [digits,  setDigits]  = useState(['', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);
  const refs = [useRef(), useRef(), useRef(), useRef()];

  function handleChange(idx, val) {
    const d = val.replace(/\D/g, '').slice(-1);
    const next = [...digits];
    next[idx] = d;
    setDigits(next);
    if (d && idx < 3) refs[idx + 1].current?.focus();
    if (next.join('').length === 4) submit(next.join(''));
  }

  function handleKeyDown(idx, e) {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      refs[idx - 1].current?.focus();
    }
  }

  function handlePaste(e) {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (pasted.length === 4) {
      setDigits(pasted.split(''));
      submit(pasted);
    }
  }

  async function submit(code) {
    setLoading(true);
    try {
      const res = await verifyDoorstepOtp(pickupId, code);
      if (res.success) {
        setDone(true);
        success('PIN Verified! ✅', 'Doorstep verification complete.');
        setTimeout(() => { setDone(false); setDigits(['','','','']); onVerified(); }, 1200);
      } else {
        error('Wrong PIN', res.message || 'Please check the code and try again.');
        setDigits(['', '', '', '']);
        refs[0].current?.focus();
      }
    } catch (err) {
      error('Verification Failed', err.message);
      setDigits(['', '', '', '']);
      refs[0].current?.focus();
    } finally {
      setLoading(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Enter Customer PIN" maxWidth="sm">
      {done ? (
        <div className="flex flex-col items-center py-8 gap-4">
          <div className="w-20 h-20 rounded-full bg-[#E8F5D8] flex items-center justify-center">
            <CheckCircle2 className="w-10 h-10 text-[#3E8E41]" />
          </div>
          <p className="text-lg font-black text-[#16181D]">Verified!</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="text-center">
            <p className="text-sm text-[#6B7280] leading-relaxed">
              Ask the customer to show their <span className="font-black text-[#16181D]">4-digit verification PIN</span> from their SWMS app and enter it below.
            </p>
          </div>

          {/* 4 PIN boxes — same style as customer AuthPage */}
          <div className="flex justify-center gap-3" onPaste={handlePaste}>
            {digits.map((d, i) => (
              <input
                key={i}
                ref={refs[i]}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={d}
                onChange={(e) => handleChange(i, e.target.value)}
                onKeyDown={(e) => handleKeyDown(i, e)}
                className="w-14 h-16 text-center text-2xl font-black text-[#16181D] bg-white border-2 border-[#E6E1D6] rounded-2xl focus:border-[#3E8E41] focus:ring-4 focus:ring-[#8BC83F]/20 focus:outline-none transition-all shadow-sm"
              />
            ))}
          </div>

          <Button
            onClick={() => submit(digits.join(''))}
            variant="accent"
            size="lg"
            loading={loading}
            disabled={digits.join('').length !== 4}
            className="w-full font-black text-base"
          >
            <CheckCircle2 className="w-5 h-5 mr-2" />
            Verify PIN
          </Button>

          <p className="text-center text-xs text-[#6B7280]">
            The PIN expires 30 minutes after the collector arrives.
          </p>
        </div>
      )}
    </Modal>
  );
}

