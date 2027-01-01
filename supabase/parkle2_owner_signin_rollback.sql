-- =====================================================================
-- parkle2_owner_signin_rollback.sql -- removes the owner sign-in RPC.
--
-- Only the function is dropped. Rows already enrolled in
-- parkle2_v4_admin_sessions are deliberately left in place: they are
-- indistinguishable from hand-seeded rows, the readers keep honoring
-- them, and deleting them could sign the owner out mid-incident.
-- parkle2_attempts rows under 'owner-signin:%' are rate-limit counters
-- only; parkle2_v4_prune_attempts() ages them out within a day.
-- Idempotent: safe to run when the function is already gone.
-- =====================================================================

drop function if exists public.parkle2_v4_owner_signin(text);
