import { createClient } from '@/lib/supabase/server'
import type { Driver } from '@/types/database'

export default async function DriversPage() {
  const supabase = await createClient()

  const { data } = await supabase
    .from('drivers')
    .select('*')
    .eq('is_active', true)
    .order('last_name')

  const allDrivers = (data as Driver[] | null) ?? []

  return (
    <div className="p-8 max-w-6xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Driver Registry</h1>
          <p className="text-zinc-400 mt-1">All drivers who have raced or registered at this track</p>
        </div>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {allDrivers.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm">No drivers registered yet.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Driver</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Hometown</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">License #</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {allDrivers.map((driver) => (
                <tr key={driver.id} className="hover:bg-zinc-800/50 transition-colors">
                  <td className="px-6 py-4">
                    <a href={`/dashboard/drivers/${driver.id}`} className="text-white hover:text-red-400 font-medium">
                      {driver.first_name} {driver.last_name}
                    </a>
                  </td>
                  <td className="px-6 py-4 text-zinc-400">
                    {driver.hometown ?? '—'}{driver.state ? `, ${driver.state}` : ''}
                  </td>
                  <td className="px-6 py-4 text-zinc-400 font-mono text-xs">
                    {driver.license_number ?? '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
