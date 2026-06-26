// Ensures a driver_track_history row links a driver to a track. The dashboard
// Drivers tab + driver counts read this table, so every path that brings a driver
// into a track (manual add, public registration, race-night walk-up) must create
// the link or the driver won't appear.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export async function ensureTrackHistory(supabase: any, driverId: string, tenantId: string): Promise<void> {
  if (!driverId || !tenantId) return
  try {
    const { data } = await supabase
      .from('driver_track_history')
      .select('id')
      .eq('driver_id', driverId)
      .eq('tenant_id', tenantId)
      .maybeSingle()
    if (!data) {
      await supabase.from('driver_track_history').insert({
        driver_id: driverId,
        tenant_id: tenantId,
        starts: 0,
        wins: 0,
        top5s: 0,
        top10s: 0,
        poles: 0,
        laps_led: 0,
      } as object)
    }
  } catch {
    // never let track-history linking break the primary action
  }
}
