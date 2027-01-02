package com.jtcoder.parkle2;

public final class RendererRecoveryPolicyTest {
    private static int n;
    private static void check(boolean b, String s) { if (!b) throw new AssertionError(s); n++; }
    public static void main(String[] args) {
        RendererRecoveryPolicy p = new RendererRecoveryPolicy();
        check(p.allowAutomatic(1000), "first restart");
        check(p.allowAutomatic(2000), "second restart");
        check(!p.allowAutomatic(3000), "third blocked");
        check(!p.allowAutomatic(60999), "still blocked just before expiry");
        check(p.allowAutomatic(61000), "exact rolling boundary");
        check(!p.allowAutomatic(61001), "second event still counted");
        check(p.allowAutomatic(62000), "second event expires");
        check(!p.allowAutomatic(62000), "same-tick duplicate blocked");
        p.reset();
        check(p.allowAutomatic(63000), "manual retry resets budget");
        check(p.allowAutomatic(63001), "second attempt after retry");
        check(!p.allowAutomatic(63002), "manual retry does not disable budget");
        check(p.allowAutomatic(1), "monotonic reset clears stale events");
        System.out.println("PASS renderer recovery policy: " + n + " assertions");
    }
}
