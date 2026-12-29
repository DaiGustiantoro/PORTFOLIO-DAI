import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  DEFAULT_SITE_CONTENT,
  fetchSiteContent,
  type SiteContentKey,
  type SiteContentMap,
  type SiteContentSource,
} from './siteContent';

interface SiteContentContextValue {
  content: SiteContentMap;
  source: SiteContentSource;
  loadedKeys: SiteContentKey[];
  errors: string[];
  loading: boolean;
  refreshSiteContent: () => Promise<void>;
  setContentKey: <K extends SiteContentKey>(key: K, value: SiteContentMap[K]) => void;
}

const SiteContentContext = createContext<SiteContentContextValue>({
  content: DEFAULT_SITE_CONTENT,
  source: 'fallback',
  loadedKeys: [],
  errors: [],
  loading: false,
  refreshSiteContent: async () => undefined,
  setContentKey: () => undefined,
});

export function SiteContentProvider({ children }: { children: React.ReactNode }) {
  const [content, setContent] = useState<SiteContentMap>(DEFAULT_SITE_CONTENT);
  const [source, setSource] = useState<SiteContentSource>('fallback');
  const [loadedKeys, setLoadedKeys] = useState<SiteContentKey[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const refreshSiteContent = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchSiteContent();
      setContent(res.data);
      setSource(res.source);
      setLoadedKeys(res.loadedKeys);
      setErrors(res.errors);
    } catch {
      // Tetap gunakan fallback lokal bila gagal — jangan pernah blank
      setSource('fallback');
    } finally {
      setLoading(false);
    }
  }, []);

  const setContentKey = useCallback(<K extends SiteContentKey>(key: K, value: SiteContentMap[K]) => {
    setContent((prev) => ({ ...prev, [key]: value }));
    setLoadedKeys((prev) => (prev.includes(key) ? prev : [...prev, key]));
  }, []);

  useEffect(() => {
    void refreshSiteContent();
  }, [refreshSiteContent]);

  // Sinkronkan document.title secara dinamis dari global_nav.document_title
  useEffect(() => {
    const title = content.global_nav.document_title?.trim();
    if (title) {
      document.title = title;
    }
  }, [content.global_nav.document_title]);

  return (
    <SiteContentContext.Provider
      value={{
        content,
        source,
        loadedKeys,
        errors,
        loading,
        refreshSiteContent,
        setContentKey,
      }}
    >
      {children}
    </SiteContentContext.Provider>
  );
}

export function useSiteContent() {
  return useContext(SiteContentContext);
}
