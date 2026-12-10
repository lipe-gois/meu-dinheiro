'use client';

import Link, { type LinkProps } from 'next/link';
import { ArrowRight } from 'lucide-react';
import type { ButtonHTMLAttributes, PointerEvent, ReactNode } from 'react';
import { cn } from '@/lib/utils';
import styles from './flow-button.module.css';

type FlowButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  text?: string;
  variant?: 'outline' | 'primary';
};

const touchTimers = new WeakMap<HTMLElement, number>();

function clearTouch(element: HTMLElement) {
  window.clearTimeout(touchTimers.get(element));
  touchTimers.delete(element);
  delete element.dataset.flowTouch;
}

function showTouch(event: PointerEvent<HTMLElement>) {
  if (event.defaultPrevented || (event.pointerType !== 'touch' && event.pointerType !== 'pen')) return;
  const element = event.currentTarget;
  clearTouch(element);
  element.dataset.flowTouch = '';
  touchTimers.set(element, window.setTimeout(() => clearTouch(element), 240));
}

function FlowContent({ text, icon, showArrows = true }: { text: string; icon?: ReactNode; showArrows?: boolean }) {
  return <>
    {showArrows && <ArrowRight aria-hidden="true" className={cn(styles.arrow, styles.start)} />}
    <span className={styles.label}>{icon}{text}</span>
    <span aria-hidden="true" className={styles.fill} />
    {showArrows && <ArrowRight aria-hidden="true" className={cn(styles.arrow, styles.end)} />}
  </>;
}

export function FlowButton({
  text = 'Avançar', type = 'button', variant = 'outline', className, onPointerDown, onPointerCancel, ...props
}: FlowButtonProps) {
  return <button
    {...props}
    type={type}
    className={cn(styles.control, variant === 'primary' && styles.primary, className)}
    onPointerDown={(event) => {
      onPointerDown?.(event);
      showTouch(event);
    }}
    onPointerCancel={(event) => {
      clearTouch(event.currentTarget);
      onPointerCancel?.(event);
    }}
  >
    <FlowContent text={text} />
  </button>;
}

export function FlowLink({ href, text, icon, showArrows = true }: { href: LinkProps['href']; text: string; icon?: ReactNode; showArrows?: boolean }) {
  return <Link
    href={href}
    className={cn(styles.control, styles.primary)}
    onPointerDown={showTouch}
    onPointerCancel={(event) => clearTouch(event.currentTarget)}
  >
    <FlowContent text={text} icon={icon} showArrows={showArrows} />
  </Link>;
}
