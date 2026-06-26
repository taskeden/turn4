// TEMPORARY — hardcoded fallback while tenant_memberships query is debugged.
// Search for THE_HANDLE_TENANT_ID to remove once multi-tenant auth works.
export const THE_HANDLE_TENANT_ID = '9dbd2f7d-98ae-4d3c-8cc5-0668816a9363'

export const THE_HANDLE_TENANT = {
  id: THE_HANDLE_TENANT_ID,
  name: 'YardKartz — The Handle',
  slug: 'the-handle',
  primary_color: '#F26419',
} as const

// Alias used by TrackSelector
export const FALLBACK_TENANT = {
  id: THE_HANDLE_TENANT_ID,
  name: 'YardKartz — The Handle',
  track_type: 'dirt_oval',
  primary_color: '#F26419',
} as const
