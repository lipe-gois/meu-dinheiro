// Tab bar adapted from xevrion/ui-lab. MIT License, Copyright (c) 2026 Yash Bavadiya.
'use client';

import { useRef, useSyncExternalStore, type ReactNode } from 'react';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import { cn } from '@/lib/utils';

const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const NO_MOTION = { duration: 0 } as const;
const SLIDE = { type: 'spring', visualDuration: 0.3, bounce: 0 } as const;
const LABEL_IN = { duration: 0.2, delay: 0.05, ease: [0.23, 1, 0.32, 1] } as const;
const LABEL_OUT = { duration: 0.1, ease: [0.23, 1, 0.32, 1] } as const;

function subscribeToReducedMotion(onChange: () => void) {
  const media = window.matchMedia(REDUCED_MOTION_QUERY);
  media.addEventListener('change', onChange);
  return () => media.removeEventListener('change', onChange);
}

export function useReducedMotionPreference() {
  return useSyncExternalStore(
    subscribeToReducedMotion,
    () => window.matchMedia(REDUCED_MOTION_QUERY).matches,
    () => false,
  );
}

export type TabBarItem = {
  id: string;
  label: string;
  icon: ReactNode;
};

export function TabBar({
  items,
  value,
  onChange,
  label,
  idBase,
  className,
}: {
  items: readonly TabBarItem[];
  value: string;
  onChange: (id: string) => void;
  label: string;
  idBase: string;
  className?: string;
}) {
  const reduce = useReducedMotionPreference();
  const refs = useRef(new Map<string, HTMLButtonElement>());
  const index = Math.max(items.findIndex((item) => item.id === value), 0);
  const layout = reduce ? NO_MOTION : SLIDE;

  return (
    <LayoutGroup id={idBase}>
      <div
        role="tablist"
        aria-label={label}
        className={cn('mobile-tablist', className)}
        onKeyDown={(event) => {
          const destinations: Record<string, number> = {
            ArrowRight: index + 1,
            ArrowLeft: index - 1,
            Home: 0,
            End: items.length - 1,
          };
          const target = destinations[event.key];
          if (target === undefined) return;
          event.preventDefault();
          const next = items[(target + items.length) % items.length].id;
          onChange(next);
          refs.current.get(next)?.focus();
        }}
      >
        {items.map((item) => {
          const active = item.id === items[index].id;
          return (
            <motion.button
              key={item.id}
              ref={(element) => {
                if (element) refs.current.set(item.id, element);
                else refs.current.delete(item.id);
              }}
              type="button"
              role="tab"
              id={`${idBase}-tab-${item.id}`}
              aria-selected={active}
              aria-controls="conteudo"
              aria-label={item.label}
              aria-current={active ? 'page' : undefined}
              tabIndex={active ? 0 : -1}
              onClick={() => onChange(item.id)}
              layout
              layoutDependency={value}
              transition={{ layout }}
              className={cn('mobile-tab', active && 'is-active')}
            >
              {active && (
                <motion.span
                  layoutId={`${idBase}-pill`}
                  aria-hidden="true"
                  className="mobile-tab-pill"
                  transition={{ layout }}
                />
              )}
              <motion.span layout="position" layoutDependency={value} transition={{ layout }} className="mobile-tab-content">
                <span className="mobile-tab-icon" aria-hidden="true">{item.icon}</span>
                <AnimatePresence initial={false} mode="popLayout">
                  {active && (
                    <motion.span
                      key="label"
                      aria-hidden="true"
                      initial={{ opacity: 0, filter: reduce ? 'blur(0px)' : 'blur(4px)' }}
                      animate={{ opacity: 1, filter: 'blur(0px)', transition: reduce ? NO_MOTION : LABEL_IN }}
                      exit={{ opacity: 0, filter: 'blur(0px)', transition: reduce ? NO_MOTION : LABEL_OUT }}
                      className="mobile-tab-label"
                    >
                      {item.label}
                    </motion.span>
                  )}
                </AnimatePresence>
              </motion.span>
            </motion.button>
          );
        })}
      </div>
    </LayoutGroup>
  );
}
