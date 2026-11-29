import React, { useState } from 'react';
import {
  Sparkles,
  RotateCcw,
  Globe,
  Sun,
  Moon,
  DownloadCloud,
  RefreshCw,
  MessageSquareWarning,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  Bell,
  ExternalLink,
} from 'lucide-react';
import {
  GLASS_INTENSITY_PRESETS,
  LiquidGlassIntensity,
  useKolkataTheme,
} from '../context/themeCore';
import { tr } from '../services/i18n';
import { CURRENT_APP_VERSION } from '../services/releaseNotes';
import { getCommunityReports } from '../services/reportService';
import { ReportIssueModal } from '../components/ReportIssueModal';
import { GITHUB_RELEASES_PAGE } from '../services/updateService';

interface SettingsPageProps {
  installedVersionLabel?: string;
  checkingUpdate?: boolean;
  updateStatusMessage?: string | null;
  onManualUpdateCheck?: () => Promise<void> | void;
  onOpenWhatsNew?: () => void;
  onOpenReleaseAnnouncement?: () => void;
}

const INTENSITIES: { id: LiquidGlassIntensity; label: string; desc: string }[] = [
  { id: 'subtle', label: 'Subtle', desc: `Crisp surface, light blur (${GLASS_INTENSITY_PRESETS.subtle.blurPx}px)` },
  { id: 'balanced', label: 'Balanced', desc: `Translucent layer (${GLASS_INTENSITY_PRESETS.balanced.blurPx}px blur)` },
  { id: 'strong', label: 'Strong', desc: `Deep frosted glass (${GLASS_INTENSITY_PRESETS.strong.blurPx}px blur)` },
];

export const SettingsPage: React.FC<SettingsPageProps> = ({
  installedVersionLabel = CURRENT_APP_VERSION,
  checkingUpdate = false,
  updateStatusMessage,
  onManualUpdateCheck,
  onOpenWhatsNew,
  onOpenReleaseAnnouncement,
}) => {
  const {
    theme,
    toggleTheme,
    simpleMode,
    toggleSimpleMode,
    glass,
    setGlassEnabled,
    setGlassIntensity,
    setGlassCustom,
    resetGlassSettings,
    language,
    setLanguage,
  } = useKolkataTheme();

  const [showReportModal, setShowReportModal] = useState(false);
  const [reportsCount, setReportsCount] = useState<number>(() => getCommunityReports().length);

  return (
    <div className="space-y-6 pb-16 k1-animate-page" data-testid="settings-page">
      {/* Header */}
      <div
        className="rounded-3xl p-6 sm:p-8 border k1-glass-panel"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <div
          className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border mb-2"
          style={{
            backgroundColor: 'var(--k1-primary-soft)',
            borderColor: 'var(--k1-border-strong)',
            color: 'var(--k1-primary)',
          }}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>KOLKATA ONE v{installedVersionLabel}</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold" style={{ color: 'var(--k1-text-primary)' }}>
          {tr(language, 'settingsTitle')}
        </h1>
        <p className="text-xs sm:text-sm mt-1" style={{ color: 'var(--k1-text-secondary)' }}>
          Customise Liquid Glass depth, language, Android/PWA updates, and local privacy preferences.
        </p>
      </div>

      {/* Part 14 & 15: Customisable Liquid Glass Design System */}
      <section
        className="rounded-3xl p-5 sm:p-6 border k1-glass-panel space-y-5"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4" style={{ borderColor: 'var(--k1-border)' }}>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold flex items-center gap-2" style={{ color: 'var(--k1-text-primary)' }}>
              <Sparkles className="w-4 h-4" style={{ color: 'var(--k1-primary)' }} />
              <span>{tr(language, 'appearanceSection')}</span>
            </h2>
            <p className="text-xs mt-0.5" style={{ color: 'var(--k1-text-secondary)' }}>
              Control blur depth and card transparency over the Kolkata heritage backdrop. Saved automatically.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setGlassEnabled(!glass.enabled)}
              role="switch"
              aria-checked={glass.enabled}
              data-testid="liquid-glass-toggle"
              className="px-4 py-2 rounded-full border text-xs font-extrabold transition-colors cursor-pointer"
              style={
                glass.enabled
                  ? { backgroundColor: 'var(--k1-primary)', borderColor: 'var(--k1-primary)', color: '#FFFFFF' }
                  : { backgroundColor: 'var(--k1-bg-elevated)', borderColor: 'var(--k1-border)', color: 'var(--k1-text-primary)' }
              }
            >
              {glass.enabled ? 'Glass Enabled' : 'Glass Off (Solid)'}
            </button>
            <button
              type="button"
              onClick={resetGlassSettings}
              data-testid="liquid-glass-reset"
              className="px-3 py-2 rounded-full border text-xs font-bold flex items-center gap-1 cursor-pointer"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border)',
                color: 'var(--k1-text-secondary)',
              }}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Preset Intensity Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {INTENSITIES.map((preset) => {
            const active = glass.enabled && glass.intensity === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                disabled={!glass.enabled}
                data-testid={`glass-preset-${preset.id}`}
                onClick={() => setGlassIntensity(preset.id)}
                className="p-3.5 rounded-2xl border text-left transition-all disabled:opacity-45 cursor-pointer"
                style={
                  active
                    ? {
                        backgroundColor: 'var(--k1-primary-soft)',
                        borderColor: 'var(--k1-primary)',
                        color: 'var(--k1-primary)',
                      }
                    : {
                        backgroundColor: 'var(--k1-bg-elevated)',
                        borderColor: 'var(--k1-border)',
                        color: 'var(--k1-text-primary)',
                      }
                }
              >
                <div className="text-xs font-extrabold">{preset.label}</div>
                <div className="text-[11px] mt-0.5" style={{ color: 'var(--k1-text-secondary)' }}>
                  {preset.desc}
                </div>
              </button>
            );
          })}
        </div>

        {/* Fine Sliders + Live Interactive Preview */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div className="lg:col-span-6 space-y-4">
            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <label htmlFor="k1-blur-slider" style={{ color: 'var(--k1-text-primary)' }}>
                  Background Blur Radius
                </label>
                <span className="tabular-nums" style={{ color: 'var(--k1-primary)' }}>
                  {glass.enabled ? `${glass.blurPx}px` : '0px (Disabled)'}
                </span>
              </div>
              <input
                id="k1-blur-slider"
                type="range"
                min={0}
                max={24}
                step={1}
                disabled={!glass.enabled}
                value={glass.blurPx}
                onChange={(e) => setGlassCustom({ blurPx: Number(e.target.value) })}
                className="w-full accent-[#C8232C] cursor-pointer disabled:opacity-40"
              />
              <div className="flex justify-between text-[10px]" style={{ color: 'var(--k1-text-muted)' }}>
                <span>Crisp (0px)</span>
                <span>Balanced ({GLASS_INTENSITY_PRESETS.balanced.blurPx}px)</span>
                <span>Heavy (24px)</span>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs font-bold mb-1">
                <label htmlFor="k1-opacity-slider" style={{ color: 'var(--k1-text-primary)' }}>
                  Surface Tint Opacity
                </label>
                <span className="tabular-nums" style={{ color: 'var(--k1-primary)' }}>
                  {glass.enabled ? `${glass.opacityPct}%` : '98% (Solid)'}
                </span>
              </div>
              <input
                id="k1-opacity-slider"
                type="range"
                min={62}
                max={96}
                step={2}
                disabled={!glass.enabled}
                value={glass.opacityPct}
                onChange={(e) => setGlassCustom({ opacityPct: Number(e.target.value) })}
                className="w-full accent-[#C8232C] cursor-pointer disabled:opacity-40"
              />
              <div className="flex justify-between text-[10px]" style={{ color: 'var(--k1-text-muted)' }}>
                <span>Airy Glass (60%)</span>
                <span>Readable Mix (78%)</span>
                <span>Rich Contrast (96%)</span>
              </div>
            </div>
          </div>

          {/* Live Preview Surface */}
          <div className="lg:col-span-6">
            <div
              className="relative rounded-2xl p-4 overflow-hidden border"
              style={{
                borderColor: 'var(--k1-border)',
                background:
                  'linear-gradient(135deg, rgba(200,35,44,0.22) 0%, rgba(11,110,79,0.20) 50%, rgba(180,83,9,0.22) 100%)',
              }}
            >
              <div
                className="rounded-2xl p-4 border k1-glass-panel space-y-2"
                data-testid="liquid-glass-preview"
                style={{
                  backgroundColor: 'var(--k1-bg-glass)',
                  borderColor: 'var(--k1-glass-highlight)',
                  boxShadow: 'var(--k1-shadow-card)',
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--k1-primary)' }}>
                    Live Glass Preview
                  </span>
                  <span
                    className="text-[10px] font-bold px-2 py-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--k1-emerald-soft)', color: 'var(--k1-emerald)' }}
                  >
                    Verified Contrast
                  </span>
                </div>
                <div className="text-sm font-extrabold" style={{ color: 'var(--k1-text-primary)' }}>
                  Howrah Bridge → Sector V Metro
                </div>
                <p className="text-xs" style={{ color: 'var(--k1-text-secondary)' }}>
                  ~28 min • ₹20 Official Slab • Crisp readability across Cream &amp; Midnight themes.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Theme, Language & Simple Mode */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section
          className="rounded-3xl p-5 sm:p-6 border k1-glass-panel space-y-4"
          style={{
            backgroundColor: 'var(--k1-bg-surface)',
            borderColor: 'var(--k1-border)',
            boxShadow: 'var(--k1-shadow-card)',
          }}
        >
          <h2 className="text-base font-extrabold flex items-center gap-2" style={{ color: 'var(--k1-text-primary)' }}>
            <Globe className="w-4 h-4" style={{ color: 'var(--k1-primary)' }} />
            <span>{tr(language, 'languageSection')} &amp; Display</span>
          </h2>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-bold" style={{ color: 'var(--k1-text-primary)' }}>
                  Language (English / বাংলা)
                </div>
                <div className="text-[11px]" style={{ color: 'var(--k1-text-secondary)' }}>
                  Switches primary navigation, buttons &amp; labels.
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                {(['en', 'bn'] as const).map((lng) => (
                  <button
                    key={lng}
                    type="button"
                    data-testid={`lang-btn-${lng}`}
                    onClick={() => setLanguage(lng)}
                    className="px-3 py-1.5 rounded-xl border text-xs font-extrabold cursor-pointer"
                    style={
                      language === lng
                        ? { backgroundColor: 'var(--k1-primary)', borderColor: 'var(--k1-primary)', color: '#FFFFFF' }
                        : { backgroundColor: 'var(--k1-bg-elevated)', borderColor: 'var(--k1-border)', color: 'var(--k1-text-primary)' }
                    }
                  >
                    {lng === 'en' ? 'English' : 'বাংলা'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--k1-border)' }}>
              <div>
                <div className="text-xs font-bold" style={{ color: 'var(--k1-text-primary)' }}>
                  Theme Palette
                </div>
                <div className="text-[11px]" style={{ color: 'var(--k1-text-secondary)' }}>
                  {theme === 'cream' ? 'Heritage Cream & Terracotta' : 'Midnight Indigo Mode'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => toggleTheme()}
                className="px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--k1-bg-elevated)',
                  borderColor: 'var(--k1-border)',
                  color: 'var(--k1-text-primary)',
                }}
              >
                {theme === 'cream' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{theme === 'cream' ? 'Cream' : 'Midnight'}</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2 border-t" style={{ borderColor: 'var(--k1-border)' }}>
              <div>
                <div className="text-xs font-bold" style={{ color: 'var(--k1-text-primary)' }}>
                  {tr(language, 'simpleMode')}
                </div>
                <div className="text-[11px]" style={{ color: 'var(--k1-text-secondary)' }}>
                  Larger text and plain-language directions.
                </div>
              </div>
              <button
                type="button"
                onClick={toggleSimpleMode}
                className="px-3.5 py-1.5 rounded-full border text-xs font-bold cursor-pointer"
                style={
                  simpleMode
                    ? { backgroundColor: 'var(--k1-primary)', borderColor: 'var(--k1-primary)', color: '#FFFFFF' }
                    : { backgroundColor: 'var(--k1-bg-elevated)', borderColor: 'var(--k1-border)', color: 'var(--k1-text-primary)' }
                }
              >
                {simpleMode ? 'On' : 'Off'}
              </button>
            </div>
          </div>
        </section>

        {/* Automatic APK Updates & What's New */}
        <section
          className="rounded-3xl p-5 sm:p-6 border k1-glass-panel space-y-4"
          style={{
            backgroundColor: 'var(--k1-bg-surface)',
            borderColor: 'var(--k1-border)',
            boxShadow: 'var(--k1-shadow-card)',
          }}
        >
          <h2 className="text-base font-extrabold flex items-center gap-2" style={{ color: 'var(--k1-text-primary)' }}>
            <DownloadCloud className="w-4 h-4" style={{ color: 'var(--k1-primary)' }} />
            <span>{tr(language, 'updatesSection')} &amp; Version</span>
          </h2>

          <div
            className="p-3.5 rounded-2xl border space-y-1 text-xs"
            style={{ backgroundColor: 'var(--k1-bg-elevated)', borderColor: 'var(--k1-border)' }}
          >
            <div className="flex items-center justify-between font-bold">
              <span>Installed Version</span>
              <span style={{ color: 'var(--k1-primary)' }}>v{installedVersionLabel}</span>
            </div>
            <p className="text-[11px]" style={{ color: 'var(--k1-text-secondary)' }}>
              Update feed: public GitHub Releases (`PUNJPANDEY/kolkata-one`). iPhone Home Screen PWAs update automatically via Service Worker reload.
            </p>
            <p className="text-[10px]" style={{ color: 'var(--k1-text-muted)' }}>
              Note: Users still on v1.0.0 APK must install v1.1.1 once manually because v1.0.0 shipped before automatic in-app update checking was added.
            </p>
          </div>

          {updateStatusMessage && (
            <div
              className="p-2.5 rounded-xl border text-xs flex items-start gap-2"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border-strong)',
                color: 'var(--k1-text-primary)',
              }}
            >
              {updateStatusMessage.toLowerCase().includes('error') || updateStatusMessage.toLowerCase().includes('could not') ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--k1-amber)' }} />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--k1-emerald)' }} />
              )}
              <span>{updateStatusMessage}</span>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {onManualUpdateCheck && (
              <button
                type="button"
                disabled={checkingUpdate}
                onClick={onManualUpdateCheck}
                data-testid="manual-check-updates-btn"
                className="px-4 py-2 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                style={{ backgroundColor: 'var(--k1-primary)' }}
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdate ? 'animate-spin' : ''}`} />
                <span>{checkingUpdate ? tr(language, 'checkingUpdates') : tr(language, 'checkForUpdates')}</span>
              </button>
            )}

            {onOpenWhatsNew && (
              <button
                type="button"
                onClick={onOpenWhatsNew}
                data-testid="open-whats-new-btn"
                className="px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--k1-bg-elevated)',
                  borderColor: 'var(--k1-border)',
                  color: 'var(--k1-text-primary)',
                }}
              >
                <BookOpen className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} />
                <span>{tr(language, 'whatsNew')}</span>
              </button>
            )}

            {onOpenReleaseAnnouncement && (
              <button
                type="button"
                onClick={onOpenReleaseAnnouncement}
                data-testid="open-release-announcement-btn"
                className="px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                style={{
                  backgroundColor: 'var(--k1-bg-elevated)',
                  borderColor: 'var(--k1-border)',
                  color: 'var(--k1-text-primary)',
                }}
              >
                <Bell className="w-3.5 h-3.5" style={{ color: 'var(--k1-primary)' }} />
                <span>Latest Release Info</span>
              </button>
            )}

            <a
              href={GITHUB_RELEASES_PAGE}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5"
              style={{
                backgroundColor: 'var(--k1-bg-elevated)',
                borderColor: 'var(--k1-border)',
                color: 'var(--k1-text-secondary)',
              }}
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Official Download Page</span>
            </a>
          </div>
        </section>
      </div>

      {/* Feedback & Local Privacy */}
      <section
        className="rounded-3xl p-5 sm:p-6 border k1-glass-panel flex flex-col sm:flex-row sm:items-center justify-between gap-4"
        style={{
          backgroundColor: 'var(--k1-bg-surface)',
          borderColor: 'var(--k1-border)',
          boxShadow: 'var(--k1-shadow-card)',
        }}
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-sm font-extrabold" style={{ color: 'var(--k1-text-primary)' }}>
            <ShieldCheck className="w-4 h-4" style={{ color: 'var(--k1-emerald)' }} />
            <span>Privacy &amp; Community Feedback ({reportsCount} local report{reportsCount !== 1 ? 's' : ''})</span>
          </div>
          <p className="text-xs max-w-2xl" style={{ color: 'var(--k1-text-secondary)' }}>
            Kolkata One does not require sign-in, accounts, or analytics tracking. Your Saved Routes, Recent Journeys, Liquid Glass presets, and Language remain strictly in local device storage.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowReportModal(true)}
          data-testid="settings-report-issue-btn"
          className="px-4 py-2.5 rounded-xl border text-xs font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer"
          style={{
            backgroundColor: 'var(--k1-primary-soft)',
            borderColor: 'var(--k1-border-strong)',
            color: 'var(--k1-primary)',
          }}
        >
          <MessageSquareWarning className="w-4 h-4" />
          <span>{tr(language, 'reportIssue')}</span>
        </button>
      </section>

      {showReportModal && (
        <ReportIssueModal
          onClose={() => {
            setShowReportModal(false);
            setReportsCount(getCommunityReports().length);
          }}
        />
      )}
    </div>
  );
};
