export interface Platform {
  id: string;
  name: string;
  nameAr: string;
  color: string;
  gradient: string;
  icon: string;
  domains: string[];
  emoji: string;
}

export const PLATFORMS: Platform[] = [
  {
    id: 'youtube',
    name: 'YouTube',
    nameAr: 'يوتيوب',
    color: '#FF0000',
    gradient: 'from-red-600 to-red-800',
    icon: 'youtube',
    domains: ['youtube.com', 'youtu.be', 'www.youtube.com', 'm.youtube.com', 'youtube-nocookie.com'],
    emoji: '▶️',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    nameAr: 'إنستقرام',
    color: '#E1306C',
    gradient: 'from-pink-500 via-red-500 to-yellow-500',
    icon: 'instagram',
    domains: ['instagram.com', 'www.instagram.com', 'instagr.am'],
    emoji: '📸',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    nameAr: 'فيسبوك',
    color: '#1877F2',
    gradient: 'from-blue-600 to-blue-800',
    icon: 'facebook',
    domains: ['facebook.com', 'www.facebook.com', 'fb.com', 'fb.watch', 'm.facebook.com'],
    emoji: '📘',
  },
  {
    id: 'tiktok',
    name: 'TikTok',
    nameAr: 'تيك توك',
    color: '#000000',
    gradient: 'from-gray-900 to-gray-700',
    icon: 'tiktok',
    domains: ['tiktok.com', 'www.tiktok.com', 'vm.tiktok.com'],
    emoji: '🎵',
  },
  {
    id: 'twitter',
    name: 'Twitter / X',
    nameAr: 'تويتر / X',
    color: '#1DA1F2',
    gradient: 'from-sky-500 to-sky-700',
    icon: 'twitter',
    domains: ['twitter.com', 'www.twitter.com', 'x.com', 'www.x.com', 't.co'],
    emoji: '🐦',
  },
  {
    id: 'snapchat',
    name: 'Snapchat',
    nameAr: 'سناب شات',
    color: '#FFFC00',
    gradient: 'from-yellow-400 to-yellow-600',
    icon: 'snapchat',
    domains: ['snapchat.com', 'www.snapchat.com', 'story.snapchat.com'],
    emoji: '👻',
  },
  {
    id: 'reddit',
    name: 'Reddit',
    nameAr: 'ريديت',
    color: '#FF4500',
    gradient: 'from-orange-500 to-red-600',
    icon: 'reddit',
    domains: ['reddit.com', 'www.reddit.com', 'old.reddit.com', 'v.redd.it'],
    emoji: '🤖',
  },
  {
    id: 'vimeo',
    name: 'Vimeo',
    nameAr: 'فيميو',
    color: '#1AB7EA',
    gradient: 'from-cyan-400 to-blue-500',
    icon: 'vimeo',
    domains: ['vimeo.com', 'www.vimeo.com', 'player.vimeo.com'],
    emoji: '🎬',
  },
  {
    id: 'dailymotion',
    name: 'Dailymotion',
    nameAr: 'ديلي موشن',
    color: '#0066DC',
    gradient: 'from-blue-500 to-indigo-700',
    icon: 'dailymotion',
    domains: ['dailymotion.com', 'www.dailymotion.com', 'dai.ly'],
    emoji: '📹',
  },
  {
    id: 'twitch',
    name: 'Twitch',
    nameAr: 'تويتش',
    color: '#9147FF',
    gradient: 'from-purple-500 to-purple-800',
    icon: 'twitch',
    domains: ['twitch.tv', 'www.twitch.tv', 'clips.twitch.tv'],
    emoji: '🎮',
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    nameAr: 'بينتيريست',
    color: '#E60023',
    gradient: 'from-red-500 to-rose-700',
    icon: 'pinterest',
    domains: ['pinterest.com', 'www.pinterest.com', 'pin.it'],
    emoji: '📌',
  },
  {
    id: 'linkedin',
    name: 'LinkedIn',
    nameAr: 'لينكد إن',
    color: '#0A66C2',
    gradient: 'from-blue-700 to-blue-900',
    icon: 'linkedin',
    domains: ['linkedin.com', 'www.linkedin.com', 'lnkd.in'],
    emoji: '💼',
  },
  {
    id: 'other',
    name: 'Other',
    nameAr: 'منصة أخرى',
    color: '#6366f1',
    gradient: 'from-indigo-500 to-purple-600',
    icon: 'other',
    domains: [],
    emoji: '🌐',
  },
];

export function detectPlatform(url: string): Platform {
  try {
    const urlObj = new URL(url);
    const hostname = urlObj.hostname.toLowerCase().replace(/^www\./, '');

    for (const platform of PLATFORMS) {
      for (const domain of platform.domains) {
        const cleanDomain = domain.replace(/^www\./, '');
        if (hostname === cleanDomain || hostname.endsWith('.' + cleanDomain)) {
          return platform;
        }
      }
    }
  } catch {
    // Invalid URL
  }

  return PLATFORMS[PLATFORMS.length - 1]; // other
}

export function isValidUrl(url: string): boolean {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
}

export function cleanUrl(url: string): string {
  return url.trim();
}
