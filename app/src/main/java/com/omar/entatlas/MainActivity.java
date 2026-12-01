package com.omar.entatlas;

import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.SystemClock;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.activity.ComponentActivity;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import androidx.activity.SystemBarStyle;
import androidx.activity.result.ActivityResultLauncher;
import androidx.activity.result.contract.ActivityResultContracts;
import androidx.core.content.FileProvider;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.webkit.WebViewAssetLoader;

import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.HashSet;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends ComponentActivity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String START = "https://" + HOST + "/assets/www/index.html";
    /* the web version of the app, where the PDFs are downloaded from */
    private static final String PDF_SITE = "https://ent-atlas-android.enthnanatomy.workers.dev";
    private static final int BAR_COLOR = 0xFF151922;

    private FrameLayout root;
    private WebView web;
    private String lastUrl = START;   // last page shown, to come back to if the renderer is killed
    private ValueCallback<Uri[]> pickCallback;

    /* PDF downloads run here (two at a time at most) instead of a new thread per tap */
    private final ExecutorService pdfPool = Executors.newFixedThreadPool(2);
    private final Set<String> pdfBusy = new HashSet<>();

    private long lastCrash = -120000, crashWindow = -300000;
    private int crashes = 0;
    private long lastBack = 0;

    /* "Restore my progress": the system file picker, for the page's <input type=file> */
    private final ActivityResultLauncher<Intent> pickLauncher = registerForActivityResult(
            new ActivityResultContracts.StartActivityForResult(), result -> {
                Uri[] picked = null;
                Intent data = result.getData();
                if (result.getResultCode() == RESULT_OK && data != null && data.getData() != null)
                    picked = new Uri[]{data.getData()};
                if (pickCallback != null) pickCallback.onReceiveValue(picked);
                pickCallback = null;
            });

    /* "Back up my progress": the system save dialog. The backup waits in a file (not in memory), so it is
       still there if Android closes the app while the dialog is open. */
    private final ActivityResultLauncher<String> saveLauncher = registerForActivityResult(
            new ActivityResultContracts.CreateDocument("application/json"), this::writeBackup);

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        EdgeToEdge.enable(this, SystemBarStyle.dark(Color.TRANSPARENT), SystemBarStyle.dark(Color.TRANSPARENT));

        // The app draws behind the system bars (always so from Android 15); pad the page so nothing sits under
        // the status bar, the navigation bar, a camera cut-out or the keyboard.
        root = new FrameLayout(this);
        root.setBackgroundColor(BAR_COLOR);
        ViewCompat.setOnApplyWindowInsetsListener(root, (v, insets) -> {
            Insets b = insets.getInsets(WindowInsetsCompat.Type.systemBars()
                    | WindowInsetsCompat.Type.displayCutout() | WindowInsetsCompat.Type.ime());
            v.setPadding(b.left, b.top, b.right, b.bottom);
            return WindowInsetsCompat.CONSUMED;
        });
        setContentView(root);

        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                handleBack();
            }
        });

        if (state == null) pdfPool.execute(this::clearSharedPdfs);
        createWebView(state, START);
    }

    private void createWebView(Bundle state, String url) {
        web = new WebView(this);
        root.removeAllViews();
        root.addView(web, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        // follow the phone's font size (Settings > Display > Font size); the app's own Small/Medium/Large applies on top
        float scale = getResources().getConfiguration().fontScale;
        s.setTextZoom(Math.round(Math.max(0.85f, Math.min(scale, 2f)) * 100));

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .setDomain(HOST)
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public void doUpdateVisitedHistory(WebView v, String url, boolean isReload) {
                if (url != null && url.startsWith("https://" + HOST)) lastUrl = url;
            }

            /* Android can kill the page's renderer to free memory. Without this the whole app closes;
               with it we build a fresh WebView and reopen the page the user was on. */
            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail detail) {
                if (v != web) return true;
                // reopen where the reader was; a second crash within a minute goes to the start instead, and a
                // third within two minutes closes the app with a message rather than reloading forever
                long now = SystemClock.elapsedRealtime();
                if (now - crashWindow > 120000) { crashWindow = now; crashes = 0; }
                crashes++;
                boolean again = now - lastCrash < 60000;
                lastCrash = now;
                web = null;
                root.removeView(v);
                v.destroy();
                if (crashes >= 3) {
                    android.widget.Toast.makeText(MainActivity.this,
                            "The app ran out of memory. Please open it again", android.widget.Toast.LENGTH_LONG).show();
                    finish();
                    return true;
                }
                createWebView(null, again ? START : lastUrl);
                return true;
            }

            /* Links that leave the app open in the phone's browser or mail app; any other kind of link
               (intent:, file:, content:, javascript:, ...) is ignored. */
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if (HOST.equals(u.getHost())) return false;
                String scheme = u.getScheme() == null ? "" : u.getScheme().toLowerCase(java.util.Locale.ROOT);
                if (scheme.equals("https") || scheme.equals("mailto")) {
                    Intent i = new Intent(Intent.ACTION_VIEW, u);
                    i.addCategory(Intent.CATEGORY_BROWSABLE);
                    try { startActivity(i); } catch (ActivityNotFoundException ignored) { }
                }
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (pickCallback != null) pickCallback.onReceiveValue(null);
                pickCallback = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                try {
                    pickLauncher.launch(Intent.createChooser(i, "Choose your ENT Companion backup"));
                } catch (ActivityNotFoundException e) {
                    pickCallback = null;
                    return false;
                }
                return true;
            }
        });

        web.addJavascriptInterface(new Bridge(), "Android");
        if (state != null) web.restoreState(state); else web.loadUrl(url);
    }

    /* Ask the page what Back should do: close the image/panel, go to the previous page, or exit. */
    private void handleBack() {
        if (web == null) { finish(); return; }
        long now = SystemClock.elapsedRealtime();
        if (now - lastBack < 120) return;   // ignore a duplicate delivery of the same press
        lastBack = now;
        web.evaluateJavascript("(function(){try{return typeof androidBack==='function'?androidBack():(history.length>1?(history.back(),1):0)}catch(e){return 0}})()", value -> {
            if (!"1".equals(value) && !"\"1\"".equals(value)) finish();
        });
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (web != null) web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (web != null) web.onResume();
    }

    @Override
    protected void onDestroy() {
        if (web != null) { web.destroy(); web = null; }
        pdfPool.shutdown();
        super.onDestroy();
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        if (web != null) web.saveState(out);
    }

    /* A small message at the bottom of the page (the page's own toast), from any thread. */
    private void toast(String msg) {
        runOnUiThread(() -> { if (web != null) web.evaluateJavascript(
                "typeof toast==='function'&&toast(" + org.json.JSONObject.quote(msg) + ")", null); });
    }

    // ---------------------------------------------------------------- backup

    private File pendingBackupFile() {
        return new File(getCacheDir(), "pending-backup.json");
    }

    private void writeBackup(Uri dest) {
        File pending = pendingBackupFile();
        if (dest == null) { pending.delete(); return; }   // the dialog was cancelled
        if (!pending.exists()) { toast("The backup was interrupted. Tap Back up my progress again"); return; }
        try (InputStream in = new FileInputStream(pending);
             OutputStream os = getContentResolver().openOutputStream(dest, "wt")) {
            if (os == null) throw new IOException("no output");
            copy(in, os, null);
            toast("Backup saved");
        } catch (Exception e) {
            toast("Couldn't save the backup");
        } finally {
            pending.delete();
        }
    }

    // ---------------------------------------------------------------- PDFs

    /* PDFs are kept where Android's phone backup does not go: they can be downloaded again, and over 25 MB of
       files would stop the backup of the app altogether, progress included */
    private File pdfDir() {
        File dir = new File(getNoBackupFilesDir(), "pdf");
        if (!dir.exists()) {
            File old = new File(getFilesDir(), "pdf");   // where the first version kept them
            if (!(old.isDirectory() && old.renameTo(dir))) dir.mkdirs();
        }
        return dir;
    }

    private File sharedDir() {
        return new File(getCacheDir(), "shared");
    }

    /* The copies handed to the PDF viewer are only needed while it is open; clear the old ones at start-up. */
    private void clearSharedPdfs() {
        File[] files = sharedDir().listFiles();
        if (files == null) return;
        long cutoff = System.currentTimeMillis() - 60 * 60 * 1000L;   // keep anything handed over in the last hour
        for (File f : files) if (f.lastModified() < cutoff) f.delete();
    }

    /** True on mobile data (or any network that may cost money); saved PDFs are refreshed only off it. */
    private boolean onMeteredNetwork() {
        try {
            android.net.ConnectivityManager cm = (android.net.ConnectivityManager) getSystemService(CONNECTIVITY_SERVICE);
            return cm == null || cm.isActiveNetworkMetered();
        } catch (Exception e) {
            return true;
        }
    }

    private File keptPdf(String id) {
        return new File(pdfDir(), id + ".pdf");
    }

    /** The kept copy of a PDF, downloaded or refreshed from the website when possible; null if there is none. */
    private File fetchPdf(String id) {
        File dir = pdfDir();
        File kept = new File(dir, id + ".pdf"), tag = new File(dir, id + ".etag");
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(PDF_SITE + "/pdf/" + id + ".pdf").openConnection();
            c.setConnectTimeout(15000);
            c.setReadTimeout(60000);
            if (kept.exists() && tag.exists()) c.setRequestProperty("If-None-Match", readText(tag));
            int code = c.getResponseCode();
            if (code == HttpURLConnection.HTTP_NOT_MODIFIED) return kept;
            if (code != HttpURLConnection.HTTP_OK) return kept.exists() ? kept : null;
            final boolean firstTime = !kept.exists();
            final long total = c.getContentLengthLong();
            if (firstTime) toast("Downloading the PDF…");
            File part = new File(dir, id + ".part");
            try (InputStream in = c.getInputStream(); OutputStream os = new FileOutputStream(part)) {
                copy(in, os, firstTime && total > 0 ? new Progress(total) : null);
            }
            if (!isPdf(part)) { part.delete(); return kept.exists() ? kept : null; }
            if (!part.renameTo(kept)) { part.delete(); return kept.exists() ? kept : null; }
            String etag = c.getHeaderField("ETag");
            if (etag != null) {
                try (OutputStream os = new FileOutputStream(tag)) { os.write(etag.getBytes(StandardCharsets.UTF_8)); }
            } else tag.delete();
            return kept;
        } catch (Exception e) {
            return kept.exists() ? kept : null;   // offline: use the kept copy
        } finally {
            if (c != null) c.disconnect();
        }
    }

    /** Shows "Downloading the PDF… 40%" now and then (at most every 1.5 s) during a first download. */
    private class Progress {
        private final long total;
        private long done, lastShown = SystemClock.elapsedRealtime();
        private int lastPct = 0;

        Progress(long total) { this.total = total; }

        void add(int n) {
            done += n;
            int pct = (int) (done * 100 / total);
            long now = SystemClock.elapsedRealtime();
            if (pct < 100 && pct >= lastPct + 10 && now - lastShown >= 1500) {
                lastPct = pct;
                lastShown = now;
                toast("Downloading the PDF… " + pct + "%");
            }
        }
    }

    private static void copy(InputStream in, OutputStream os, Progress p) throws IOException {
        byte[] buf = new byte[65536];
        int n;
        while ((n = in.read(buf)) > 0) {
            os.write(buf, 0, n);
            if (p != null) p.add(n);
        }
    }

    private static boolean isPdf(File f) {
        try (InputStream in = new FileInputStream(f)) {
            byte[] b = new byte[5];
            return f.length() > 1000 && in.read(b) == 5 && new String(b, StandardCharsets.US_ASCII).equals("%PDF-");
        } catch (Exception e) {
            return false;
        }
    }

    private static String readText(File f) throws IOException {
        try (InputStream in = new FileInputStream(f)) {
            byte[] b = new byte[(int) Math.min(f.length(), 512)];
            int n = in.read(b);
            return new String(b, 0, Math.max(n, 0), StandardCharsets.UTF_8).trim();
        }
    }

    /** Open a kept PDF in the phone's PDF viewer (or offer to share/save it if there is none). */
    private void showPdf(File src, String name) {
        try {
            File dir = sharedDir();
            dir.mkdirs();
            String safe = name.replaceAll("[^\\w ,.()-]", "");
            if (safe.isEmpty()) safe = "ENT Companion";
            File out = new File(dir, safe.endsWith(".pdf") ? safe : safe + ".pdf");
            try (InputStream in = new FileInputStream(src); OutputStream os = new FileOutputStream(out)) {
                copy(in, os, null);
            }
            Uri uri = FileProvider.getUriForFile(MainActivity.this, "com.omar.entatlas.files", out);
            Intent view = new Intent(Intent.ACTION_VIEW);
            view.setDataAndType(uri, "application/pdf");
            view.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            Intent send = new Intent(Intent.ACTION_SEND);
            send.setType("application/pdf");
            send.putExtra(Intent.EXTRA_STREAM, uri);
            send.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            runOnUiThread(() -> {
                try {
                    startActivity(view);
                } catch (ActivityNotFoundException e) {
                    startActivity(Intent.createChooser(send, "Open or save the PDF"));
                }
            });
        } catch (Exception e) {
            toast("Couldn't open the PDF");
        }
    }

    private class Bridge {
        /* The PDFs are not inside the app (they would double its size). The first time one is opened it is
           downloaded from the website and kept; after that it opens offline, and is refreshed when it has changed. */
        @JavascriptInterface
        public void openPdf(String id, String name) {
            if (id == null || name == null || !id.matches("[a-z0-9_-]+")) return;
            synchronized (pdfBusy) { if (!pdfBusy.add(id)) return; }
            try {
                pdfPool.execute(() -> {
                    try {
                        File kept = keptPdf(id);
                        if (kept.exists()) {
                            showPdf(kept, name);   // open the saved copy straight away
                            if (!onMeteredNetwork()) fetchPdf(id);   // and, on Wi-Fi, check for a newer one for next time
                            return;
                        }
                        if (fetchPdf(id) == null) {
                            toast("Connect to the internet once to download this PDF");
                            return;
                        }
                        showPdf(kept, name);
                    } finally {
                        synchronized (pdfBusy) { pdfBusy.remove(id); }
                    }
                });
            } catch (java.util.concurrent.RejectedExecutionException e) {   // the app is closing
                synchronized (pdfBusy) { pdfBusy.remove(id); }
            }
        }

        @JavascriptInterface
        public void saveBackup(String name, String json) {
            if (name == null || json == null) return;
            try (OutputStream os = new FileOutputStream(pendingBackupFile())) {
                os.write(json.getBytes(StandardCharsets.UTF_8));
            } catch (IOException e) {
                toast("Couldn't save the backup");
                return;
            }
            runOnUiThread(() -> {
                try {
                    saveLauncher.launch(name);
                } catch (ActivityNotFoundException e) {
                    toast("No app available to save files");
                }
            });
        }
    }
}
