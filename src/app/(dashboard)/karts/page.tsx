import { createClient } from '@/lib/supabase/server'
import { formatDateShort } from '@/lib/utils'

export default async function KartsPage() {
  const supabase = await createClient()

  const { data: karts } = await supabase
    .from('rental_karts')
    .select('*')
    .order('kart_number')

  const allKarts = karts ?? []
  const available = allKarts.filter(k => k.status === 'available')
  const inUse = allKarts.filter(k => k.status === 'in_use')
  const maintenance = allKarts.filter(k => k.status === 'maintenance')

  return (
    <div className="p-8 max-w-6xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Kart Fleet</h1>
          <p className="text-zinc-400 mt-1">Manage your rental karts — status, maintenance, assignment</p>
        </div>
        <button className="rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold px-4 py-2 text-sm transition-colors">
          Add Kart
        </button>
      </div>

      {/* Status summary */}
      <div className="grid grid-cols-3 gap-4 mb-8">
        <div className="bg-zinc-900 border border-green-900/50 rounded-xl p-5">
          <p className="text-sm text-zinc-400">Available</p>
          <p className="text-3xl font-bold text-green-400 mt-1">{available.length}</p>
        </div>
        <div className="bg-zinc-900 border border-yellow-900/50 rounded-xl p-5">
          <p className="text-sm text-zinc-400">In Use</p>
          <p className="text-3xl font-bold text-yellow-400 mt-1">{inUse.length}</p>
        </div>
        <div className="bg-zinc-900 border border-red-900/50 rounded-xl p-5">
          <p className="text-sm text-zinc-400">Maintenance</p>
          <p className="text-3xl font-bold text-red-400 mt-1">{maintenance.length}</p>
        </div>
      </div>

      {/* Kart grid */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-zinc-800">
          <h2 className="text-base font-semibold text-white">All Karts</h2>
        </div>

        {allKarts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm">No karts in fleet yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-4 gap-3 p-6">
            {allKarts.map((kart) => (
              <div
                key={kart.id}
                className={`rounded-lg border p-4 ${
                  kart.status === 'available' ? 'border-green-800 bg-green-950/20' :
                  kart.status === 'in_use' ? 'border-yellow-800 bg-yellow-950/20' :
                  kart.status === 'maintenance' ? 'border-red-800 bg-red-950/20' :
                  'border-zinc-700 bg-zinc-800/50'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xl font-bold text-white">#{kart.kart_number}</span>
                  <span className={`w-2 h-2 rounded-full ${
                    kart.status === 'available' ? 'bg-green-400' :
                    kart.status === 'in_use' ? 'bg-yellow-400' :
                    kart.status === 'maintenance' ? 'bg-red-400' :
                    'bg-zinc-500'
                  }`} />
                </div>
                <p className="text-xs text-zinc-400">{kart.make ?? 'Unknown'} {kart.model ?? ''}</p>
                <p className="text-xs text-zinc-500 capitalize mt-1">{kart.class_type.replace(/_/g, ' ')}</p>
                {kart.last_maintained && (
                  <p className="text-xs text-zinc-600 mt-2">
                    Maint: {formatDateShort(kart.last_maintained)}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
