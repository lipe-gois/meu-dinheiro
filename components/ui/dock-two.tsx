'use client';

import * as React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import type { LucideIcon } from 'lucide-react';

interface DockItem {
  icon: LucideIcon;
  label: string;
  onClick?: () => void;
  active?: boolean;
}

interface DockProps {
  className?: string;
  ariaLabel?: string;
  items: DockItem[];
}

interface DockIconButtonProps extends DockItem {
  className?: string;
}

const floatingAnimation = {
  initial: { y: 0 },
  animate: {
    y: [-2, 2, -2],
    transition: {
      duration: 4,
      repeat: Infinity,
      ease: 'easeInOut' as const,
    },
  },
};

const reducedAnimation = {
  initial: { y: 0 },
  animate: { y: 0, transition: { duration: 0 } },
};

const DockIconButton = React.forwardRef<HTMLButtonElement, DockIconButtonProps>(
  ({ icon: Icon, label, onClick, active, className }, ref) => (
    <motion.button
      ref={ref}
      type="button"
      aria-label={label}
      aria-current={active ? 'page' : undefined}
      whileHover={{ scale: 1.04, y: -2 }}
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className={cn('dock-item nav-link', className)}
    >
      <Icon className="dock-icon" aria-hidden="true" />
      <span className="dock-tooltip">{label}</span>
    </motion.button>
  ),
);

DockIconButton.displayName = 'DockIconButton';

const Dock = React.forwardRef<HTMLElement, DockProps>(
  ({ items, className, ariaLabel = 'Navegação principal' }, ref) => {
    const prefersReducedMotion = useReducedMotion();

    return (
      <motion.nav
        ref={ref}
        aria-label={ariaLabel}
        className={cn('app-dock', className)}
      >
        <motion.div
          initial="initial"
          animate="animate"
          variants={prefersReducedMotion ? reducedAnimation : floatingAnimation}
          className="dock-bar"
        >
          {items.map((item) => (
            <DockIconButton key={item.label} {...item} />
          ))}
        </motion.div>
      </motion.nav>
    );
  },
);

Dock.displayName = 'Dock';

export { Dock };
