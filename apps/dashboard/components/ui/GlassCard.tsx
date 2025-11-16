import { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface GlassCardProps {
  children: ReactNode;
  className?: string;
}

export function GlassCard({ children, className }: GlassCardProps) {
  return (
    <div
      className={cn(
        'glass backdrop-blur-xl bg-white/5 border border-white/10 rounded-2xl shadow-lg shadow-cyan-500/5 p-6',
        className
      )}
    >
      {children}
    </div>
  );
}
