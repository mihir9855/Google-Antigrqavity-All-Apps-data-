package com.mihir.dayflow;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.DownloadManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.Settings;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.File;

public class MainActivity extends Activity {
    private WebView webView;
    private long downloadId = -1L;
    private BroadcastReceiver downloadReceiver;

    @SuppressLint({"SetJavaScriptEnabled", "JavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        android.widget.FrameLayout root = new android.widget.FrameLayout(this);
        root.setBackgroundColor(Color.BLACK);
        webView = new WebView(this);
        webView.setBackgroundColor(Color.parseColor("#f6f4ef"));
        root.addView(webView, new android.widget.FrameLayout.LayoutParams(
            android.view.ViewGroup.LayoutParams.MATCH_PARENT,
            android.view.ViewGroup.LayoutParams.MATCH_PARENT
        ));

        setContentView(root);

        // Keep WebView safely inside black status bar and navigation bar (Android 7-16 / Samsung One UI)
        try {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                int left = 0, top = 0, right = 0, bottom = 0;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    android.graphics.Insets bars = insets.getInsets(
                        android.view.WindowInsets.Type.systemBars()
                        | android.view.WindowInsets.Type.displayCutout()
                        | android.view.WindowInsets.Type.ime()
                    );
                    left = bars.left; top = bars.top; right = bars.right; bottom = bars.bottom;
                } else {
                    left = insets.getSystemWindowInsetLeft();
                    top = insets.getSystemWindowInsetTop();
                    right = insets.getSystemWindowInsetRight();
                    bottom = insets.getSystemWindowInsetBottom();
                }
                v.setPadding(left, top, right, bottom);
                return insets;
            });
            root.requestApplyInsets();
        } catch (Throwable ignored) {}

        // Apply black system bars + white icons AFTER DecorView is attached (prevents Android 11-16 NPE crash)
        root.post(() -> {
            try {
                getWindow().setStatusBarColor(Color.BLACK);
                getWindow().setNavigationBarColor(Color.BLACK);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                    android.view.WindowInsetsController ctrl = getWindow().getInsetsController();
                    if (ctrl != null) {
                        ctrl.setSystemBarsAppearance(0,
                            android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS
                            | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS);
                    }
                }
            } catch (Throwable ignored) {}
        });

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(true);
        s.setAllowFileAccessFromFileURLs(true);
        s.setAllowUniversalAccessFromFileURLs(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
        s.setMediaPlaybackRequiresUserGesture(false);

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient());
        webView.addJavascriptInterface(new DayflowBridge(), "DayflowNative");

        try { ReminderReceiver.ensureChannel(this); } catch (Throwable ignored) {}
        try { registerDownloadReceiver(); } catch (Throwable ignored) {}
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,
                    this::handleAndroidBack
                );
            }
        } catch (Throwable ignored) {}
        webView.loadUrl("file:///android_asset/www/index.html");
    }

    private void registerDownloadReceiver() {
        downloadReceiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context context, Intent intent) {
                long id = intent.getLongExtra(DownloadManager.EXTRA_DOWNLOAD_ID, -1L);
                if (id == downloadId && downloadId != -1L) {
                    promptInstallApk();
                }
            }
        };
        IntentFilter filter = new IntentFilter(DownloadManager.ACTION_DOWNLOAD_COMPLETE);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            registerReceiver(downloadReceiver, filter, Context.RECEIVER_EXPORTED);
        } else {
            registerReceiver(downloadReceiver, filter);
        }
    }

    private void promptInstallApk() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O && !getPackageManager().canRequestPackageInstalls()) {
                Toast.makeText(this, "Allow Dayflow to install updates", Toast.LENGTH_LONG).show();
                Intent perm = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + getPackageName()));
                perm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                startActivity(perm);
                return;
            }
            Uri contentUri = Uri.parse("content://" + ApkFileProvider.AUTHORITY + "/update.apk");
            Intent install = new Intent(Intent.ACTION_VIEW);
            install.setDataAndType(contentUri, "application/vnd.android.package-archive");
            install.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_ACTIVITY_NEW_TASK);
            startActivity(install);
        } catch (Exception e) {
            Toast.makeText(this, "Install failed: " + e.getMessage(), Toast.LENGTH_LONG).show();
        }
    }

    private class DayflowBridge {
        @JavascriptInterface
        public String getVersionName() {
            try {
                PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                return pi.versionName != null ? pi.versionName : "2.0.1";
            } catch (Exception e) {
                return "2.0.1";
            }
        }

        @JavascriptInterface
        public int getVersionCode() {
            try {
                PackageInfo pi = getPackageManager().getPackageInfo(getPackageName(), 0);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    return (int) pi.getLongVersionCode();
                }
                return pi.versionCode;
            } catch (Exception e) {
                return 1;
            }
        }

        @JavascriptInterface
        public void downloadAndInstallApk(final String url) {
            runOnUiThread(() -> {
                try {
                    File dir = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (dir == null) {
                        openExternalUrl(url);
                        return;
                    }
                    File target = new File(dir, "update.apk");
                    if (target.exists()) target.delete();

                    DownloadManager.Request req = new DownloadManager.Request(Uri.parse(url));
                    req.setTitle("Dayflow Update");
                    req.setDescription("Downloading latest Dayflow APK...");
                    req.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                    req.setDestinationInExternalFilesDir(MainActivity.this, Environment.DIRECTORY_DOWNLOADS, "update.apk");
                    req.setMimeType("application/vnd.android.package-archive");

                    DownloadManager dm = (DownloadManager) getSystemService(Context.DOWNLOAD_SERVICE);
                    if (dm != null) {
                        downloadId = dm.enqueue(req);
                        Toast.makeText(MainActivity.this, "Downloading update...", Toast.LENGTH_SHORT).show();
                    } else {
                        openExternalUrl(url);
                    }
                } catch (Exception e) {
                    openExternalUrl(url);
                }
            });
        }

        private int reminderIdFor(String title, String body) {
            String key = (title != null ? title : "") + "|" + (body != null ? body : "");
            int h = key.hashCode();
            if (h == Integer.MIN_VALUE) h = 0;
            return (Math.abs(h) % 900000) + 1000;
        }

        private long parseIsoMillis(String iso) {
            if (iso == null || iso.trim().isEmpty()) return System.currentTimeMillis() + 60000L;
            String s = iso.trim();
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                    return java.time.Instant.parse(s).toEpochMilli();
                }
            } catch (Throwable ignored) {}
            String[] fmts = new String[] {
                "yyyy-MM-dd'T'HH:mm:ss.SSSX",
                "yyyy-MM-dd'T'HH:mm:ssX",
                "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
                "yyyy-MM-dd'T'HH:mm:ss'Z'"
            };
            for (String f : fmts) {
                try {
                    java.text.SimpleDateFormat sdf = new java.text.SimpleDateFormat(f, java.util.Locale.US);
                    sdf.setTimeZone(java.util.TimeZone.getTimeZone("UTC"));
                    java.util.Date d = sdf.parse(s);
                    if (d != null) return d.getTime();
                } catch (Throwable ignored) {}
            }
            return System.currentTimeMillis() + 60000L;
        }

        private void ensureNotifPermission() {
            try {
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                    if (checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS)
                        != android.content.pm.PackageManager.PERMISSION_GRANTED) {
                        requestPermissions(new String[] { android.Manifest.permission.POST_NOTIFICATIONS }, 2001);
                    }
                }
            } catch (Throwable ignored) {}
        }

        @JavascriptInterface
        public void requestNotificationPermission() {
            runOnUiThread(this::ensureNotifPermission);
        }

        @JavascriptInterface
        public void showNotification(final String title, final String body) {
            runOnUiThread(() -> {
                try {
                    ensureNotifPermission();
                    String t = (title != null && !title.trim().isEmpty()) ? title : "Dayflow";
                    String b = body != null ? body : "";
                    ReminderReceiver.showNow(MainActivity.this, reminderIdFor(t, b), t, b);
                } catch (Throwable ignored) {}
            });
        }

        @JavascriptInterface
        public void cancelReminder(final String title, final String body) {
            runOnUiThread(() -> {
                try {
                    String t = (title != null && !title.trim().isEmpty()) ? title : "Dayflow";
                    String b = body != null ? body : "";
                    ReminderReceiver.cancel(MainActivity.this, reminderIdFor(t, b));
                } catch (Throwable ignored) {}
            });
        }

        @JavascriptInterface
        public void scheduleReminder(final String title, final String body, final String timeISO) {
            runOnUiThread(() -> {
                try {
                    ensureNotifPermission();
                    String t = (title != null && !title.trim().isEmpty()) ? title : "Dayflow";
                    String b = body != null ? body : "";
                    long triggerMs = parseIsoMillis(timeISO);
                    if (triggerMs < System.currentTimeMillis() + 1000L) {
                        triggerMs = System.currentTimeMillis() + 5000L;
                    }
                    String bl = b.toLowerCase(java.util.Locale.US);
                    boolean repeatDaily = bl.contains("morning plan") || bl.contains("evening check-in");
                    ReminderReceiver.scheduleAt(MainActivity.this, reminderIdFor(t, b), t, b, triggerMs, repeatDaily);
                    Toast.makeText(MainActivity.this, "Reminder scheduled", Toast.LENGTH_SHORT).show();
                } catch (Throwable ignored) {}
            });
        }

        @JavascriptInterface
        public void updateWidget(final int done, final int total, final int streak, final String nextTitle) {
            runOnUiThread(() -> {
                try {
                    getSharedPreferences(DayflowWidgetProvider.PREFS, Context.MODE_PRIVATE)
                        .edit()
                        .putInt("done", done)
                        .putInt("total", total)
                        .putInt("streak", streak)
                        .putString("next", nextTitle != null ? nextTitle : "Open Dayflow to plan today")
                        .apply();
                    DayflowWidgetProvider.refreshAll(MainActivity.this);
                } catch (Exception ignored) {}
            });
        }

        @JavascriptInterface
        public void openExternalUrl(final String url) {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) {}
            });
        }
    }

    private void handleAndroidBack() {
        if (webView == null) {
            finish();
            return;
        }
        webView.evaluateJavascript("window.DayflowBack ? window.DayflowBack() : false", value -> {
            if ("true".equals(value)) {
                return; // Handled inside Dayflow (closed modal, previous step, or previous tab)
            }
            if (webView.canGoBack()) {
                webView.goBack();
            } else {
                finish();
            }
        });
    }

    @Override
    public void onBackPressed() {
        handleAndroidBack();
    }

    @Override
    protected void onDestroy() {
        if (downloadReceiver != null) {
            try { unregisterReceiver(downloadReceiver); } catch (Exception ignored) {}
        }
        super.onDestroy();
    }
}
