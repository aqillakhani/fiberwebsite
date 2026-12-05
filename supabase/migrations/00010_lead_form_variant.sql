-- Two lead forms share one backend: the simple homeowner form ('web') and the full sales-rep form
-- ('rep_form'). lead_channel is unchanged (door mode = 'rep', public site = 'web'), so the form used is
-- recorded in its own column. referred_by is the rep's name typed on the full form (free text).
-- Additive only: existing rows keep NULL, which the owner alert reports as "Not recorded" (2026-12-05).
ALTER TABLE public_leads ADD COLUMN IF NOT EXISTS form_variant TEXT;
ALTER TABLE public_leads ADD COLUMN IF NOT EXISTS referred_by TEXT;

ALTER TABLE public_leads DROP CONSTRAINT IF EXISTS public_leads_form_variant_check;
ALTER TABLE public_leads
  ADD CONSTRAINT public_leads_form_variant_check CHECK (form_variant IN ('web', 'rep_form'));
