import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'
import type { Class } from '@/types/database'

export default async function ClassesPage() {
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()

  const { data } = await supabase
    .from('classes')
    .select('*')
    .eq('tenant_id', activeTenantId)
    .order('sort_order')
    .order('name')

  const allClasses = (data as Class[] | null) ?? []

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-black text-white">Classes</h1>
          <p className="text-zinc-500 mt-1">
            Kid Kart, Clone/LO206, Sportsman, Junior, Senior, Open — your classes, your rules
          </p>
        </div>
        <button
          className="rounded-xl text-white font-bold px-4 py-2 text-sm transition-colors"
          style={{ background: '#22C55E' }}
        >
          Add Class
        </button>
      </div>

      <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl overflow-hidden">
        {allClasses.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-zinc-600 text-sm">No classes configured yet.</p>
            <p className="text-zinc-700 text-xs mt-2">
              Typical classes: Kid Kart · Clone/LO206 · Sportsman · Junior · Senior · Open
            </p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/[0.06]">
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Class</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Age</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Min Weight</th>
                <th className="text-left px-6 py-3 text-xs font-bold text-zinc-600 uppercase tracking-widest">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.04]">
              {allClasses.map((cls) => (
                <tr key={cls.id} className="hover:bg-white/[0.02] transition-colors">
                  <td className="px-6 py-4">
                    <p className="text-white font-semibold">{cls.name}</p>
                    {cls.description && (
                      <p className="text-xs text-zinc-600 mt-0.5">{cls.description}</p>
                    )}
                  </td>
                  <td className="px-6 py-4 text-zinc-500">
                    {cls.min_age || cls.max_age
                      ? `${cls.min_age ?? ''}${cls.max_age ? `–${cls.max_age}` : '+'}`
                      : '—'}
                  </td>
                  <td className="px-6 py-4 text-zinc-500">
                    {cls.min_weight
                      ? `${cls.min_weight} lbs`
                      : '—'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded ${
                      cls.status === 'active'
                        ? 'bg-green-950/60 text-green-400 border border-green-900/40'
                        : 'bg-zinc-800 text-zinc-500'
                    }`}>
                      {cls.status}
                    </span>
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
