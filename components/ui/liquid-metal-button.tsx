'use client';

import type { ShaderMount } from '@paper-design/shaders';
import { Sparkles } from 'lucide-react';
import { useEffect, useRef, type MouseEvent } from 'react';
import styles from './liquid-metal-button.module.css';

interface LiquidMetalButtonProps {
  label?: string;
  onClick?: () => void;
  viewMode?: 'text' | 'icon';
  type?: 'button' | 'submit' | 'reset';
  disabled?: boolean;
}

const idleSpeed = 0.6;
const hoverSpeed = 1;

export function LiquidMetalButton({
  label = 'Começar',
  onClick,
  viewMode = 'text',
  type = 'button',
  disabled = false,
}: LiquidMetalButtonProps) {
  const shaderRef = useRef<HTMLSpanElement>(null);
  const shaderMount = useRef<ShaderMount | null>(null);
  const rippleRef = useRef<HTMLSpanElement>(null);
  const rippleAnimation = useRef<Animation | null>(null);
  const speedTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    const layer = shaderRef.current;
    if (!layer) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let stopped = false;

    function unmountShader() {
      shaderMount.current?.dispose();
      shaderMount.current = null;
    }

    const syncMotion = async () => {
      if (motion.matches) {
        unmountShader();
        rippleAnimation.current?.cancel();
        return;
      }

      try {
        const { ShaderMount, liquidMetalFragmentShader } = await import('@paper-design/shaders');
        if (stopped || motion.matches || shaderMount.current) return;
        shaderMount.current = new ShaderMount(layer, liquidMetalFragmentShader, {
          u_colorBack: [0, 0, 0, 0],
          u_colorTint: [1, 1, 1, 1],
          u_repetition: 4,
          u_softness: 0.5,
          u_shiftRed: 0.2,
          u_shiftBlue: 0.2,
          u_distortion: 0,
          u_contour: 0,
          u_angle: 45,
          u_scale: 4,
          u_originX: 0.5,
          u_originY: 0.5,
          u_shape: 0,
          u_isImage: false,
          u_offsetX: 0.1,
          u_offsetY: 0,
        }, undefined, idleSpeed, 0, 1, 100_000);
      } catch {
        // A borda em CSS também funciona em dispositivos sem WebGL.
        layer.replaceChildren();
      }
    };

    void syncMotion();
    motion.addEventListener('change', syncMotion);
    return () => {
      stopped = true;
      motion.removeEventListener('change', syncMotion);
      window.clearTimeout(speedTimer.current);
      rippleAnimation.current?.cancel();
      unmountShader();
    };
  }, []);

  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    const button = event.currentTarget;
    const ripple = rippleRef.current;
    if (ripple && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const rect = button.getBoundingClientRect();
      ripple.style.left = `${event.detail ? event.clientX - rect.left : rect.width / 2}px`;
      ripple.style.top = `${event.detail ? event.clientY - rect.top : rect.height / 2}px`;
      rippleAnimation.current?.cancel();
      rippleAnimation.current = ripple.animate?.([
        { transform: 'translate(-50%, -50%) scale(0)', opacity: 0.55 },
        { transform: 'translate(-50%, -50%) scale(4)', opacity: 0 },
      ], { duration: 600, easing: 'ease-out' }) ?? null;
      shaderMount.current?.setSpeed(2.4);
      window.clearTimeout(speedTimer.current);
      speedTimer.current = window.setTimeout(() => {
        shaderMount.current?.setSpeed(button.matches(':hover') ? hoverSpeed : idleSpeed);
      }, 300);
    }
    onClick?.();
  }

  return <button
    type={type}
    className={viewMode === 'icon' ? `${styles.button} ${styles.icon}` : styles.button}
    disabled={disabled}
    aria-label={viewMode === 'icon' ? label : undefined}
    onPointerEnter={(event) => {
      if (event.pointerType === 'mouse') shaderMount.current?.setSpeed(hoverSpeed);
    }}
    onPointerLeave={() => shaderMount.current?.setSpeed(idleSpeed)}
    onClick={handleClick}
  >
    <span className={styles.shader} ref={shaderRef} aria-hidden="true" />
    <span className={styles.face} aria-hidden="true" />
    <span className={styles.ripple} ref={rippleRef} aria-hidden="true" />
    <span className={styles.label}>
      {viewMode === 'icon' ? <Sparkles size={17} aria-hidden="true" /> : label}
    </span>
  </button>;
}
