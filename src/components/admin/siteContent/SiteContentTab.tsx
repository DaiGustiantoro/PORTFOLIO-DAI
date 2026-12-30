import React, { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  FileQuestion,
  Globe,
  Heading,
  LayoutTemplate,
  MessageSquareText,
  SlidersHorizontal,
  Sparkles,
  Workflow,
} from 'lucide-react';
import type { SiteContentKey, SiteContentMap, SiteContentSource } from '../../../lib/siteContent';
import type { SocialLinkRow } from '../../../lib/types';
import { AboutFaqSubTab } from './AboutFaqSubTab';
import { ColorGradingSubTab } from './ColorGradingSubTab';
import { ContactFooterSubTab } from './ContactFooterSubTab';
import { FloatingLogosSubTab } from './FloatingLogosSubTab';
import { GlobalNavSubTab } from './GlobalNavSubTab';
import { HeroSubTab } from './HeroSubTab';
import { SectionHeadersSubTab } from './SectionHeadersSubTab';
import { WorkflowSubTab } from './WorkflowSubTab';

type SubTabId =
  | 'global_nav'
  | 'hero'
  | 'floating_logos'
  | 'color_grading'
  | 'section_headers'
  | 'workflow'
  | 'about_faq'
  | 'contact_footer';

interface SiteContentTabProps {
  siteContent: SiteContentMap;
  source: SiteContentSource;
  profileFullName: string;
  profileNickname: string;
  profileUniversity: string;
  profileEmail?: string;
  profileWhatsapp?: string;
  profileLocation?: string;
  profileMajor?: string;
  socialLinks?: SocialLinkRow[];
  onContentSaved: <K extends SiteContentKey>(key: K, next: SiteContentMap[K]) => void;
  notify: (kind: 'success' | 'error' | 'info', text: string) => void;
}

export function SiteContentTab({
  siteContent,
  source,
  profileFullName,
  profileNickname,
  profileUniversity,
  profileEmail = '',
  profileWhatsapp = '',
  profileLocation = '',
  profileMajor = '',
  socialLinks = [],
  onContentSaved,
  notify,
}: SiteContentTabProps) {
  const [subTab, setSubTab] = useState<SubTabId>('global_nav');
  const profileInitial = (profileNickname || profileFullName || 'D').slice(0, 1).toUpperCase();

  const subTabs: { id: SubTabId; label: string; icon: React.ReactNode }[] = [
    { id: 'global_nav', label: 'Global & Navbar', icon: <Globe className="h-4 w-4" /> },
    { id: 'hero', label: 'Hero', icon: <LayoutTemplate className="h-4 w-4" /> },
    { id: 'floating_logos', label: 'Logo Melayang', icon: <Sparkles className="h-4 w-4" /> },
    { id: 'color_grading', label: 'Lab Before/After', icon: <SlidersHorizontal className="h-4 w-4" /> },
    { id: 'section_headers', label: 'Judul Seksi', icon: <Heading className="h-4 w-4" /> },
    { id: 'workflow', label: 'Alur Kerja', icon: <Workflow className="h-4 w-4" /> },
    { id: 'about_faq', label: 'Tentang & FAQ', icon: <FileQuestion className="h-4 w-4" /> },
    { id: 'contact_footer', label: 'Hubungi Aku & Footer', icon: <MessageSquareText className="h-4 w-4" /> },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold tracking-tight">Konten Web (CMS)</h2>
          <p className="text-xs text-[#101114]/55">
            Kelola teks, navbar, hero, logo melayang, lab before/after, judul seksi, alur kerja, tentang, FAQ, kontak, Hubungi Aku, dan footer di tabel{' '}
            <code className="font-mono">public.site_content</code>.
          </p>
        </div>
        <span
          className={`rounded-full px-3 py-1 text-[11px] font-bold ${
            source === 'supabase'
              ? 'bg-[#e8f8ef] text-[#0b8a44]'
              : source === 'partial'
                ? 'bg-[#eef4ff] text-[#0044b3]'
                : 'bg-[#f3f3f5] text-[#101114]/65'
          }`}
        >
          {source === 'supabase'
            ? 'Tersinkron Penuh (Supabase)'
            : source === 'partial'
              ? 'Sebagian dari Supabase + Default'
              : 'Memakai Nilai Default Lokal'}
        </span>
      </div>

      {/* Sub-tab navigation */}
      <div
        role="tablist"
        aria-label="Sub-tab Konten Web"
        className="flex flex-wrap gap-2 rounded-2xl border border-[#101114]/10 bg-white p-2 shadow-xs"
      >
        {subTabs.map((t) => {
          const active = subTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSubTab(t.id)}
              className={`relative inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition cursor-pointer ${
                active ? 'text-[#142006]' : 'text-[#101114]/65 hover:text-[#101114]'
              }`}
            >
              {active ? (
                <motion.span
                  layoutId="siteContentSubTabPill"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-xl bg-[#c6f135]"
                />
              ) : null}
              <span className="relative z-10 inline-flex items-center gap-2">
                {t.icon}
                {t.label}
              </span>
            </button>
          );
        })}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={subTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
        >
          {subTab === 'global_nav' ? (
            <GlobalNavSubTab
              value={siteContent.global_nav}
              profileFullName={profileFullName}
              profileInitial={profileInitial}
              onSaved={(next) => onContentSaved('global_nav', next)}
              notify={notify}
            />
          ) : null}
          {subTab === 'hero' ? (
            <HeroSubTab
              value={siteContent.hero}
              profileNickname={profileNickname}
              profileUniversity={profileUniversity}
              onSaved={(next) => onContentSaved('hero', next)}
              notify={notify}
            />
          ) : null}
          {subTab === 'floating_logos' ? (
            <FloatingLogosSubTab
              value={siteContent.floating_logos}
              onSaved={(next) => onContentSaved('floating_logos', next)}
              notify={notify}
            />
          ) : null}
          {subTab === 'color_grading' ? (
            <ColorGradingSubTab
              value={siteContent.color_grading}
              onSaved={(next) => onContentSaved('color_grading', next)}
              notify={notify}
            />
          ) : null}
          {subTab === 'section_headers' ? (
            <SectionHeadersSubTab
              value={siteContent.section_headers}
              onSaved={(next) => onContentSaved('section_headers', next)}
              notify={notify}
            />
          ) : null}
          {subTab === 'workflow' ? (
            <WorkflowSubTab
              value={siteContent.workflow}
              onSaved={(next) => onContentSaved('workflow', next)}
              notify={notify}
            />
          ) : null}
          {subTab === 'about_faq' ? (
            <AboutFaqSubTab
              aboutValue={siteContent.about}
              faqValue={siteContent.faq}
              onAboutSaved={(next) => onContentSaved('about', next)}
              onFaqSaved={(next) => onContentSaved('faq', next)}
              notify={notify}
            />
          ) : null}
          {subTab === 'contact_footer' ? (
            <ContactFooterSubTab
              contactValue={siteContent.contact_brief}
              footerValue={siteContent.footer}
              profileFullName={profileFullName}
              profileEmail={profileEmail}
              profileWhatsapp={profileWhatsapp}
              profileLocation={profileLocation}
              profileMajor={profileMajor}
              profileUniversity={profileUniversity}
              dbSocialLinks={socialLinks}
              onContactSaved={(next) => onContentSaved('contact_brief', next)}
              onFooterSaved={(next) => onContentSaved('footer', next)}
              notify={notify}
            />
          ) : null}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
