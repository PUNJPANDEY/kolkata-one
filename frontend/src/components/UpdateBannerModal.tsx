import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import {
  DownloadCloud,
  X,
  RefreshCw,
  ExternalLink,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import {
  AvailableUpdateInfo,
  downloadAndPrepareNativeApk,
  openAndroidInstallPermissionSettings,
  triggerNativeApkInstall,
} from '../services/updateService';

interface UpdateBannerModalProps {
  update: AvailableUpdateInfo;
  isNativeAndroid: boolean;
  onDismissForSession: () => void;
}

export const UpdateBannerModal: React.FC<UpdateBannerModalProps> = ({
  update,
  isNativeAndroid,
  onDismissForSession,
}) => {
  const [stage, setStage] = useState<'prompt' | 'downloading' | 'permission_needed' | 'ready' | 'error'>('prompt');
  const [progressPct, setProgressPct] = useState<number>(0);
  const [downloadedPath, setDownloadedPath] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sizeMb = update.apkSizeBytes > 0 ? `${(update.apkSizeBytes / (1024 * 1024)).toFixed(1)} MB` : null;

  const handleStartDownload = async () => {
    if (!update.apkDownloadUrl) {
      window.open(update.releaseUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    if (!isNativeAndroid) {
      window.open(update.apkDownloadUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    setStage('downloading');
    setProgressPct(0);
    setErrorMsg(null);
    try {
      const res = await downloadAndPrepareNativeApk(
        update.apkDownloadUrl,
        update.latestVersion,
        (pct) => setProgressPct(pct)
      );
      setDownloadedPath(res.filePath);
      if (res.needsPermission) {
        setStage('permission_needed');
      } else {
        setStage('ready');
        await triggerNativeApkInstall(res.filePath);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Download or APK verification failed.');
      setStage('error');
    }
  };

  const handleRetryInstall = async () => {
    if (!downloadedPath) return;
    try {
      const outcome = await triggerNativeApkInstall(downloadedPath);
      if (outcome === 'needs_permission') {
        setStage('permission_needed');
      } else {
        setStage('ready');
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to launch Android installer.');
      setStage('error');
    }
  };

  const bannerNode = (
    <div
      className="fixed bottom-4 left-3 right-3 sm:left-6 sm:right-auto sm:w-[410px] z-[1080] rounded-3xl border p-4 k1-overlay-surface k1-animate-modal space-y-3"
      role="dialog"
      aria-label="Kolkata One App Update Available"
      data-testid="update-banner-modal"
      style={{
        backgroundColor: 'var(--k1-bg-overlay)',
        borderColor: 'var(--k1-primary)',
        color: 'var(--k1-text-primary)',
      }}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src="/assets/kolkata-one-logo.png"
            alt="Kolkata One"
            className="h-8 w-auto object-contain shrink-0"
          />
          <div className="min-w-0">
            <div className="text-[10px] font-extrabold uppercase tracking-wider" style={{ color: 'var(--k1-primary)' }}>
              Update Available
            </div>
            <h3 className="text-sm font-extrabold truncate">
              v{update.currentVersion} → v{update.latestVersion} {sizeMb ? `(${sizeMb})` : ''}
            </h3>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismissForSession}
          aria-label="Remind me later"
          className="p-1.5 rounded-full border cursor-pointer"
          style={{
            backgroundColor: 'var(--k1-bg-elevated)',
            borderColor: 'var(--k1-border)',
            color: 'var(--k1-text-secondary)',
          }}
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs leading-snug line-clamp-3" style={{ color: 'var(--k1-text-secondary)' }}>
        {update.releaseNotes}
      </p>

      {stage === 'downloading' && (
        <div className="space-y-1.5">
          <div className="flex justify-between text-[11px] font-bold">
            <span>Downloading &amp; verifying APK...</span>
            <span className="tabular-nums" style={{ color: 'var(--k1-primary)' }}>{progressPct}%</span>
          </div>
          <div className="h-2 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--k1-bg-muted)' }}>
            <div
              className="h-full transition-all duration-200"
              style={{ width: `${progressPct}%`, backgroundColor: 'var(--k1-primary)' }}
            />
          </div>
        </div>
      )}

      {stage === 'permission_needed' && (
        <div
          className="p-2.5 rounded-xl border text-[11px] space-y-2"
          style={{ backgroundColor: 'var(--k1-amber-soft)', borderColor: 'var(--k1-amber)' }}
        >
          <div className="flex items-start gap-1.5 font-bold">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--k1-amber)' }} />
            <span>
              Allow "Install unknown apps" for Kolkata One in Android Settings, then tap Install.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => openAndroidInstallPermissionSettings()}
              className="px-3 py-1.5 rounded-lg text-[11px] font-extrabold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--k1-amber)' }}
            >
              Open Permission Settings
            </button>
            <button
              type="button"
              onClick={handleRetryInstall}
              className="px-3 py-1.5 rounded-lg border text-[11px] font-bold cursor-pointer"
              style={{ backgroundColor: 'var(--k1-bg-surface)', borderColor: 'var(--k1-border)' }}
            >
              Install Now
            </button>
          </div>
        </div>
      )}

      {stage === 'ready' && (
        <div className="text-xs font-bold flex items-center gap-1.5" style={{ color: 'var(--k1-emerald)' }}>
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>APK verified. Android installer opened.</span>
        </div>
      )}

      {stage === 'error' && errorMsg && (
        <div
          className="p-2.5 rounded-xl border text-[11px] font-semibold"
          style={{ backgroundColor: 'var(--k1-primary-soft)', borderColor: 'var(--k1-primary)', color: 'var(--k1-primary)' }}
        >
          {errorMsg}
        </div>
      )}

      <div className="flex items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={onDismissForSession}
          className="px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer"
          style={{
            backgroundColor: 'var(--k1-bg-elevated)',
            borderColor: 'var(--k1-border)',
            color: 'var(--k1-text-secondary)',
          }}
        >
          Later
        </button>

        <div className="flex items-center gap-2">
          <a
            href={update.releaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-2.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1"
            style={{
              backgroundColor: 'var(--k1-bg-elevated)',
              borderColor: 'var(--k1-border)',
              color: 'var(--k1-text-primary)',
            }}
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>GitHub</span>
          </a>

          {stage !== 'downloading' && (
            <button
              type="button"
              onClick={stage === 'ready' ? handleRetryInstall : handleStartDownload}
              className="px-4 py-2 rounded-xl text-xs font-extrabold text-white flex items-center gap-1.5 cursor-pointer"
              style={{ backgroundColor: 'var(--k1-primary)' }}
            >
              {stage === 'error' ? <RefreshCw className="w-3.5 h-3.5" /> : <DownloadCloud className="w-3.5 h-3.5" />}
              <span>{stage === 'error' ? 'Retry' : isNativeAndroid ? 'Update Now' : 'Download APK'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );

  if (typeof document === 'undefined') return bannerNode;
  return createPortal(bannerNode, document.body);
};
