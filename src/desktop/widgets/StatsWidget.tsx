/**
 * Adapted from ThanasOS src/components/widgets/StatsWidget.tsx (MIT).
 * Displays live Strata desktop activity rings instead of hardcoded portfolio metrics.
 * Copyright (c) 2026 Thanas R. See THIRD_PARTY_NOTICES.md.
 */
'use client';

import { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { applications } from '../../system/applications';
import { useDesktop } from '../../system/desktop-state';
import { useWindows } from '../../system/windows';

interface ActivityData {
  label: string;
  value: number;
  color: string;
  size: number;
  current: number;
  target: number;
  unit: string;
}

const TOTAL_APPS = Object.keys(applications).length;

export const StatsWidget = ({ className = '' }: { className?: string }) => {
  const motionPreference = useReducedMotion();
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (motionPreference !== null) setReduced(motionPreference);
  }, [motionPreference]);
  const removedApps = useDesktop((state) => state.removedApps);
  const desktopItems = useDesktop((state) => state.items);
  const openWindows = useWindows((state) => state.windows.length);

  const installedCount = Math.max(0, TOTAL_APPS - removedApps.length);
  const fileCount = desktopItems.length;

  const activities: ActivityData[] = [
    {
      label: 'APPS',
      color: '#FF2D55',
      size: 200,
      current: installedCount,
      target: TOTAL_APPS,
      unit: 'INSTALLED',
      value: Math.min(100, (installedCount / TOTAL_APPS) * 100),
    },
    {
      label: 'WINDOWS',
      color: '#A3F900',
      size: 160,
      current: openWindows,
      target: 8,
      unit: 'OPEN',
      value: Math.min(100, Math.max(openWindows ? 12 : 0, (openWindows / 8) * 100)),
    },
    {
      label: 'FILES',
      color: '#04C7DD',
      size: 120,
      current: fileCount,
      target: 20,
      unit: 'ITEMS',
      value: Math.min(100, Math.max(fileCount ? 12 : 0, (fileCount / 20) * 100)),
    },
  ];

  return (
    <div
      className={`rounded-3xl overflow-hidden liquid-glass-card pointer-events-auto ${className}`}
      style={{ width: 356, maxWidth: '100%' }}
    >
      <div className="px-4 py-3">
        <div className="flex items-center gap-5">
          <div className="relative flex-shrink-0" style={{ width: 130, height: 130 }}>
            {activities.map((activity, index) => {
              const scale = 130 / 200;
              const scaledSize = activity.size * scale;
              const strokeWidth = 11;
              const radius = (scaledSize - strokeWidth) / 2;
              const circumference = radius * 2 * Math.PI;
              const progress = ((100 - activity.value) / 100) * circumference;
              const gradientId = `g-strata-stats-${activity.label.toLowerCase()}`;

              return (
                <motion.div
                  key={activity.label}
                  className="absolute left-1/2 top-1/2"
                  style={{
                    width: scaledSize,
                    height: scaledSize,
                    marginLeft: -scaledSize / 2,
                    marginTop: -scaledSize / 2,
                  }}
                  initial={reduced ? false : { opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={reduced ? { duration: 0 } : { delay: index * 0.1, duration: 0.5 }}
                >
                  <svg width={scaledSize} height={scaledSize} className="-rotate-90">
                    <defs>
                      <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor={activity.color} stopOpacity={0.6} />
                        <stop offset="100%" stopColor={activity.color} />
                      </linearGradient>
                    </defs>
                    <circle
                      cx={scaledSize / 2}
                      cy={scaledSize / 2}
                      r={radius}
                      fill="none"
                      stroke={activity.color}
                      strokeWidth={strokeWidth}
                      opacity={0.18}
                    />
                    <motion.circle
                      cx={scaledSize / 2}
                      cy={scaledSize / 2}
                      r={radius}
                      fill="none"
                      stroke={`url(#${gradientId})`}
                      strokeWidth={strokeWidth}
                      strokeLinecap="round"
                      strokeDasharray={circumference}
                      initial={reduced ? { strokeDashoffset: progress } : { strokeDashoffset: circumference }}
                      animate={{ strokeDashoffset: progress }}
                      transition={reduced ? { duration: 0 } : { duration: 1.2, delay: index * 0.15, ease: 'easeOut' }}
                    />
                  </svg>
                </motion.div>
              );
            })}
          </div>

          <div className="flex flex-col gap-2 flex-1 pl-5">
            {activities.map((a) => (
              <div key={a.label}>
                <div className="text-[11px] font-bold tracking-wider" style={{ color: a.color }}>
                  {a.label}
                </div>
                <div className="text-white/95 text-[15px] font-semibold leading-tight">
                  {a.current}
                  <span className="text-white/40 text-[12px]">/{a.target}</span>
                  <span className="text-white/40 text-[10px] ml-1">{a.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
