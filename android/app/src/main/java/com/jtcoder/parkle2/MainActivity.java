package com.jtcoder.parkle2;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.NetworkRequest;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.os.SystemClock;
import android.provider.Settings;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebBackForwardList;
import android.webkit.WebViewClient;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.lang.ref.WeakReference;
import java.net.HttpURLConnection;
import java.net.URL;
import org.json.JSONObject;
import org.json.JSONTokener;

// The WebView's origin data and the app's native backup survive a renderer replacement.
// The built-in copy is a fallback only; valid legacy exports are merged, never replaced.
public class MainActivity extends Activity {
    static final String HOME = "https://jt-coder321.github.io/parkle-2/";
    static final String BUILT_IN = "file:///android_asset/game/index.html";
    static final String READ_OLD = "JSON.stringify({s:localStorage.getItem('parkle2'),sb:localStorage.getItem('parkle2.sb')})";
    static final String GIVE_OLD = "(function(o){if(document.title!=='Parkle 2')return 'wait';o=JSON.parse(o);if(!o)return 'none';"
        + "if(o.sb&&!localStorage.getItem('parkle2.sb'))localStorage.setItem('parkle2.sb',o.sb);"
        + "if(!o.s)return 'none';localStorage.setItem('parkle2.import',o.s);return 'reload'})(%s)";

    // Only UI-thread code operates a WebView. The lock fences native bridge saves
    // and callback registration across retirement; it does not cover network I/O.
    private final Object viewLock = new Object();
    volatile WebView web;
    private volatile boolean destroyed;
    SharedPreferences prefs;
    final Handler handler = new Handler(Looper.getMainLooper());
    private final RendererRecoveryPolicy rendererPolicy = new RendererRecoveryPolicy();
    private FrameLayout root;
    private boolean resumed, recoveryPending, recoveryBlocked;
    private boolean exporting, exportStay, reading, importing, probing, retryPending;
    private int homeRetries, navigation;
    private String destination;
    private ConnectivityManager.NetworkCallback netCallback;

    // Package-private overrides are used only by the isolated native QA variant.
    String homeUrl() { return HOME; }
    String builtInUrl() { return BUILT_IN; }
    long elapsedRealtime() { return SystemClock.elapsedRealtime(); }
    boolean recoveryBlocked() { return recoveryBlocked; }
    private boolean current(WebView v) { return !destroyed && v != null && web == v; }
    private boolean samePage(WebView v, int epoch) { return current(v) && navigation == epoch; }
    private boolean atHome(String url) { return url != null && url.startsWith(homeUrl()); }
    private boolean atBuiltIn(String url) { return url != null && url.startsWith(builtInUrl()); }
    private void postFor(WebView v, long delay, Runnable r) {
        synchronized (viewLock) {
            if (!current(v)) return;
            handler.postDelayed(() -> { if (current(v)) r.run(); }, delay);
        }
    }

    boolean networkUp() {
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            Network n = cm.getActiveNetwork();
            if (n == null) return false;
            NetworkCapabilities c = cm.getNetworkCapabilities(n);
            return c != null && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)
                && c.hasCapability(NetworkCapabilities.NET_CAPABILITY_VALIDATED);
        } catch (Exception e) { return false; }
    }

    // A successful JS evaluation yields a JSON-encoded string containing the snapshot.
    // null, an interrupted evaluation, or malformed payload never erases a pending export.
    static boolean validSnapshot(String value) {
        try {
            if (value == null) return false;
            Object inner = new JSONTokener(value).nextValue();
            if (!(inner instanceof String)) return false;
            JSONObject snapshot = new JSONObject((String) inner);
            return snapshot.has("s") && snapshot.has("sb")
                && (snapshot.isNull("s") || snapshot.get("s") instanceof String)
                && (snapshot.isNull("sb") || snapshot.get("sb") instanceof String);
        } catch (Exception e) { return false; }
    }

    private static boolean snapshotHasPayload(String value) {
        if (!validSnapshot(value)) return false;
        try {
            JSONObject snapshot = new JSONObject((String) new JSONTokener(value).nextValue());
            return !snapshot.isNull("s") || !snapshot.isNull("sb");
        } catch (Exception e) { return false; }
    }

    private void readBuiltInSave(WebView v, boolean goHome) {
        if (!current(v) || reading || !atBuiltIn(v.getUrl())) return;
        final int epoch = navigation;
        reading = true;
        v.evaluateJavascript(READ_OLD, val -> {
            if (!samePage(v, epoch)) return;
            reading = false;
            if (!atBuiltIn(v.getUrl()) || !validSnapshot(val)) return;
            // Keep a previously exported, not-yet-imported legacy snapshot.
            // The current game's separate native mirror carries subsequent progress.
            if (!prefs.getBoolean("exported", false) || prefs.getBoolean("imported", false)
                    || !snapshotHasPayload(prefs.getString("old", null))) {
                if (!prefs.edit().putString("old", val).putBoolean("exported", true)
                        .putBoolean("imported", false).commit()) return;
            }
            if (goHome) { homeRetries = 0; loadHome(v); }
        });
    }

    private void loadHome(WebView v) {
        if (!current(v)) return;
        destination = homeUrl(); navigation++; retryPending = false;
        exporting = exportStay = reading = importing = probing = false;
        v.loadUrl(destination);
    }

    private void loadBuiltIn(WebView v, boolean exportToHome) {
        if (!current(v)) return;
        destination = builtInUrl(); navigation++; retryPending = false;
        exporting = exportToHome; exportStay = !exportToHome;
        reading = importing = probing = false;
        v.loadUrl(destination);
    }

    private void homeFailed(WebView v) {
        if (!current(v) || !homeUrl().equals(destination) || retryPending) return;
        if (networkUp() && homeRetries < 2) {
            int epoch = navigation;
            retryPending = true;
            long delay = 800L * ++homeRetries;
            postFor(v, delay, () -> { if (samePage(v, epoch) && retryPending) loadHome(v); });
        } else {
            homeRetries = 0;
            loadBuiltIn(v, false);
        }
    }

    private static boolean probeReachable(String home) {
        HttpURLConnection c = null;
        try {
            c = (HttpURLConnection) new URL(home + "version.json?t=" + System.currentTimeMillis()).openConnection();
            c.setConnectTimeout(3000); c.setReadTimeout(3000);
            c.setRequestProperty("Cache-Control", "no-store");
            return c.getResponseCode() == 200;
        } catch (Exception e) { return false; }
        finally { if (c != null) c.disconnect(); }
    }

    // Worker holds weak references: even timeouts cannot retain a dead Activity or WebView.
    private void probeEscape(WebView v) {
        if (!current(v) || !resumed || !atBuiltIn(v.getUrl()) || probing || exporting || reading
                || !networkUp()) return;
        probing = true;
        int epoch = navigation;
        String home = homeUrl();
        WeakReference<MainActivity> activity = new WeakReference<>(this);
        WeakReference<WebView> target = new WeakReference<>(v);
        new Thread(() -> {
            boolean reachable = probeReachable(home);
            MainActivity a = activity.get();
            WebView w = target.get();
            if (a != null && w != null) a.postFor(w, 0, () -> a.probeResult(w, epoch, reachable));
        }, "Parkle-home-probe").start();
    }

    private void probeResult(WebView v, int epoch, boolean reachable) {
        if (!samePage(v, epoch)) return;
        if (!reachable || !resumed || !atBuiltIn(v.getUrl()) || exporting || reading) {
            probing = false; return;
        }
        // Never yank a player mid-level. A failure to evaluate is not a safe point.
        v.evaluateJavascript("(function(){try{var s=window.__p2&&window.__p2.state;"
            + "return s==='title'||s==='won'||!document.getElementById('title').hidden}catch(e){return false}})()", result -> {
            if (!samePage(v, epoch)) return;
            probing = false;
            if (resumed && "true".equals(result)) readBuiltInSave(v, true);
        });
    }

    private WebView newWebView() {
        WebView v = new WebView(this);
        synchronized (viewLock) { web = v; }
        WebSettings s = v.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE);
        s.setTextZoom(100);
        // Preserve production Turnstile cookies, including the iframe.
        android.webkit.CookieManager.getInstance().setAcceptCookie(true);
        android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(v, true);
        v.setOverScrollMode(View.OVER_SCROLL_NEVER);
        v.addJavascriptInterface(new Object() {
            @JavascriptInterface public String getSave() { synchronized (viewLock) {
                return current(v) ? prefs.getString("save", "") : "";
            }}
            @JavascriptInterface public boolean putSave(String s) { synchronized (viewLock) {
                return current(v) && s != null && s.length() < 500000 && s.startsWith("{")
                    && prefs.edit().putString("save", s).commit();
            }}
            @JavascriptInterface public String getSb() { synchronized (viewLock) {
                return current(v) ? prefs.getString("sb", "") : "";
            }}
            @JavascriptInterface public boolean putSb(String s) { synchronized (viewLock) {
                return current(v) && s != null && s.length() < 20000 && s.startsWith("{")
                    && prefs.edit().putString("sb", s).commit();
            }}
            @JavascriptInterface public String getDeviceId() { synchronized (viewLock) {
                if (!current(v)) return "";
                try { String id = Settings.Secure.getString(getContentResolver(), Settings.Secure.ANDROID_ID); return id == null ? "" : id; }
                catch (Exception e) { return ""; }
            }}
        }, "ParkleNative");
        v.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView w, String url) {
                if (!current(w)) return;
                if (builtInUrl().equals(destination) && atBuiltIn(url) && (exporting || exportStay)) {
                    boolean goHome = exporting;
                    exporting = exportStay = false;
                    readBuiltInSave(w, goHome);
                    if (!goHome) postFor(w, 1500, () -> probeEscape(w));
                } else if (homeUrl().equals(destination) && atHome(url) && !retryPending) {
                    homeRetries = 0;
                    if (!importing && prefs.getBoolean("exported", false) && !prefs.getBoolean("imported", false)) {
                        String old = prefs.getString("old", "null");
                        if (!validSnapshot(old)) return;
                        int epoch = navigation; importing = true;
                        w.evaluateJavascript(GIVE_OLD.replace("%s", old), r -> {
                            if (!samePage(w, epoch)) return;
                            importing = false;
                            if (!atHome(w.getUrl()) || !("\"reload\"".equals(r) || "\"none\"".equals(r))) return;
                            if (!prefs.edit().putBoolean("imported", true).commit()) return;
                            if ("\"reload\"".equals(r)) w.reload();
                        });
                    }
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView w, WebResourceRequest r) {
                if (!current(w)) return true;
                Uri u = r.getUrl();
                boolean home = atHome(u.toString());
                boolean builtIn = "file".equals(u.getScheme()) && u.getPath() != null && u.getPath().startsWith("/android_asset/");
                if (home || builtIn) return false;
                if (!r.isForMainFrame()) return false; // Turnstile stays inside the app.
                if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                }
                return true;
            }
            @Override public void onReceivedError(WebView w, WebResourceRequest r, WebResourceError e) {
                if (current(w) && r.isForMainFrame() && atHome(r.getUrl().toString())) homeFailed(w);
            }
            @Override public void onReceivedHttpError(WebView w, WebResourceRequest r, WebResourceResponse response) {
                if (current(w) && r.isForMainFrame() && atHome(r.getUrl().toString()) && response.getStatusCode() >= 400) homeFailed(w);
            }
            // API 26+: Android requires discarding this exact failed WebView, not reloading it.
            @Override public boolean onRenderProcessGone(WebView w, RenderProcessGoneDetail detail) {
                if (current(w)) recoverRenderer(w);
                return true; // stale callbacks belong to already retired views
            }
        });
        root.removeAllViews();
        root.addView(v, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
        return v;
    }

    // Called on UI thread. Even ordinary teardown may race a renderer exit:
    // detach and destroy without trying to use the renderer first.
    private void retireWebView(WebView v) {
        if (v == null) return;
        synchronized (viewLock) {
            if (web != v) return;
            web = null;
            handler.removeCallbacksAndMessages(null);
        }
        navigation++; destination = null;
        reading = importing = probing = exporting = exportStay = retryPending = false;
        homeRetries = 0;
        if (v.getParent() instanceof ViewGroup) ((ViewGroup) v.getParent()).removeView(v);
        v.destroy();
    }

    private void showRecovery(boolean blocked) {
        root.removeAllViews();
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        panel.setPadding(32, 32, 32, 32);
        TextView label = new TextView(this);
        label.setText(blocked ? "Parkle needs to restart. Your saved progress has not been cleared."
                              : "Preparing Parkle…");
        label.setGravity(Gravity.CENTER); label.setTextSize(18);
        panel.addView(label);
        if (blocked) {
            Button retry = new Button(this); retry.setText("Return to Home");
            retry.setOnClickListener(view -> {
                if (!recoveryBlocked || destroyed) return;
                rendererPolicy.reset(); recoveryBlocked = false; recoveryPending = true;
                resumeRecovery();
            });
            panel.addView(retry);
        }
        root.addView(panel, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT));
    }

    private void recoverRenderer(WebView failed) {
        retireWebView(failed);
        recoveryBlocked = !rendererPolicy.allowAutomatic(elapsedRealtime());
        recoveryPending = !recoveryBlocked;
        showRecovery(recoveryBlocked);
        // Defer creating the new renderer to the UI queue (and until resumed).
        if (recoveryPending) handler.post(this::resumeRecovery);
    }

    private void freshLoad(WebView v, boolean recovery) {
        if (!prefs.getBoolean("exported", false)) loadBuiltIn(v, !recovery || networkUp());
        else if (recovery && !networkUp()) loadBuiltIn(v, false);
        else loadHome(v);
    }

    private void resumeRecovery() {
        if (destroyed || !resumed || !recoveryPending || recoveryBlocked || web != null) return;
        recoveryPending = false;
        try {
            WebView v = newWebView();
            v.onResume();
            freshLoad(v, true); // never restore a dead renderer's in-game navigation
        } catch (RuntimeException e) {
            retireWebView(web);
            recoveryBlocked = true;
            showRecovery(true);
        }
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        prefs = getSharedPreferences("parkle2", MODE_PRIVATE);
        root = new FrameLayout(this); setContentView(root);
        recoveryBlocked = b != null && b.getBoolean("parkle.rendererBlocked", false);
        recoveryPending = b != null && b.getBoolean("parkle.rendererPending", false);
        if (recoveryBlocked || recoveryPending) showRecovery(recoveryBlocked);
        else {
            WebView v = newWebView();
            WebBackForwardList history = b == null ? null : v.restoreState(b);
            if (history != null) {
                destination = history.getCurrentItem() == null ? v.getUrl() : history.getCurrentItem().getUrl();
                if (atBuiltIn(destination)) {
                    destination = builtInUrl(); exportStay = true;
                    postFor(v, 1000, () -> probeEscape(v));
                } else destination = homeUrl();
            } else freshLoad(v, false);
        }
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            netCallback = new ConnectivityManager.NetworkCallback() {
                @Override public void onAvailable(Network n) {
                    WebView v = web; postFor(v, 1000, () -> probeEscape(v));
                }
            };
            cm.registerNetworkCallback(new NetworkRequest.Builder()
                .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).build(), netCallback);
        } catch (Exception e) { }
    }

    @Override protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        out.putBoolean("parkle.rendererBlocked", recoveryBlocked);
        out.putBoolean("parkle.rendererPending", recoveryPending);
        WebView v = web; if (current(v)) v.saveState(out);
    }
    @Override protected void onPause() {
        resumed = false; WebView v = web; if (current(v)) v.onPause();
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume(); resumed = true;
        WebView v = web;
        if (current(v)) { v.onResume(); probeEscape(v); }
        else resumeRecovery();
    }
    @Override protected void onDestroy() {
        synchronized (viewLock) { destroyed = true; handler.removeCallbacksAndMessages(null); }
        try {
            if (netCallback != null) ((ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE))
                .unregisterNetworkCallback(netCallback);
        } catch (Exception e) { }
        netCallback = null; retireWebView(web); root = null;
        super.onDestroy();
    }
    @Override public void onBackPressed() { moveTaskToBack(true); }
}
