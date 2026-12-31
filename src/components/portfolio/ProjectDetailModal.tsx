import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ExternalLink, FileText, X } from 'lucide-react';
import { sanitizePublicCvLabel } from '../../lib/cvSettings';
import { useSiteContent } from '../../lib/SiteContentContext';
import { safeUrl } from '../../lib/supabase';
import type { ProjectRow } from '../../lib/types';
import { ProjectCategoryBadge } from './ProjectCategoryBadge';
import { ProjectVisualCard } from './ProjectVisualCard';

interface ProjectDetailModalProps {
  project: ProjectRow | null;
  onClose: () => void;
  onOpenCv?: () => void;
}

export function ProjectDetailModal({ project, onClose, onOpenCv }: ProjectDetailModalProps) {
  const { content: siteContent } = useSiteContent();
  const footerCfg = siteContent.footer;

  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  return (
    <AnimatePresence>
      {project ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={{ opacity: 0, scale: 0.92, y: 22 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: 'spring', stiffness: 300, damping: 24 }}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 shadow-2xl"
          >
            <button
              type="button"
              aria-label="Tutup detail karya"
              onClick={onClose}
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full bg-[#f3f3f5] text-[#101114] hover:bg-[#101114] hover:text-white transition cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="pr-10">
              <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                <ProjectCategoryBadge category={project.category} className="px-3 py-1 text-xs" />
                <span className="text-[#101114]/50">{project.year}</span>
              </div>
              <h3 className="mt-3 text-2xl font-extrabold tracking-tight">
                {project.title}
              </h3>
            </div>

            <div className="mt-4">
              <ProjectVisualCard project={project} />
            </div>

            <p className="mt-4 text-sm text-[#101114]/75 leading-relaxed">
              {project.summary}
            </p>

            <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
              <div className="rounded-xl bg-[#f3f3f5] p-3">
                <span className="block text-[10px] font-bold uppercase text-[#101114]/45">Peran</span>
                <b className="font-bold">{project.role}</b>
              </div>
              <div className="rounded-xl bg-[#f3f3f5] p-3">
                <span className="block text-[10px] font-bold uppercase text-[#101114]/45">Klien / Konteks</span>
                <b className="font-bold">{project.client}</b>
              </div>
              <div className="rounded-xl bg-[#f3f3f5] p-3">
                <span className="block text-[10px] font-bold uppercase text-[#101114]/45">Tools</span>
                <b className="font-bold">{project.tools}</b>
              </div>
            </div>

            {project.highlights.length > 0 ? (
              <ul className="mt-4 space-y-1.5 text-xs sm:text-sm text-[#101114]/75 list-disc pl-5">
                {project.highlights.map((h, i) => (
                  <li key={i}>{h}</li>
                ))}
              </ul>
            ) : null}

            <div className="mt-6 flex flex-wrap gap-2.5">
              {onOpenCv ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenCv();
                  }}
                  className="inline-flex items-center gap-2 rounded-full bg-[#0061ff] px-4 py-2.5 text-xs font-bold text-white hover:brightness-110 cursor-pointer"
                >
                  <FileText className="h-4 w-4" />
                  {sanitizePublicCvLabel(footerCfg.project_modal_cv_label, 'Lihat di CV')}
                </button>
              ) : null}
              {safeUrl(project.demo_url) ? (
                <a
                  href={safeUrl(project.demo_url)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-[#101114] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#23252c]"
                >
                  <ExternalLink className="h-4 w-4" />
                  {footerCfg.project_modal_open_label || 'Buka Karya'}
                </a>
              ) : null}
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-[#101114]/15 px-4 py-2.5 text-xs font-bold text-[#101114] hover:bg-[#f3f3f5] cursor-pointer"
              >
                {footerCfg.project_modal_close_label || 'Tutup'}
              </button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
