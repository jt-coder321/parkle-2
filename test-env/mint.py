#!/usr/bin/env python3
"""Mint HS256 test JWTs for the local PostgREST (stdlib only).
Usage: mint.py <uuid> [role] [session_id]
Adds the session_id claim that parkle2_v4_session_live() checks.
Secret: $PGRST_JWT_SECRET or the test-env default. exp is far future."""
import sys, os, json, hmac, hashlib, base64, time

def b64u(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()

def main():
    if len(sys.argv) < 2:
        print(__doc__); sys.exit(2)
    sub = sys.argv[1]
    role = sys.argv[2] if len(sys.argv) > 2 else "authenticated"
    sid = sys.argv[3] if len(sys.argv) > 3 else None
    secret = os.environ.get("PGRST_JWT_SECRET", "test-jwt-secret-parkle-owner-at-least-32-chars")
    header = {"alg": "HS256", "typ": "JWT"}
    payload = {"sub": sub, "role": role,
               "aud": "authenticated" if role == "authenticated" else "anon",
               "iat": int(time.time()), "exp": 2051222400}
    if sid:
        payload["session_id"] = sid
    signing = b64u(json.dumps(header, separators=(",", ":")).encode()) + "." + \
              b64u(json.dumps(payload, separators=(",", ":")).encode())
    sig = hmac.new(secret.encode(), signing.encode(), hashlib.sha256).digest()
    print(signing + "." + b64u(sig))

if __name__ == "__main__":
    main()
