
import { ColorPalette } from './types';

export const PALETTE_CONFIG: Record<ColorPalette, { primary: string; secondary: string; accent: string; gradient: string; glow: string }> = {
  blue: {
    primary: 'bg-blue-600',
    secondary: 'text-blue-400',
    accent: 'border-blue-500/30',
    gradient: 'from-blue-600/20 to-indigo-600/20',
    glow: 'bg-blue-500'
  },
  pink: {
    primary: 'bg-rose-500',
    secondary: 'text-rose-400',
    accent: 'border-rose-500/30',
    gradient: 'from-rose-600/20 to-pink-600/20',
    glow: 'bg-rose-500'
  },
  green: {
    primary: 'bg-emerald-500',
    secondary: 'text-emerald-400',
    accent: 'border-emerald-500/30',
    gradient: 'from-emerald-600/20 to-teal-600/20',
    glow: 'bg-emerald-500'
  },
  purple: {
    primary: 'bg-violet-600',
    secondary: 'text-violet-400',
    accent: 'border-violet-500/30',
    gradient: 'from-violet-600/20 to-purple-600/20',
    glow: 'bg-violet-600'
  }
};
