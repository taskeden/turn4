import { createAdminClient } from '@/lib/supabase/server'
import { AddDriverForm } from './add-driver-form'

export default async function DriversPage() {
  const supabase = createAdminClient()

  const { data } = await supabase
    .from('drivers')
    .select('*, cars(number)')
    .eq('is_active', true)
    .order('last_name')

  const allDrivers = data ?? []

  return (
    <div className="p-8 max-w-6xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-white">Driver Registry</h1>
          <p className="text-zinc-400 mt-1">All drivers registered at this track</p>
        </div>
        <AddDriverForm />
      </div>

      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        {allDrivers.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm">No drivers registered yet.</p>
            <p className="text-zinc-600 text-xs mt-2">Add drivers manually or they&apos;ll be created automatically from walk-up entries during race night.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest w-16">Car #</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Driver</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Hometown</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">License #</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {allDrivers.map((driver) => {
                // @ts-ignore — joined relation
                const carNumbers = (driver.cars ?? []).map((c: { number: string }) => c.number).join(', ')
                return (
                  <tr key={driver.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-6 py-4 text-zinc-400 font-mono text-sm">{carNumbers || '—'}</td>
                    <td className="px-6 py-4">
                      <a href={`/drivers/${driver.id}`} className="text-white hover:text-[#E03A2F] font-semibold transition-colors">
                        {driver.first_name} {driver.last_name}
                      </a>
                    </td>
                    <td className="px-6 py-4 text-zinc-500">
                      {driver.hometown ?? '—'}{driver.state ? `, ${driver.state}` : ''}
                    </td>
                    <td className="px-6 py-4 text-zinc-500 font-mono text-xs">
                      {driver.license_number ?? '—'}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
