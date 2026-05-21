// TEMPORARY — hardcoded fallback while membership query debugging continues.
// Search for THE_HANDLE_TENANT_ID to find everywhere this is used and remove
// once the tenant_memberships query is fixed end-to-end.
export const THE_HANDLE_TENANT_ID = 'b2000000-0000-0000-0000-000000000001'

export const FALLBACK_TENANT = {
  id: THE_HANDLE_TENANT_ID,
  name: 'YardKartz — The Handle',
  track_type: 'dirt_oval',
  primary_color: '#F26419',
} as const
