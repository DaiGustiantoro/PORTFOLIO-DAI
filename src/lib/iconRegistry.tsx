import React from 'react';
import {
  Aperture,
  Award,
  Box,
  Camera,
  Clapperboard,
  Code2,
  Crop,
  Diamond,
  ExternalLink,
  Film,
  Github,
  Globe,
  Image as ImageIcon,
  Instagram,
  Layers,
  Linkedin,
  Mail,
  MessageCircle,
  Music2,
  Palette,
  PenTool,
  Scissors,
  SlidersHorizontal,
  Sparkles,
  Star,
  Video,
  Youtube,
  Zap,
} from 'lucide-react';

export type PresetIconKey =
  | 'camera'
  | 'aperture'
  | 'sliders'
  | 'clapperboard'
  | 'scissors'
  | 'crop'
  | 'diamond'
  | 'video'
  | 'box'
  | 'layers'
  | 'code'
  | 'pentool'
  | 'palette'
  | 'sparkles'
  | 'award'
  | 'film'
  | 'image'
  | 'zap'
  | 'star'
  | 'globe'
  | 'instagram'
  | 'github'
  | 'linkedin'
  | 'youtube'
  | 'mail'
  | 'whatsapp'
  | 'tiktok'
  | 'link';

export const PRESET_ICON_OPTIONS: { key: PresetIconKey; label: string }[] = [
  { key: 'camera', label: 'Kamera DSLR' },
  { key: 'aperture', label: 'Aperture Lensa' },
  { key: 'sliders', label: 'Sliders / Grading' },
  { key: 'clapperboard', label: 'Clapperboard Film' },
  { key: 'scissors', label: 'Gunting Editing' },
  { key: 'crop', label: 'Crop Komposisi' },
  { key: 'diamond', label: 'Diamond Keyframe' },
  { key: 'video', label: 'Video' },
  { key: 'box', label: '3D Box' },
  { key: 'layers', label: 'Layers / Desain' },
  { key: 'code', label: 'Code / Web' },
  { key: 'pentool', label: 'Pen Tool / Ilustrasi' },
  { key: 'palette', label: 'Palette Warna' },
  { key: 'sparkles', label: 'Sparkles' },
  { key: 'award', label: 'Award / Sertifikasi' },
  { key: 'film', label: 'Film Strip' },
  { key: 'image', label: 'Gambar / Foto' },
  { key: 'zap', label: 'Zap / Energi' },
  { key: 'star', label: 'Bintang' },
  { key: 'globe', label: 'Globe / Web' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'github', label: 'GitHub' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'mail', label: 'Email' },
  { key: 'whatsapp', label: 'WhatsApp / Chat' },
  { key: 'tiktok', label: 'TikTok / Musik' },
  { key: 'link', label: 'Tautan Eksternal' },
];

export const SOCIAL_ICON_OPTIONS: { key: PresetIconKey | ''; label: string }[] = [
  { key: '', label: 'Tanpa ikon (default teks)' },
  { key: 'instagram', label: 'Instagram' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'github', label: 'GitHub' },
  { key: 'youtube', label: 'YouTube' },
  { key: 'tiktok', label: 'TikTok / Musik' },
  { key: 'mail', label: 'Email' },
  { key: 'whatsapp', label: 'WhatsApp' },
  { key: 'globe', label: 'Website / Portfolio' },
  { key: 'link', label: 'Link Eksternal' },
];

export function renderPresetIcon(key: string, className = 'h-5 w-5'): React.ReactNode {
  switch (key) {
    case 'camera':
      return <Camera className={className} />;
    case 'aperture':
      return <Aperture className={className} />;
    case 'sliders':
      return <SlidersHorizontal className={className} />;
    case 'clapperboard':
      return <Clapperboard className={className} />;
    case 'scissors':
      return <Scissors className={className} />;
    case 'crop':
      return <Crop className={className} />;
    case 'diamond':
      return <Diamond className={className} />;
    case 'video':
      return <Video className={className} />;
    case 'box':
      return <Box className={className} />;
    case 'layers':
      return <Layers className={className} />;
    case 'code':
      return <Code2 className={className} />;
    case 'pentool':
      return <PenTool className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'award':
      return <Award className={className} />;
    case 'film':
      return <Film className={className} />;
    case 'image':
      return <ImageIcon className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'star':
      return <Star className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'instagram':
      return <Instagram className={className} />;
    case 'github':
      return <Github className={className} />;
    case 'linkedin':
      return <Linkedin className={className} />;
    case 'youtube':
      return <Youtube className={className} />;
    case 'mail':
      return <Mail className={className} />;
    case 'whatsapp':
      return <MessageCircle className={className} />;
    case 'tiktok':
      return <Music2 className={className} />;
    case 'link':
      return <ExternalLink className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}
