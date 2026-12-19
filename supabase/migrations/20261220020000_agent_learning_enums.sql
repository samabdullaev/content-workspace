-- Learning from the user's own AI assistant (MCP propose_rule / submit_draft, docs/api.md). Additive only.
-- Enum values live in their own migration: a new value can't be used in the transaction that adds it.

-- A rule the user's assistant proposed after the user corrected it in chat ("From your AI assistant").
alter type public.rule_source add value if not exists 'agent';
-- A draft the user's assistant wrote itself (with the user's own tokens) and submitted through submit_draft.
alter type public.option_label add value if not exists 'agent';
