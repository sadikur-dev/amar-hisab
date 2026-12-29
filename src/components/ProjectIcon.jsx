import React from 'react';
import { Home, Bike, Smartphone, Briefcase, Heart, Target } from 'lucide-react';

export function ProjectIcon({ icon, className = 'w-5 h-5' }) {
  switch (icon) {
    case 'home':
      return <Home className={className} />;
    case 'bike':
      return <Bike className={className} />;
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'briefcase':
      return <Briefcase className={className} />;
    case 'heart':
      return <Heart className={className} />;
    default:
      return <Target className={className} />;
  }
}
