import 'server-only';

const legacy = process.env.SUPABASE_PROFILE_SCHEMA === 'legacy';

export const profileColumns = {
  termsVersion: legacy ? 'terms_version' : 'accepted_terms_version',
  openingAmount: legacy ? 'opening_cents' : 'opening_amount_cents',
  openingDate: legacy ? 'opening_date' : 'opening_as_of_date',
  select: legacy
    ? 'display_name,timezone,currency,accepted_terms_version:terms_version,opening_amount_cents:opening_cents,opening_as_of_date:opening_date'
    : 'display_name,timezone,currency,accepted_terms_version,opening_amount_cents,opening_as_of_date',
} as const;
