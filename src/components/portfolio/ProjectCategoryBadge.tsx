import { Box, Cpu, Film, Globe, Palette, Tag } from 'lucide-react';
import {
  getProjectCategoryStyle,
  normalizeCategoryName,
  type ProjectCategoryIconKey,
} from '../../lib/projectCategories';

export function ProjectCategoryIcon({
  iconKey,
  className = 'h-3 w-3 shrink-0',
}: {
  iconKey: ProjectCategoryIconKey;
  className?: string;
}) {
  switch (iconKey) {
    case 'film':
      return <Film className={className} />;
    case 'box':
      return <Box className={className} />;
    case 'palette':
      return <Palette className={className} />;
    case 'globe':
      return <Globe className={className} />;
    case 'cpu':
      return <Cpu className={className} />;
    default:
      return <Tag className={className} />;
  }
}

export function ProjectCategoryBadge({
  category,
  className = '',
  showIcon = true,
}: {
  category: string;
  className?: string;
  showIcon?: boolean;
}) {
  const label = normalizeCategoryName(category) || 'Lainnya';
  const style = getProjectCategoryStyle(label);
  return (
    <span
      className={`inline-flex max-w-full items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${style.badgeClass} ${className}`}
    >
      {showIcon ? <ProjectCategoryIcon iconKey={style.iconKey} className="h-3 w-3 shrink-0" /> : null}
      <span className="truncate">{label}</span>
    </span>
  );
}
