// TEMPORARY — hardcoded fallback while tenant_memberships query is debugged.
// Search for THE_HANDLE_TENANT_ID to remove once multi-tenant auth works.
export const THE_HANDLE_TENANT_ID = 'b2000000-0000-0000-0000-000000000001'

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
