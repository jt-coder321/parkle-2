package com.jtcoder.parkle2;

import android.app.Activity;
import android.app.Instrumentation;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.view.ViewGroup;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Button;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.json.JSONObject;

// A platform-only instrumentation runner; no release secrets/test dependency.
// All loads are local fixtures in a uniquely signed application ID.
public final class NativeLifecycleInstrumentation extends Instrumentation {
    private static final String SAVE = "{\"level\":307,\"coins\":1200,\"hat\":\"cap\"}";
    private static final String SESSION = "{\"synthetic\":true}";
    private int assertions;
    @Override public void onCreate(Bundle b) { super.onCreate(b); start(); }
    private void check(boolean value, String label) {
        if (!value) throw new AssertionError(label);
        assertions++;
    }
    private <T> T ui(Callable<T> f) {
        AtomicReference<T> value = new AtomicReference<>();
        AtomicReference<Throwable> error = new AtomicReference<>();
        runOnMainSync(() -> { try { value.set(f.call()); } catch (Throwable t) { error.set(t); } });
        if (error.get() != null) throw new AssertionError(error.get());
        return value.get();
    }
    private void waitFor(Callable<Boolean> f, String label) throws Exception {
        long deadline = SystemClock.elapsedRealtime() + 35_000L;
        while (SystemClock.elapsedRealtime() < deadline) {
            if (f.call()) { assertions++; return; }
            SystemClock.sleep(100);
        }
        throw new AssertionError("Timed out: " + label);
    }
    private String eval(WebView w, String js) throws Exception {
        CountDownLatch done = new CountDownLatch(1);
        AtomicReference<String> result = new AtomicReference<>();
        ui(() -> { w.evaluateJavascript(js, r -> { result.set(r); done.countDown(); }); return null; });
        if (!done.await(5, TimeUnit.SECONDS)) return null;
        return result.get();
    }
    private NativeQaActivity launch(Context ctx) {
        Intent i = new Intent().setClassName(ctx.getPackageName(), NativeQaActivity.class.getName());
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        return (NativeQaActivity) startActivitySync(i);
    }
    private WebView ready(NativeQaActivity a, WebView previous, String url) throws Exception {
        waitFor(() -> {
            WebView w = ui(() -> a.web);
            if (w == null || w == previous || !url.equals(ui(w::getUrl))) return false;
            return "true".equals(eval(w, "window.qaReady===true"));
        }, "fresh fixture home " + url);
        return ui(() -> a.web);
    }
    private void crash(WebView w) {
        // Intentionally terminate only the isolated QA WebView renderer using
        // Android's documented test method. Never reachable from production UI.
        ui(() -> { w.loadUrl("chrome://crash"); return null; });
    }
    private Button findButton(View v) {
        if (v instanceof Button) return (Button)v;
        if (v instanceof ViewGroup) {
            ViewGroup g = (ViewGroup)v;
            for (int i = 0; i < g.getChildCount(); i++) {
                Button b = findButton(g.getChildAt(i));
                if (b != null) return b;
            }
        }
        return null;
    }

    @Override public void onStart() {
        Bundle result = new Bundle();
        NativeQaActivity a = null;
        int status = Activity.RESULT_CANCELED;
        try {
            Context ctx = getTargetContext();
            check(ctx.getPackageName().equals("com.jtcoder.parkle2.nativeqa"), "isolated QA package only");
            SharedPreferences prefs = ctx.getSharedPreferences("parkle2", Context.MODE_PRIVATE);
            check(prefs.edit().clear().commit(), "reset isolated synthetic preferences");
            check(!MainActivity.validSnapshot(null), "null export rejected");
            check(!MainActivity.validSnapshot("null"), "failed JS export rejected");
            check(!MainActivity.validSnapshot(JSONObject.quote("{}")), "incomplete export rejected");
            check(MainActivity.validSnapshot(JSONObject.quote("{\"s\":null,\"sb\":null}")), "valid empty snapshot");

            a = launch(ctx);
            final NativeQaActivity screen = a;
            final String home = a.homeUrl(), offline = a.builtInUrl();
            WebView first = ready(a, null, home);
            waitFor(() -> prefs.getBoolean("exported", false) && prefs.getBoolean("imported", false), "first-install legacy export/import");
            check(MainActivity.validSnapshot(prefs.getString("old", null)), "legacy snapshot preserved");
            check("true".equals(eval(first, "ParkleNative.putSave(" + JSONObject.quote(SAVE)
                + ")&&ParkleNative.putSb(" + JSONObject.quote(SESSION)
                + ")&&(localStorage.setItem('parkle.qa','kept'),true)")), "seed synthetic native and origin stores");
            check(SAVE.equals(prefs.getString("save", "")), "native saved");
            check(SESSION.equals(prefs.getString("sb", "")), "session saved");
            String device = eval(first, "ParkleNative.getDeviceId()");
            WebViewClient stale = ui(first::getWebViewClient);

            crash(first);
            WebView second = ready(a, first, home);
            check(!ui(screen::recoveryBlocked), "first renderer exit automatically recovers Home");
            check(JSONObject.quote(SAVE).equals(eval(second, "ParkleNative.getSave()")), "native save survives real crash");
            check(JSONObject.quote(SESSION).equals(eval(second, "ParkleNative.getSb()")), "session survives real crash");
            check("\"kept\"".equals(eval(second, "localStorage.getItem('parkle.qa')")), "origin storage survives");
            check(device.equals(eval(second, "ParkleNative.getDeviceId()")), "stable device identity");
            check(ui(() -> android.webkit.CookieManager.getInstance().acceptThirdPartyCookies(second)), "third party cookie policy retained");
            ui(() -> { stale.onPageFinished(first, home); return null; });
            check(ui(() -> screen.web == second), "stale callback ignored");

            // Offline crash recovery uses bundled content, not a network page.
            ui(() -> { screen.online = false; return null; });
            crash(second);
            WebView third = ready(a, second, offline);
            check(JSONObject.quote(SAVE).equals(eval(third, "ParkleNative.getSave()")), "offline replacement sees same backup");
            crash(third);
            waitFor(() -> ui(() -> screen.recoveryBlocked() && screen.web == null), "third crash blocked without a WebView");
            check(SAVE.equals(prefs.getString("save", "")), "repeated crash does not clear save");
            check(SESSION.equals(prefs.getString("sb", "")), "repeated crash does not clear session");

            ui(() -> {
                screen.online = true;
                Button b = findButton(screen.getWindow().getDecorView());
                if (b == null || !b.performClick()) throw new AssertionError("retry button unavailable");
                return null;
            });
            WebView fourth = ready(a, third, home);
            check(JSONObject.quote(SAVE).equals(eval(fourth, "ParkleNative.getSave()")), "manual retry keeps progress");
            // Real lifecycle pause/resume and activity destruction: no recreation of a live renderer.
            ui(() -> { screen.onPause(); screen.onResume(); return null; });
            check(ui(() -> screen.web == fourth), "pause/resume retains healthy WebView");
            ui(() -> { screen.finish(); return null; });
            waitFor(() -> ui(() -> screen.isDestroyed() && screen.web == null), "destroyed Activity drops WebView");
            check(SAVE.equals(prefs.getString("save", "")), "destroy leaves backup intact");

            a = launch(ctx);
            WebView reopened = ready(a, null, home);
            check(JSONObject.quote(SAVE).equals(eval(reopened, "ParkleNative.getSave()")), "reopened Activity retains backup");
            result.putString("stream", "\nPARKLE_QA_PASS " + assertions + " assertions\n");
            status = Activity.RESULT_OK;
        } catch (Throwable t) {
            result.putString("stream", "\nPARKLE_QA_FAIL " + android.util.Log.getStackTraceString(t) + "\n");
            
        } finally {
            if (a != null) {
                NativeQaActivity last = a;
                runOnMainSync(() -> { if (!last.isFinishing()) last.finish(); });
            }
        }
        finish(status, result);
    }
}
