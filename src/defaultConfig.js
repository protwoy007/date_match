export const DEFAULT_PORTAL_CONFIG = {
  brandName: 'Date Match',
  heroTitle: 'Just pick your night',
  heroSubtitle: 'A few quick taps. I will handle the rest.',
  heroButton: 'Start',
  finalTitle: 'All set!',
  finalSubtitle: 'Your choices are saved for me. Can’t wait.',
  showBackupDate: false,
  showDressStep: true,
  showExtrasStep: true,
  showSongField: false,
  showNoteField: true,
  autoAdvance: true,
  times: [
    { id: 'sunset', label: 'Sunset', time: '17:30', icon: 'sun' },
    { id: 'dusk', label: 'Evening', time: '19:00', icon: 'sunset' },
    { id: 'dinner', label: 'Night', time: '20:30', icon: 'moon' },
    { id: 'late', label: 'Late Night', time: '22:00', icon: 'stars' }
  ],
  vibes: [
    { id: 'rooftop', title: 'Rooftop', subtitle: 'City lights', imageKey: 'rooftop', enabled: true },
    { id: 'bistro', title: 'Cozy Dinner', subtitle: 'Candlelight', imageKey: 'bistro', enabled: true },
    { id: 'drive', title: 'Night Drive', subtitle: 'Music & road', imageKey: 'drive', enabled: true },
    { id: 'cafe', title: 'Café Walk', subtitle: 'Coffee & talk', imageKey: 'cafe', enabled: true }
  ],
  outfits: [
    { id: 'casual', label: 'Casual', icon: 'smile' },
    { id: 'classic', label: 'Classic', icon: 'sparkles' },
    { id: 'dressup', label: 'Dress Up', icon: 'crown' },
    { id: 'surprise', label: 'Surprise Me', icon: 'gift' }
  ],
  foods: [
    { id: 'biryani', name: 'Biryani', icon: 'flame' },
    { id: 'kebabs', name: 'Kebabs', icon: 'flame' },
    { id: 'sushi', name: 'Sushi', icon: 'fish' },
    { id: 'pasta', name: 'Pasta', icon: 'utensils' },
    { id: 'pizza', name: 'Pizza', icon: 'pizza' },
    { id: 'ramen', name: 'Ramen', icon: 'soup' },
    { id: 'tacos', name: 'Tacos', icon: 'utensils' },
    { id: 'burgers', name: 'Burgers', icon: 'sandwich' },
    { id: 'haleem', name: 'Haleem', icon: 'soup' },
    { id: 'kichuri', name: 'Kichuri', icon: 'soup' },
    { id: 'desserts', name: 'Desserts', icon: 'cake' },
    { id: 'pitha', name: 'Pitha', icon: 'coffee' }
  ],
  extras: [
    { id: 'flowers', label: 'Flowers', icon: 'flower' },
    { id: 'photos', label: 'Photos', icon: 'camera' },
    { id: 'stars', label: 'Stargazing', icon: 'star' },
    { id: 'note', label: 'Love Note', icon: 'mail' },
    { id: 'playlist', label: 'Playlist', icon: 'music' },
    { id: 'icecream', label: 'Ice Cream', icon: 'icecream' },
    { id: 'games', label: 'Games', icon: 'dice' },
    { id: 'surprise', label: 'Surprise Stop', icon: 'gift' }
  ]
};

export function getAmbientMoodForTime(timeStr) {
  if (!timeStr || typeof timeStr !== 'string') {
    return {
      label: 'Evening',
      ambientGlow: 'rgba(201, 157, 107, 0.22)',
      ambientSecondary: 'rgba(200, 130, 137, 0.14)'
    };
  }
  const [hStr, mStr] = timeStr.split(':');
  const mins = Number(hStr) * 60 + Number(mStr || 0);
  if (mins < 18 * 60 + 30) {
    return {
      label: 'Sunset',
      ambientGlow: 'rgba(217, 152, 92, 0.26)',
      ambientSecondary: 'rgba(189, 108, 92, 0.17)'
    };
  }
  if (mins < 20 * 60) {
    return {
      label: 'Evening',
      ambientGlow: 'rgba(201, 157, 107, 0.22)',
      ambientSecondary: 'rgba(116, 114, 158, 0.16)'
    };
  }
  if (mins < 21 * 60 + 30) {
    return {
      label: 'Candlelight',
      ambientGlow: 'rgba(201, 157, 107, 0.22)',
      ambientSecondary: 'rgba(200, 130, 137, 0.15)'
    };
  }
  return {
    label: 'Late Night',
    ambientGlow: 'rgba(148, 162, 198, 0.17)',
    ambientSecondary: 'rgba(201, 157, 107, 0.14)'
  };
}
