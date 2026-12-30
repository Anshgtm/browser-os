/**
 * Adapted from ThanasOS src/components/macos/SleepScreen.tsx (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';

interface SleepScreenProps {
  onWake: () => void;
}

export const SleepScreen = ({ onWake }: SleepScreenProps) => {
  const reduced = useReducedMotion();

  useEffect(() => {
    const wake = () => onWake();
    const timer = window.setTimeout(() => {
      window.addEventListener('mousedown', wake);
      window.addEventListener('keydown', wake);
      window.addEventListener('touchstart', wake);
    }, 150);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('mousedown', wake);
      window.removeEventListener('keydown', wake);
      window.removeEventListener('touchstart', wake);
    };
  }, [onWake]);

  return (
    <motion.div
      className="fixed inset-0 z-[10000] bg-black"
      initial={{ opacity: reduced ? 1 : 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduced ? 0 : 0.4 }}
      aria-label="Display asleep. Press any key or click to wake."
    />
  );
};
