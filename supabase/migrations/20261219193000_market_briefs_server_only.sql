-- Market briefs are written only by server code (after its own owner/editor check),
-- so a client can't store a malformed brief that would break the brand's pages and AI context.
drop policy if exists market_briefs_insert on public.market_briefs;
