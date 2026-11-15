export type GenderRole = 'male' | 'female';
export type AvatarTier = 'graduate' | 'kdc-teacher' | 'elite-teacher';

export type StageId =
  | 'stage-0-gate'
  | 'stage-1-kdc'
  | 'stage-2-career'
  | 'stage-3-classroom'
  | 'stage-4-boss'
  | 'stage-5-tribute';

export type WeatherMode = 'clear' | 'sunny' | 'rain' | 'night' | 'battle' | 'sky';
export type MediaCategory = 'kdc-imprint' | 'career-story' | 'classroom' | 'tribute';

export interface MediaItem {
  id: string;
  type: 'photo' | 'video';
  src: string;
  thumb: string;
  width: number;
  height: number;
  durationSec?: number;
  category: MediaCategory;
  featured: boolean;
  objectPosition?: 'top' | 'center' | 'bottom';
  caption: string;
  tags: string[];
}

export interface NewspaperArticle {
  id: string;
  stageId: StageId;
  pillarLabel: string;
  genre: 'editorial' | 'story' | 'poem' | 'reflection';
  title: string;
  subtitle: string;
  excerpt: string;
  readTime: string;
  authorLabel: string;
  content: string[];
  highlightQuote?: string;
  relatedMediaIds?: string[];
}

export interface TributeCard {
  id: string;
  sender: string;
  role: string;
  recipient: string;
  message: string;
  accentColor?: string;
  isUserCreated?: boolean;
}

export type SkillId = 'sang-tao' | 'no-luc' | 'linh-hoat' | 'tin-tuong' | 'doan-ket';

export interface PressureMonster {
  id: string;
  name: string;
  subtitle?: string;
  taunt: string;
  counterSkillId: SkillId;
  skillName: string;
  skillTagline: string;
  victoryQuote: string;
  color: string;
}
