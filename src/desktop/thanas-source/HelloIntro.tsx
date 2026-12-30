/**
 * Adapted from ThanasOS src/components/macos/HelloIntro.tsx (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AppleHelloEffect } from './AppleHelloEffect';

interface HelloIntroProps {
  onDone: () => void;
}

/** First-visit stroke-animated "hello" intro. Respects reduced motion and click/key skip. */
export const HelloIntro = ({ onDone }: HelloIntroProps) => {
  const reduced = useReducedMotion();
  const [exiting, setExiting] = useState(false);
  const finishedRef = useRef(false);

  const finish = useCallback(() => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    setExiting(true);
    window.setTimeout(onDone, reduced ? 0 : 600);
  }, [onDone, reduced]);

  useEffect(() => {
    if (reduced) {
      finish();
      return;
    }
    const timer = window.setTimeout(finish, 4500);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') finish();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [finish, reduced]);

  return (
    <AnimatePresence>
      {!exiting && (
        <motion.div
          key="hello"
          className="fixed inset-0 z-[10001] flex flex-col items-center justify-center bg-black cursor-pointer select-none"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduced ? 0 : 0.6 }}
          onClick={finish}
          role="button"
          tabIndex={0}
          aria-label="Skip startup intro"
        >
          <AppleHelloEffect
            className="h-28 md:h-36 text-white"
            speed={0.85}
            onAnimationComplete={() => window.setTimeout(finish, 600)}
          />
          <span className="absolute bottom-8 text-[11px] tracking-widest uppercase text-white/35">
            Click anywhere to skip
          </span>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
