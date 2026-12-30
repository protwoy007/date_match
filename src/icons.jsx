import React from 'react';
import {
  Sun,
  Sunset,
  Moon,
  Sparkles,
  Clock,
  Smile,
  Crown,
  Gift,
  Flame,
  Fish,
  Utensils,
  Pizza,
  Soup,
  Sandwich,
  Cake,
  Coffee,
  Flower2,
  Camera,
  Star,
  Mail,
  Music,
  IceCreamCone,
  Dices,
  Heart,
  MapPin
} from 'lucide-react';

const ICON_MAP = {
  sun: Sun,
  sunset: Sunset,
  moon: Moon,
  stars: Sparkles,
  sparkles: Sparkles,
  clock: Clock,
  smile: Smile,
  crown: Crown,
  gift: Gift,
  flame: Flame,
  fish: Fish,
  utensils: Utensils,
  pizza: Pizza,
  soup: Soup,
  sandwich: Sandwich,
  cake: Cake,
  coffee: Coffee,
  flower: Flower2,
  camera: Camera,
  star: Star,
  mail: Mail,
  music: Music,
  icecream: IceCreamCone,
  dice: Dices,
  heart: Heart,
  pin: MapPin
};

export const ICON_CHOICES = [
  { id: 'utensils', label: 'Fork' },
  { id: 'flame', label: 'Spicy' },
  { id: 'pizza', label: 'Pizza' },
  { id: 'soup', label: 'Soup' },
  { id: 'fish', label: 'Sushi' },
  { id: 'cake', label: 'Sweet' },
  { id: 'coffee', label: 'Café' },
  { id: 'flower', label: 'Flower' },
  { id: 'camera', label: 'Photo' },
  { id: 'music', label: 'Music' },
  { id: 'star', label: 'Star' },
  { id: 'gift', label: 'Gift' },
  { id: 'heart', label: 'Heart' },
  { id: 'sun', label: 'Sun' },
  { id: 'moon', label: 'Moon' }
];

export default function PortalIcon({ name, className = 'h-5 w-5' }) {
  const Icon = ICON_MAP[name] || Sparkles;
  return <Icon className={className} />;
}
