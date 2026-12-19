-- A brand type for companies that sell a product or service (studios, agencies, shops, cafes, clinics).
-- Saydly, a dev studio, had to pick "Startup" during the end-to-end run.
alter type public.project_type add value if not exists 'business' after 'startup';
