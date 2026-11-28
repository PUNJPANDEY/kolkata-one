package com.teamakya.kolkataone;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;

import androidx.core.content.FileProvider;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@CapacitorPlugin(name = "KolkataOneUpdater")
public class KolkataOneUpdaterPlugin extends Plugin {
    private static final String ALLOWED_PRIMARY_PREFIX =
            "https://github.com/PUNJPANDEY/kolkata-one/releases/download/";
    private static final ExecutorService EXECUTOR = Executors.newSingleThreadExecutor();

    private String bytesToHex(byte[] bytes) {
        StringBuilder sb = new StringBuilder();
        for (byte b : bytes) {
            sb.append(String.format(Locale.US, "%02x", b));
        }
        return sb.toString();
    }

    @SuppressWarnings("deprecation")
    private String extractCertSha256(PackageInfo pkgInfo) {
        try {
            Signature[] sigs = null;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && pkgInfo.signingInfo != null) {
                sigs = pkgInfo.signingInfo.hasMultipleSigners()
                        ? pkgInfo.signingInfo.getApkContentsSigners()
                        : pkgInfo.signingInfo.getSigningCertificateHistory();
            }
            if ((sigs == null || sigs.length == 0) && pkgInfo.signatures != null) {
                sigs = pkgInfo.signatures;
            }
            if (sigs == null || sigs.length == 0) return "";
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return bytesToHex(md.digest(sigs[0].toByteArray()));
        } catch (Exception e) {
            return "";
        }
    }

    @SuppressWarnings("deprecation")
    private PackageInfo getInstalledPkgInfo(Context ctx) throws PackageManager.NameNotFoundException {
        PackageManager pm = ctx.getPackageManager();
        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? (PackageManager.GET_SIGNING_CERTIFICATES | PackageManager.GET_SIGNATURES)
                : PackageManager.GET_SIGNATURES;
        return pm.getPackageInfo(ctx.getPackageName(), flags);
    }

    @SuppressWarnings("deprecation")
    private PackageInfo getArchivePkgInfo(Context ctx, String apkPath) {
        PackageManager pm = ctx.getPackageManager();
        int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? (PackageManager.GET_SIGNING_CERTIFICATES | PackageManager.GET_SIGNATURES)
                : PackageManager.GET_SIGNATURES;
        return pm.getPackageArchiveInfo(apkPath, flags);
    }

    private boolean isAllowedRedirectHost(String host) {
        if (host == null) return false;
        String h = host.toLowerCase(Locale.US);
        return h.equals("github.com")
                || h.equals("objects.githubusercontent.com")
                || h.equals("release-assets.githubusercontent.com")
                || h.endsWith(".githubusercontent.com");
    }

    @SuppressWarnings("deprecation")
    private long extractVersionCode(PackageInfo info) {
        return Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
                ? info.getLongVersionCode()
                : info.versionCode;
    }

    @PluginMethod
    public void getAppVersion(PluginCall call) {
        try {
            Context ctx = getContext();
            PackageInfo info = getInstalledPkgInfo(ctx);
            long versionCode = extractVersionCode(info);
            JSObject res = new JSObject();
            res.put("packageName", ctx.getPackageName());
            res.put("versionName", info.versionName != null ? info.versionName : "1.1.0");
            res.put("versionCode", versionCode);
            res.put("certSha256", extractCertSha256(info));
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Unable to read installed app version: " + e.getMessage());
        }
    }

    @PluginMethod
    public void canRequestPackageInstalls(PluginCall call) {
        boolean canInstall = Build.VERSION.SDK_INT < Build.VERSION_CODES.O
                || getContext().getPackageManager().canRequestPackageInstalls();
        JSObject res = new JSObject();
        res.put("canInstall", canInstall);
        call.resolve(res);
    }

    @PluginMethod
    public void openUnknownSourcesSettings(PluginCall call) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            Intent intent = new Intent(
                    Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
                    Uri.parse("package:" + getContext().getPackageName())
            );
            intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
            getContext().startActivity(intent);
        }
        call.resolve();
    }

    @PluginMethod
    public void downloadAndVerifyApk(PluginCall call) {
        String rawUrl = call.getString("url", "");
        String expectedVersion = call.getString("expectedVersion", "");
        if (rawUrl == null || !rawUrl.startsWith(ALLOWED_PRIMARY_PREFIX) || !rawUrl.toLowerCase(Locale.US).contains(".apk")) {
            call.reject("Rejected update source: asset URL is not an official Kolkata One GitHub release APK.");
            return;
        }

        EXECUTOR.execute(() -> {
            HttpURLConnection conn = null;
            File outFile = null;
            try {
                Context ctx = getContext();
                File updatesDir = new File(ctx.getCacheDir(), "updates");
                if (!updatesDir.exists()) {
                    updatesDir.mkdirs();
                } else {
                    File[] old = updatesDir.listFiles();
                    if (old != null) {
                        for (File f : old) {
                            f.delete();
                        }
                    }
                }
                outFile = new File(updatesDir, "kolkata-one-update.apk");

                String currentUrl = rawUrl;
                for (int hops = 0; hops < 5; hops++) {
                    URL u = new URL(currentUrl);
                    if (!"https".equalsIgnoreCase(u.getProtocol()) || !isAllowedRedirectHost(u.getHost())) {
                        throw new SecurityException("Disallowed download host: " + u.getHost());
                    }
                    conn = (HttpURLConnection) u.openConnection();
                    conn.setInstanceFollowRedirects(false);
                    conn.setConnectTimeout(15000);
                    conn.setReadTimeout(30000);
                    conn.setRequestProperty("Accept", "application/vnd.android.package-archive,application/octet-stream");
                    int status = conn.getResponseCode();
                    if (status == HttpURLConnection.HTTP_MOVED_TEMP
                            || status == HttpURLConnection.HTTP_MOVED_PERM
                            || status == HttpURLConnection.HTTP_SEE_OTHER
                            || status == 307
                            || status == 308) {
                        String loc = conn.getHeaderField("Location");
                        conn.disconnect();
                        if (loc == null || loc.isEmpty()) {
                            throw new IllegalStateException("Empty redirect location");
                        }
                        currentUrl = loc;
                        continue;
                    }
                    if (status < 200 || status >= 300) {
                        throw new IllegalStateException("HTTP " + status + " downloading APK");
                    }
                    break;
                }

                if (conn == null) {
                    throw new IllegalStateException("Too many redirects");
                }

                long totalBytes = conn.getContentLengthLong();
                long downloaded = 0;
                int lastPercent = -1;

                try (InputStream in = new BufferedInputStream(conn.getInputStream());
                     FileOutputStream fos = new FileOutputStream(outFile)) {
                    byte[] buf = new byte[16384];
                    int read;
                    while ((read = in.read(buf)) != -1) {
                        fos.write(buf, 0, read);
                        downloaded += read;
                        if (totalBytes > 0) {
                            int pct = (int) Math.min(100, (downloaded * 100) / totalBytes);
                            if (pct != lastPercent) {
                                lastPercent = pct;
                                JSObject prog = new JSObject();
                                prog.put("receivedBytes", downloaded);
                                prog.put("totalBytes", totalBytes);
                                prog.put("percent", pct);
                                notifyListeners("downloadProgress", prog);
                            }
                        }
                    }
                    fos.getFD().sync();
                }

                if (outFile.length() < 100000) {
                    outFile.delete();
                    call.reject("Downloaded file is too small to be a valid Android APK.");
                    return;
                }

                try (FileInputStream checkFis = new FileInputStream(outFile)) {
                    int b0 = checkFis.read();
                    int b1 = checkFis.read();
                    if (b0 != 0x50 || b1 != 0x4B) {
                        outFile.delete();
                        call.reject("Downloaded file is not a valid APK archive (invalid header).");
                        return;
                    }
                }

                PackageInfo installed = getInstalledPkgInfo(ctx);
                PackageInfo archive = getArchivePkgInfo(ctx, outFile.getAbsolutePath());
                if (archive == null) {
                    outFile.delete();
                    call.reject("Android PackageManager could not parse the downloaded APK.");
                    return;
                }
                if (!ctx.getPackageName().equals(archive.packageName)) {
                    outFile.delete();
                    call.reject("Package ID mismatch: expected " + ctx.getPackageName() + ", got " + archive.packageName);
                    return;
                }

                String installedCert = extractCertSha256(installed);
                String archiveCert = extractCertSha256(archive);
                if (!installedCert.isEmpty() && !archiveCert.isEmpty() && !installedCert.equals(archiveCert)) {
                    outFile.delete();
                    call.reject("Signing certificate mismatch: downloaded APK was not signed by Team AKYA's release key.");
                    return;
                }

                long installedCode = extractVersionCode(installed);
                long archiveCode = extractVersionCode(archive);
                if (archiveCode <= installedCode) {
                    outFile.delete();
                    call.reject("Update rejected: archive versionCode (" + archiveCode + ") is not newer than installed (" + installedCode + ").");
                    return;
                }

                if (expectedVersion != null && !expectedVersion.isEmpty() && archive.versionName != null) {
                    String cleanExp = expectedVersion.replaceFirst("^v", "");
                    String cleanArch = archive.versionName.replaceFirst("^v", "");
                    if (!cleanArch.equals(cleanExp)) {
                        outFile.delete();
                        call.reject("APK version mismatch: expected " + cleanExp + ", got " + cleanArch);
                        return;
                    }
                }

                JSObject res = new JSObject();
                res.put("filePath", outFile.getAbsolutePath());
                res.put("packageName", archive.packageName);
                res.put("versionName", archive.versionName != null ? archive.versionName : "");
                res.put("sizeBytes", outFile.length());
                res.put("verified", true);
                call.resolve(res);
            } catch (Exception e) {
                if (outFile != null && outFile.exists()) outFile.delete();
                call.reject("Update download failed: " + e.getMessage());
            } finally {
                if (conn != null) conn.disconnect();
            }
        });
    }

    @PluginMethod
    public void installDownloadedApk(PluginCall call) {
        String filePath = call.getString("filePath", "");
        if (filePath == null || filePath.isEmpty()) {
            call.reject("Missing downloaded APK path.");
            return;
        }
        File apkFile = new File(filePath);
        if (!apkFile.exists()) {
            call.reject("Downloaded APK file no longer exists. Please retry download.");
            return;
        }
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                && !getContext().getPackageManager().canRequestPackageInstalls()) {
            JSObject res = new JSObject();
            res.put("needsPermission", true);
            call.resolve(res);
            return;
        }
        try {
            Context ctx = getContext();
            Uri contentUri = FileProvider.getUriForFile(
                    ctx,
                    ctx.getPackageName() + ".fileprovider",
                    apkFile
            );
            Intent installIntent = new Intent(Intent.ACTION_VIEW);
            installIntent.setDataAndType(contentUri, "application/vnd.android.package-archive");
            installIntent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            ctx.startActivity(installIntent);

            JSObject res = new JSObject();
            res.put("needsPermission", false);
            res.put("started", true);
            call.resolve(res);
        } catch (Exception e) {
            call.reject("Could not open Android installer: " + e.getMessage());
        }
    }
}
