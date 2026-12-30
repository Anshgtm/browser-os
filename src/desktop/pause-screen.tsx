/** Adapted from ThanasOS src/components/macos/LockScreen.tsx (MIT).
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUpRight, Layers } from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import { useLocalTime } from './local-time';
import './pause-screen.css';

export function PauseScreen({ onResume }: { onResume: () => void }) {
  const now = useLocalTime();
  const reduced = useReducedMotion();
  const [exiting, setExiting] = useState(false);
  const time = now?.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
  const date = now?.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  function resume() {
    if (reduced) onResume();
    else setExiting(true);
  }

  return <Dialog.Root open onOpenChange={(open) => { if (!open) resume(); }}>
    <Dialog.Content asChild onPointerDownOutside={(event) => event.preventDefault()}>
      <motion.section className="strata-pause-screen"
        initial={reduced ? false : { y: '-100%' }}
        animate={{ y: exiting ? '-100%' : 0 }}
        transition={{ duration: reduced ? 0 : .7, ease: [.7, 0, .3, 1] }}
        onAnimationComplete={() => { if (exiting) onResume(); }}>
        <Dialog.Title className="pause-wordmark"><Layers size={20} aria-hidden="true" />Strata</Dialog.Title>
        <Dialog.Description className="sr-only">The desktop is paused. Resume to return to your open apps.</Dialog.Description>
        <div className="pause-clock">
          <div>{date}</div>
          <time dateTime={now?.toISOString()}>{time}</time>
        </div>
        <motion.button type="button" onClick={resume} whileHover={reduced ? undefined : { scale: 1.04 }}
          whileTap={reduced ? undefined : { scale: .97 }}>
          Resume desktop <ArrowUpRight size={17} aria-hidden="true" />
        </motion.button>
      </motion.section>
    </Dialog.Content>
  </Dialog.Root>;
}
