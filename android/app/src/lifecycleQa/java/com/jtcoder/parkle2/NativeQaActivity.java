package com.jtcoder.parkle2;

// Exists only in the debug-signed, separately installed .nativeqa variant.
// No real game URL or remote requests, even during native probes.
public final class NativeQaActivity extends MainActivity {
    boolean online = true;
    long now = 1000L;
    @Override String homeUrl() { return "file:///android_asset/game/qa-home.html"; }
    @Override String builtInUrl() { return "file:///android_asset/game/qa-offline.html"; }
    @Override boolean networkUp() { return online; }
    @Override long elapsedRealtime() { return now; }
}
