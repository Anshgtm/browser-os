/**
 * Adapted from ThanasOS src/components/macos/RestartScreen.tsx (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Layers } from 'lucide-react';
import { THANAS_TURTLE_LOGO } from '../thanas-assets';

interface RestartScreenProps {
  onDone: () => void;
  durationMs?: number;
  showTurtleLogo?: boolean;
}

export const RestartScreen = ({
  onDone,
  durationMs = 4800,
  showTurtleLogo = false,
}: RestartScreenProps) => {
  const reduced = useReducedMotion();
  const [phase, setPhase] = useState<'off' | 'boot'>(reduced ? 'boot' : 'off');
  const offMs = reduced ? 0 : 900;
  const bootMs = Math.max(800, durationMs - offMs);

  useEffect(() => {
    const t1 = window.setTimeout(() => setPhase('boot'), offMs);
    const t2 = window.setTimeout(onDone, reduced ? 400 : durationMs);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [onDone, durationMs, offMs, reduced]);

  return (
    <div className="fixed inset-0 z-[10000] bg-black select-none" aria-label="Restarting Strata Desktop">
      <AnimatePresence mode="wait">
        {phase === 'boot' && (
          <motion.div
            key="boot"
            initial={{ opacity: reduced ? 1 : 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.6, ease: 'easeOut' }}
            className="absolute inset-0 flex flex-col items-center justify-center"
          >
            {showTurtleLogo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={THANAS_TURTLE_LOGO}
                alt="Strata Desktop"
                className="w-24 h-24 object-contain opacity-95"
              />
            ) : (
              <div className="flex flex-col items-center gap-3 text-white">
                <Layers size={64} strokeWidth={1.3} className="opacity-95" aria-hidden="true" />
                <span className="text-xs tracking-[0.25em] uppercase text-white/50">Strata</span>
              </div>
            )}
            <div className="mt-12 w-[240px] h-[3px] rounded-full bg-white/15 overflow-hidden relative">
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: '#ffffff',
                  transformOrigin: 'left center',
                  animation: reduced ? undefined : `restart-fill ${bootMs}ms linear forwards`,
                  transform: reduced ? 'scaleX(1)' : undefined,
                }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export const MacSpinner = ({ size = 32, color = '#69717d' }: { size?: number; color?: string }) => (
  <div className="mac-spinner" style={{ fontSize: size, color }}>
    {Array.from({ length: 12 }).map((_, i) => (
      <div
        key={i}
        className="blade"
        style={{ transform: `rotate(${i * 30}deg)`, animationDelay: `${i * 0.083}s`, background: color }}
      />
    ))}
  </div>
);
