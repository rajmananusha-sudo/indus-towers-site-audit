import { useEffect, useMemo, useState } from 'react';
import { Camera, FileCheck2, Layers } from 'lucide-react';
import { AiSettingsModal } from './components/AiSettingsModal';
import { ChecksheetSectionView } from './components/ChecksheetSectionView';
import { ExportShareModal } from './components/ExportShareModal';
import { HeaderBar } from './components/HeaderBar';
import { OperationsCapaHub } from './components/OperationsCapaHub';
import { SiteMetadataCard } from './components/SiteMetadataCard';
import { SitePhotosView } from './components/SitePhotosView';
import { SitesManagerModal } from './components/SitesManagerModal';
import { SummarySignOffView } from './components/SummarySignOffView';
import { CHECK_ITEMS, CHECK_SECTIONS } from './data/checksheetData';
import { createBlankSite, createSampleSites } from './data/sampleSites';
import { loadGeminiConfig, saveGeminiConfig } from './services/geminiInspector';
import { CheckItemResponse, GeminiConfig, SiteAudit } from './types/audit';
import { computeSiteMetrics } from './utils/auditMetrics';
import {
  exportCapaDispatchExcel,
  exportMasterFleetExcel,
  exportMasterFleetPptx,
  exportSiteExcel,
  exportSitePptx,
  exportSitesJson,
} from './utils/exportReports';

const SITES_STORAGE_KEY = 'indus_towers_africa_sites_v1';
const ACTIVE_SITE_STORAGE_KEY = 'indus_towers_africa_active_site_v1';

function loadInitialSites(): SiteAudit[] {
  try {
    const raw = localStorage.getItem(SITES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SiteAudit[];
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback to sample sites
  }
  return createSampleSites();
}

export function App() {
  const [sites, setSites] = useState<SiteAudit[]>(loadInitialSites);
  const [activeSiteId, setActiveSiteId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(ACTIVE_SITE_STORAGE_KEY);
      if (saved) return saved;
    } catch {
      // ignore
    }
    return '';
  });

  const [activeTab, setActiveTab] = useState<string>(CHECK_SECTIONS[0].id);
  const [geminiConfig, setGeminiConfig] = useState<GeminiConfig>(loadGeminiConfig);
  const [sitesModalOpen, setSitesModalOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  const activeSite = useMemo(
    () => sites.find((s) => s.id === activeSiteId) ?? sites[0],
    [sites, activeSiteId]
  );

  useEffect(() => {
    try {
      localStorage.setItem(SITES_STORAGE_KEY, JSON.stringify(sites));
    } catch {
      // ignore quota warnings
    }
  }, [sites]);

  useEffect(() => {
    if (activeSite) {
      try {
        localStorage.setItem(ACTIVE_SITE_STORAGE_KEY, activeSite.id);
      } catch {
        // ignore
      }
    }
  }, [activeSite]);

  const activeMetrics = useMemo(() => computeSiteMetrics(activeSite), [activeSite]);

  const updateSiteById = (siteId: string, updater: (prev: SiteAudit) => SiteAudit) => {
    setSites((prevList) =>
      prevList.map((s) =>
        s.id === siteId ? { ...updater(s), updatedAt: new Date().toISOString() } : s
      )
    );
  };

  const updateActiveSite = (updater: (prev: SiteAudit) => SiteAudit) => {
    updateSiteById(activeSite.id, updater);
  };

  const handleUpdateResponse = (itemId: string, updated: CheckItemResponse) => {
    updateActiveSite((prev) => ({
      ...prev,
      responses: {
        ...prev.responses,
        [itemId]: updated,
      },
    }));
  };

  const handleMarkRestPass = (sectionId: string) => {
    const sectionItemIds = CHECK_ITEMS.filter((it) => it.sectionId === sectionId).map(
      (it) => it.id
    );
    updateActiveSite((prev) => {
      const nextResponses = { ...prev.responses };
      for (const id of sectionItemIds) {
        const current = nextResponses[id] ?? { value: '', observation: '', result: 'Pending' };
        if (current.result === 'Pending') {
          nextResponses[id] = { ...current, result: 'Pass' };
        }
      }
      return { ...prev, responses: nextResponses };
    });
  };

  const handleCreateBlankSite = () => {
    const fresh = createBlankSite();
    setSites((prev) => [fresh, ...prev]);
    setActiveSiteId(fresh.id);
    setActiveTab(CHECK_SECTIONS[0].id);
  };

  const handleLoadSamples = () => {
    const samples = createSampleSites();
    setSites((prev) => {
      const existingIds = new Set(prev.map((s) => s.id));
      const merged = [...prev];
      for (const sample of samples) {
        if (!existingIds.has(sample.id)) merged.push(sample);
      }
      return merged;
    });
    setActiveSiteId(samples[0].id);
  };

  const handleDuplicateSite = (site: SiteAudit) => {
    const copy: SiteAudit = {
      ...JSON.parse(JSON.stringify(site)),
      id: `site-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      metadata: {
        ...site.metadata,
        siteId: `${site.metadata.siteId || 'SITE'}-COPY`,
        siteName: `${site.metadata.siteName || 'Untitled'} (Copy)`,
      },
      updatedAt: new Date().toISOString(),
    };
    setSites((prev) => [copy, ...prev]);
    setActiveSiteId(copy.id);
  };

  const handleDeleteSite = (siteId: string) => {
    if (sites.length <= 1) return;
    const remaining = sites.filter((s) => s.id !== siteId);
    setSites(remaining);
    if (activeSite.id === siteId) {
      setActiveSiteId(remaining[0].id);
    }
  };

  const handleImportJson = (imported: SiteAudit[]) => {
    const normalized = imported.map((s) => ({
      ...createBlankSite(s.metadata),
      ...s,
      id: s.id || `site-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    }));
    setSites((prev) => [...normalized, ...prev]);
    if (normalized[0]) {
      setActiveSiteId(normalized[0].id);
    }
  };

  const handleSaveGeminiConfig = (cfg: GeminiConfig) => {
    saveGeminiConfig(cfg);
    setGeminiConfig(cfg);
  };

  const activeSection = CHECK_SECTIONS.find((s) => s.id === activeTab);

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <HeaderBar
        sites={sites}
        activeSite={activeSite}
        geminiConfig={geminiConfig}
        onSelectSite={(id) => setActiveSiteId(id)}
        onOpenSitesModal={() => setSitesModalOpen(true)}
        onOpenAiSettings={() => setAiModalOpen(true)}
        onExportPpt={() => exportSitePptx(activeSite)}
        onExportExcel={() => exportSiteExcel(activeSite)}
        onOpenExportModal={() => setExportModalOpen(true)}
      />

      <main className="mx-auto max-w-7xl space-y-5 px-4 pt-5">
        {activeTab !== 'capa-hub' && (
          <SiteMetadataCard
            metadata={activeSite.metadata}
            metrics={activeMetrics}
            onChange={(updatedMeta) =>
              updateActiveSite((prev) => ({ ...prev, metadata: updatedMeta }))
            }
          />
        )}

        {/* 15 Main Navigation Tabs */}
        <nav
          aria-label="Checksheet sections and modules"
          className="tabs-scroll flex items-center gap-1.5 overflow-x-auto pb-1.5 no-print"
        >
          {CHECK_SECTIONS.map((sec) => {
            const secItems = CHECK_ITEMS.filter((it) => it.sectionId === sec.id);
            const checked = secItems.filter(
              (it) => (activeSite.responses[it.id]?.result ?? 'Pending') !== 'Pending'
            ).length;
            const isSelected = activeTab === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => setActiveTab(sec.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  isSelected
                    ? 'border-emerald-700 bg-emerald-700 text-white shadow-xs'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
                }`}
              >
                <span>{sec.shortTitle}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                    isSelected
                      ? 'bg-emerald-900/50 text-emerald-100'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {checked}/{secItems.length}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setActiveTab('site-photos')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              activeTab === 'site-photos'
                ? 'border-emerald-700 bg-emerald-700 text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Site Photos</span>
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                activeTab === 'site-photos'
                  ? 'bg-emerald-900/50 text-emerald-100'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              {activeMetrics.photoCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('summary-signoff')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
              activeTab === 'summary-signoff'
                ? 'border-emerald-700 bg-emerald-700 text-white shadow-xs'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FileCheck2 className="h-3.5 w-3.5" />
            <span>Summary &amp; Sign-Off</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('capa-hub')}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
              activeTab === 'capa-hub'
                ? 'border-amber-600 bg-amber-600 text-white shadow-xs'
                : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Operations &amp; CAPA Hub</span>
          </button>
        </nav>

        {/* Active View */}
        {activeSection && (
          <ChecksheetSectionView
            section={activeSection}
            site={activeSite}
            geminiConfig={geminiConfig}
            onUpdateResponse={handleUpdateResponse}
            onMarkRestPass={handleMarkRestPass}
            onNavigateSection={(secId) => setActiveTab(secId)}
            onOpenAiSettings={() => setAiModalOpen(true)}
          />
        )}

        {activeTab === 'site-photos' && (
          <SitePhotosView
            site={activeSite}
            geminiConfig={geminiConfig}
            onUpdatePhotos={(photos) => updateActiveSite((prev) => ({ ...prev, photos }))}
            onUpdatePanoramic={(viewId, capture) =>
              updateActiveSite((prev) => ({
                ...prev,
                panoramics: { ...prev.panoramics, [viewId]: capture },
              }))
            }
            onOpenAiSettings={() => setAiModalOpen(true)}
          />
        )}

        {activeTab === 'summary-signoff' && (
          <SummarySignOffView
            site={activeSite}
            metrics={activeMetrics}
            geminiConfig={geminiConfig}
            onUpdateSite={updateActiveSite}
            onOpenAiSettings={() => setAiModalOpen(true)}
            onExportPptx={() => exportSitePptx(activeSite)}
            onExportExcel={() => exportSiteExcel(activeSite)}
            onOpenShareModal={() => setExportModalOpen(true)}
          />
        )}

        {activeTab === 'capa-hub' && (
          <OperationsCapaHub
            sites={sites}
            onInspectSite={(siteId) => {
              setActiveSiteId(siteId);
              setActiveTab(CHECK_SECTIONS[0].id);
            }}
            onCreateBlankSite={handleCreateBlankSite}
            onUpdateSiteById={updateSiteById}
            onOpenSitesModal={() => setSitesModalOpen(true)}
            onBackToChecksheet={() => setActiveTab(CHECK_SECTIONS[0].id)}
            onExportMasterPptx={() => exportMasterFleetPptx(sites)}
            onExportMasterExcel={() => exportMasterFleetExcel(sites)}
            onExportCapaDispatch={() => exportCapaDispatchExcel(sites)}
          />
        )}
      </main>

      <SitesManagerModal
        isOpen={sitesModalOpen}
        sites={sites}
        activeSiteId={activeSite.id}
        onClose={() => setSitesModalOpen(false)}
        onSelectSite={(id) => setActiveSiteId(id)}
        onCreateBlankSite={handleCreateBlankSite}
        onLoadSamples={handleLoadSamples}
        onDuplicateSite={handleDuplicateSite}
        onDeleteSite={handleDeleteSite}
        onImportJson={handleImportJson}
        onBackupJson={() => exportSitesJson(sites)}
        onExportSiteExcel={(s) => exportSiteExcel(s)}
        onExportSitePptx={(s) => exportSitePptx(s)}
        onExportMasterExcel={() => exportMasterFleetExcel(sites)}
        onExportMasterPptx={() => exportMasterFleetPptx(sites)}
        onOpenCapaHub={() => setActiveTab('capa-hub')}
      />

      <ExportShareModal
        isOpen={exportModalOpen}
        activeSite={activeSite}
        onClose={() => setExportModalOpen(false)}
        onExportSitePptx={() => exportSitePptx(activeSite)}
        onExportSiteExcel={() => exportSiteExcel(activeSite)}
        onExportMasterExcel={() => exportMasterFleetExcel(sites)}
        onExportMasterPptx={() => exportMasterFleetPptx(sites)}
        onExportSiteJson={() =>
          exportSitesJson(
            [activeSite],
            `Indus_Site_${activeSite.metadata.siteId || 'New_Site'}.json`
          )
        }
        onImportSiteJson={handleImportJson}
      />

      <AiSettingsModal
        isOpen={aiModalOpen}
        config={geminiConfig}
        onClose={() => setAiModalOpen(false)}
        onSave={handleSaveGeminiConfig}
      />
    </div>
  );
}

export default App;
