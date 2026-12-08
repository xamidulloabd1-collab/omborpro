'use client';

import { useRef } from 'react';
import { motion, useMotionValue, useMotionTemplate } from 'framer-motion';
import { cn } from '@/lib/cn';

interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'base' | 'premium';
  interactive?: boolean;
  children: React.ReactNode;
}

export function GlassCard({
  variant = 'base',
  interactive = true,
  className,
  children,
  ...props
}: GlassCardProps) {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const ref = useRef<HTMLDivElement>(null);

  function handleMouseMove(e: React.MouseEvent<HTMLDivElement>) {
    if (!interactive || !ref.current) return;
    const { left, top } = ref.current.getBoundingClientRect();
    mouseX.set(e.clientX - left);
    mouseY.set(e.clientY - top);
  }

  const spotlight = useMotionTemplate`radial-gradient(
    600px circle at ${mouseX}px ${mouseY}px,
    rgba(255,255,255,0.35),
    rgba(124,58,237,0.08) 40%,
    transparent 80%
  )`;

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      className={cn(
        variant === 'premium' ? 'glass-premium' : 'glass',
        interactive && 'hover-lift group',
        'rounded-2xl relative overflow-hidden',
        className
      )}
      {...props}
    >
      {interactive && (
        <motion.div
          className="pointer-events-none absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-500 z-0"
          style={{ background: spotlight }}
        />
      )}
      <div className="relative z-10">{children}</div>
    </div>
  );
}
