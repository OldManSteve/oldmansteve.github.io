import {
  BookOpen,
  Camera,
  Coffee,
  Compass,
  Gamepad2,
  Music,
  Sparkles,
  UtensilsCrossed,
  Wrench,
} from 'lucide-react';
import type { BeyondWorkIconKey } from '../../types/navigation';

interface BeyondWorkIconProps {
  icon: BeyondWorkIconKey;
  className?: string;
}

export function BeyondWorkIcon({ icon, className = 'w-4 h-4' }: BeyondWorkIconProps) {
  switch (icon) {
    case 'utensils':
      return <UtensilsCrossed className={className} aria-hidden="true" />;
    case 'gamepad':
      return <Gamepad2 className={className} aria-hidden="true" />;
    case 'compass':
      return <Compass className={className} aria-hidden="true" />;
    case 'book':
      return <BookOpen className={className} aria-hidden="true" />;
    case 'camera':
      return <Camera className={className} aria-hidden="true" />;
    case 'music':
      return <Music className={className} aria-hidden="true" />;
    case 'coffee':
      return <Coffee className={className} aria-hidden="true" />;
    case 'wrench':
      return <Wrench className={className} aria-hidden="true" />;
    case 'sparkles':
    default:
      return <Sparkles className={className} aria-hidden="true" />;
  }
}
