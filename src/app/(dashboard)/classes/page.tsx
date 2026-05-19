import { createClient } from '@/lib/supabase/server'
import type { Class } from '@/types/database'

export default async function ClassesPage() {
  const supabase = await createClient()

  const { data } = await supabase
    .from('classes')
    .select('*')
    .order('sort_order')
    .order('name')

  const allClasses = (data as Class[] | null) ?? []

  return (
    <div className="p-8 max-w-5xl">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Classes</h1>
          <p className="text-zinc-400 mt-1">Rental, arrive-and-drive, junior, senior, and points classes</p>
        </div>
        <button className="rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold px-4 py-2 text-sm transition-colors">
          Add Class
        </button>
      </div>

      <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
        {allClasses.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-zinc-500 text-sm">No classes configured yet.</p>
          </div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-zinc-800">
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Class</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Type</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Age</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Weight</th>
                <th className="text-left px-6 py-3 text-xs font-medium text-zinc-400 uppercase tracking-wider">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {allClasses.map((cls) => (
                <tr key={cls.id} className="hover:bg-zinc-800/50 transition-colors">
                  <td className="px-6 py-4">
                    <p className="text-white font-medium">{cls.name}</p>
                    {cls.description && (
                      <p className="text-xs text-zinc-500 mt-0.5">{cls.description}</p>
                    )}
                  </td>
                  <td className="px-6 py-4 text-zinc-400 capitalize">
                    {cls.kart_type ? cls.kart_type.replace(/_/g, ' ') : '—'}
                  </td>
                  <td className="px-6 py-4 text-zinc-400">
                    {cls.min_age || cls.max_age
                      ? `${cls.min_age ?? ''}${cls.max_age ? `–${cls.max_age}` : '+'}`
                      : '—'}
                  </td>
                  <td className="px-6 py-4 text-zinc-400">
                    {cls.min_weight || cls.max_weight
                      ? `${cls.min_weight ?? ''}${cls.max_weight ? `–${cls.max_weight} lbs` : '+ lbs'}`
                      : '—'}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${
                      cls.status === 'active' ? 'bg-green-900/50 text-green-400' : 'bg-zinc-700 text-zinc-400'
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
