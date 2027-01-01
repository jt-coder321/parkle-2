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
import android.provider.Settings;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.net.HttpURLConnection;
import java.net.URL;

// Parkle 2 opens the game from GitHub Pages, so every new version published there reaches the app
// by itself, and the site keeps an offline copy after the first visit. If the phone is offline and
// has no copy yet, it plays the copy of the game built into this app.
//
// The built-in copy is a fallback only, never a home: it is frozen at APK build time, so staying
// on it shows an old home screen forever. Whenever the app finds itself on the built-in copy and
// the web copy answers, it hands the built-in save over (merged, never replaced) and escapes to
// the web copy. That check runs on arrival, on resume, and when connectivity returns, and does
// not depend on the (possibly very old) game code inside the built-in copy.
public class MainActivity extends Activity {
    static final String HOME = "https://jt-coder321.github.io/parkle-2/";
    static final String BUILT_IN = "file:///android_asset/game/index.html";
    WebView web;
    SharedPreferences prefs;
    final Handler handler = new Handler(Looper.getMainLooper());
    boolean exporting = false;   // reading the built-in save, then going to the web copy
    boolean exportStay = false;  // reading the built-in save, staying (offline fallback)
    boolean probing = false;
    int homeRetries = 0;
    ConnectivityManager.NetworkCallback netCallback;
    // Android keeps a separate save for the built-in copy and for the web copy. The built-in copy's
    // save is read and handed to the web copy on every built-in -> web transition, which keeps
    // whichever has more progress (merge, never replace).
    static final String READ_OLD = "JSON.stringify({s:localStorage.getItem('parkle2'),sb:localStorage.getItem('parkle2.sb')})";
    static final String GIVE_OLD = "(function(o){if(document.title!=='Parkle 2')return 'wait';o=JSON.parse(o);if(!o)return 'none';"
        + "if(o.sb&&!localStorage.getItem('parkle2.sb'))localStorage.setItem('parkle2.sb',o.sb);"
        + "if(!o.s)return 'none';localStorage.setItem('parkle2.import',o.s);return 'reload'})(%s)";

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

    // Read the built-in copy's save into prefs and mark it for re-import on the web side.
    // goHome=true escapes to the web copy afterwards; false stays on the offline fallback.
    void readBuiltInSave(boolean goHome) {
        web.evaluateJavascript(READ_OLD, val -> {
            prefs.edit().putString("old", val == null ? "null" : val)
                .putBoolean("exported", true).putBoolean("imported", false).commit();
            if (goHome) { homeRetries = 0; web.loadUrl(HOME); }
        });
    }

    void loadBuiltInFallback() {
        exportStay = true;
        web.loadUrl(BUILT_IN);
    }

    // A HOME load failed: retry with backoff while the network is up (a transient failure must
    // not strand the player on the frozen built-in copy), then fall back for offline play.
    void homeFailed() {
        if (networkUp() && homeRetries < 2) {
            homeRetries++;
            handler.postDelayed(() -> web.loadUrl(HOME), 800L * homeRetries);
        } else {
            homeRetries = 0;
            loadBuiltInFallback();
        }
    }

    // On the built-in copy: if the web copy answers, escape to it. Native probe, so even a
    // built-in build too old to know about updates cannot keep the player on the old home.
    void probeEscape() {
        String url = web == null ? null : web.getUrl();
        if (url == null || !url.startsWith(BUILT_IN) || probing || exporting) return;
        if (!networkUp()) return;
        probing = true;
        new Thread(() -> {
            boolean ok = false;
            try {
                HttpURLConnection c = (HttpURLConnection) new URL(HOME + "version.json?t=" + System.currentTimeMillis()).openConnection();
                c.setConnectTimeout(3000); c.setReadTimeout(3000);
                c.setRequestProperty("Cache-Control", "no-store");
                ok = c.getResponseCode() == 200;
                c.disconnect();
            } catch (Exception e) { ok = false; }
            final boolean reachable = ok;
            handler.post(() -> {
                probing = false;
                String u = web.getUrl();
                if (reachable && u != null && u.startsWith(BUILT_IN) && !exporting) {
                    // never yank a player mid-level: escape only at title/win safe points
                    web.evaluateJavascript("(function(){try{var s=window.__p2&&window.__p2.state;return s==='title'||s==='won'||!document.getElementById('title').hidden}catch(e){return true}})()",
                        r -> { if ("true".equals(r)) readBuiltInSave(true); });
                }
            });
        }).start();
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setCacheMode(WebSettings.LOAD_NO_CACHE); // always fetch the newest game when online; offline play comes from the site's own offline copy or the built-in one
        s.setTextZoom(100);
        // Cloudflare Turnstile in WebView needs cookies, including third-party cookies for its iframe.
        android.webkit.CookieManager.getInstance().setAcceptCookie(true);
        android.webkit.CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        prefs = getSharedPreferences("parkle2", MODE_PRIVATE);
        // a second copy of the save kept by the app itself, shared by the web copy and the built-in copy,
        // so switching between them, or a browser-data clear, never loses progress (the game merges, never replaces)
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public String getSave() { return prefs.getString("save", ""); }
            @JavascriptInterface public boolean putSave(String s) { return s != null && s.length() < 500000 && s.startsWith("{") && prefs.edit().putString("save", s).commit(); }
            @JavascriptInterface public String getSb() { return prefs.getString("sb", ""); }
            @JavascriptInterface public boolean putSb(String s) { return s != null && s.length() < 20000 && prefs.edit().putString("sb", s).commit(); }
            // this phone's id for this app (no permission needed; it survives reinstalling the app). The game only ever
            // sends a one-way hash of it, to find this phone's own progress again after a reinstall or a data clear.
            @JavascriptInterface public String getDeviceId() { try { String id = Settings.Secure.getString(getContentResolver(), Settings.Secure.ANDROID_ID); return id == null ? "" : id; } catch (Exception e) { return ""; } }
        }, "ParkleNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) {
                if (url.startsWith(BUILT_IN) && (exporting || exportStay)) {
                    boolean goHome = exporting;
                    exporting = false; exportStay = false;
                    readBuiltInSave(goHome);
                    if (!goHome) handler.postDelayed(() -> probeEscape(), 1500);
                } else if (url.startsWith(HOME)) {
                    homeRetries = 0;
                    if (prefs.getBoolean("exported", false) && !prefs.getBoolean("imported", false)) {
                        String old = prefs.getString("old", "null");
                        v.evaluateJavascript(GIVE_OLD.replace("%s", old), r -> {
                            if ("\"wait\"".equals(r) || r == null) return;
                            prefs.edit().putBoolean("imported", true).commit();
                            if ("\"reload\"".equals(r)) v.reload();
                        });
                    }
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                boolean home = "https".equals(u.getScheme()) && "jt-coder321.github.io".equals(u.getHost())
                    && u.getPath() != null && u.getPath().startsWith("/parkle-2/");
                boolean builtIn = "file".equals(u.getScheme()) && u.getPath() != null
                    && u.getPath().startsWith("/android_asset/");
                if (home || builtIn) return false;
                // Frames inside the game (the Cloudflare cloud check) stay in the app; only full-page links open the browser.
                if (!r.isForMainFrame()) return false;
                if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                }
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame() && r.getUrl().toString().startsWith(HOME)) homeFailed();
            }
            // the web copy isn't there (for example before GitHub Pages is turned on): play the built-in copy
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse resp) {
                if (r.isForMainFrame() && r.getUrl().toString().startsWith(HOME) && resp.getStatusCode() >= 400) homeFailed();
            }
        });
        setContentView(web);
        // connectivity returning while on the built-in copy is an escape trigger
        try {
            ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
            netCallback = new ConnectivityManager.NetworkCallback() {
                @Override public void onAvailable(Network n) { handler.postDelayed(() -> probeEscape(), 1000); }
            };
            cm.registerNetworkCallback(new NetworkRequest.Builder()
                .addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).build(), netCallback);
        } catch (Exception e) { }
        if (b != null && web.restoreState(b) != null) {
            // a restored built-in page must not resurrect the old home: probe and escape
            handler.postDelayed(() -> probeEscape(), 1000);
        }
        else if (!prefs.getBoolean("exported", false)) { exporting = true; web.loadUrl(BUILT_IN); }
        else web.loadUrl(HOME);
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); probeEscape(); }
    @Override protected void onDestroy() {
        try {
            if (netCallback != null) ((ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE))
                .unregisterNetworkCallback(netCallback);
        } catch (Exception e) { }
        super.onDestroy();
    }
    @Override public void onBackPressed() { moveTaskToBack(true); }
}
