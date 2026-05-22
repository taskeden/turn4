'use client'

import { RaceNightShell } from '@/components/race-night/shell'
import { Stage1Checkin } from '@/components/race-night/s1-checkin'
import { Stage2HotLaps } from '@/components/race-night/s2-hotlaps'
import { Stage3HeatLineups } from '@/components/race-night/s3-heat-lineups'
import { Stage4HeatResults } from '@/components/race-night/s4-heat-results'
import { Stage5BMain } from '@/components/race-night/s5-bmain'
import { Stage6Feature } from '@/components/race-night/s6-feature'
import { Stage7Payouts } from '@/components/race-night/s7-payouts'
import type { RaceNightData } from '@/components/race-night/types'

interface Props {
  data: RaceNightData
}

const CHECKED_IN_STATUSES = new Set(['checked_in', 'confirmed'])

export function RaceNightClient({ data }: Props) {
  const { meta, entries } = data
  const checkedInCount = entries.filter(e => CHECKED_IN_STATUSES.has(e.status as string)).length

  function renderStage() {
    switch (meta.stage) {
      case 'checkin':      return <Stage1Checkin data={data} />
      case 'hotlaps':      return <Stage2HotLaps data={data} />
      case 'heat_lineups': return <Stage3HeatLineups data={data} />
      case 'heat_results': return <Stage4HeatResults data={data} />
      case 'bmain':        return <Stage5BMain data={data} />
      case 'feature':      return <Stage6Feature data={data} />
      case 'payouts':      return <Stage7Payouts data={data} />
      default:             return <Stage1Checkin data={data} />
    }
  }

  return (
    <RaceNightShell event={data.event} currentStage={meta.stage} checkedInCount={checkedInCount}>
      {renderStage()}
    </RaceNightShell>
  )
}
