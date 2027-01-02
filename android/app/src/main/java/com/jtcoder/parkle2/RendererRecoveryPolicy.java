package com.jtcoder.parkle2;

import java.util.ArrayDeque;

// Monotonic time supplied by caller; no connection to player storage.
final class RendererRecoveryPolicy {
    static final long WINDOW_MS = 60_000L;
    static final int MAX_AUTOMATIC = 2;
    private final ArrayDeque<Long> restarts = new ArrayDeque<>();

    boolean allowAutomatic(long now) {
        while (!restarts.isEmpty() && (now < restarts.peekFirst()
                || now - restarts.peekFirst() >= WINDOW_MS)) restarts.removeFirst();
        if (restarts.size() >= MAX_AUTOMATIC) return false;
        restarts.addLast(now);
        return true;
    }

    void reset() { restarts.clear(); }
}
