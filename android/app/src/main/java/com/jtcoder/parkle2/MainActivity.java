package com.jtcoder.parkle2;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

// Parkle 2 opens the game from GitHub Pages, so every new version published there reaches the app
// by itself, and the site keeps an offline copy after the first visit. If the phone is offline and
// has no copy yet, it plays the copy of the game built into this app.
public class MainActivity extends Activity {
    static final String HOME = "https://jt-coder321.github.io/parkle-2/";
    static final String BUILT_IN = "file:///android_asset/game/index.html";
    WebView web;
    SharedPreferences prefs;
    boolean exporting = false;
    // Android keeps a separate save for the built-in copy and for the web copy. The first time this version
    // opens, it reads the built-in copy's save and hands it to the web copy, which keeps whichever has more progress.
    static final String READ_OLD = "JSON.stringify({s:localStorage.getItem('parkle2'),sb:localStorage.getItem('parkle2.sb')})";
    static final String GIVE_OLD = "(function(o){if(document.title!=='Parkle 2')return 'wait';o=JSON.parse(o);if(!o)return 'none';"
        + "if(o.sb&&!localStorage.getItem('parkle2.sb'))localStorage.setItem('parkle2.sb',o.sb);"
        + "if(!o.s)return 'none';localStorage.setItem('parkle2.import',o.s);return 'reload'})(%s)";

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
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        prefs = getSharedPreferences("parkle2", MODE_PRIVATE);
        // a second copy of the save kept by the app itself, shared by the web copy and the built-in copy,
        // so switching between them, or a browser-data clear, never loses progress (the game merges, never replaces)
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public String getSave() { return prefs.getString("save", ""); }
            @JavascriptInterface public void putSave(String s) { if (s != null && s.length() < 500000 && s.startsWith("{")) prefs.edit().putString("save", s).apply(); }
            @JavascriptInterface public String getSb() { return prefs.getString("sb", ""); }
            @JavascriptInterface public void putSb(String s) { if (s != null && s.length() < 20000) prefs.edit().putString("sb", s).apply(); }
            // this phone's id for this app (no permission needed; it survives reinstalling the app). The game only ever
            // sends a one-way hash of it, to find this phone's own progress again after a reinstall or a data clear.
            @JavascriptInterface public String getDeviceId() { try { String id = Settings.Secure.getString(getContentResolver(), Settings.Secure.ANDROID_ID); return id == null ? "" : id; } catch (Exception e) { return ""; } }
        }, "ParkleNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public void onPageFinished(WebView v, String url) {
                if (exporting && url.startsWith(BUILT_IN)) {
                    exporting = false;
                    v.evaluateJavascript(READ_OLD, val -> {
                        prefs.edit().putString("old", val == null ? "null" : val).putBoolean("exported", true).apply();
                        v.loadUrl(HOME);
                    });
                } else if (url.startsWith(HOME) && prefs.getBoolean("exported", false) && !prefs.getBoolean("imported", false)) {
                    String old = prefs.getString("old", "null");
                    v.evaluateJavascript(GIVE_OLD.replace("%s", old), r -> {
                        if ("\"wait\"".equals(r) || r == null) return;
                        prefs.edit().putBoolean("imported", true).apply();
                        if ("\"reload\"".equals(r)) v.reload();
                    });
                }
            }
            @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                boolean home = "https".equals(u.getScheme()) && "jt-coder321.github.io".equals(u.getHost())
                    && u.getPath() != null && u.getPath().startsWith("/parkle-2/");
                boolean builtIn = "file".equals(u.getScheme()) && u.getPath() != null
                    && u.getPath().startsWith("/android_asset/");
                if (home || builtIn) return false;
                if ("https".equals(u.getScheme()) || "http".equals(u.getScheme())) {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                }
                return true;
            }
            @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
                if (r.isForMainFrame() && r.getUrl().toString().startsWith(HOME)) v.loadUrl(BUILT_IN);
            }
            // the web copy isn't there (for example before GitHub Pages is turned on): play the built-in copy
            @Override public void onReceivedHttpError(WebView v, WebResourceRequest r, WebResourceResponse resp) {
                if (r.isForMainFrame() && r.getUrl().toString().startsWith(HOME) && resp.getStatusCode() >= 400) v.loadUrl(BUILT_IN);
            }
        });
        setContentView(web);
        if (b != null) web.restoreState(b);
        else if (!prefs.getBoolean("exported", false)) { exporting = true; web.loadUrl(BUILT_IN); }
        else web.loadUrl(HOME);
    }

    @Override protected void onSaveInstanceState(Bundle out) { super.onSaveInstanceState(out); web.saveState(out); }
    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }
    @Override public void onBackPressed() { moveTaskToBack(true); }
}
