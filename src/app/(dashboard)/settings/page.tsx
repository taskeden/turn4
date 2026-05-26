import { createAdminClient } from '@/lib/supabase/server'
import { getActiveTenantId } from '@/lib/get-tenant-id'

export default async function SettingsPage() {
  const supabase = createAdminClient()
  const activeTenantId = await getActiveTenantId()
  const { data: tenant } = await supabase.from('tenants').select('*').eq('id', activeTenantId).single()

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-black text-white">Track Settings</h1>
        <p className="text-zinc-500 mt-1">Your dirt oval kart track profile and public page configuration.</p>
      </div>

      <form className="space-y-6">
        {/* Track Profile */}
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-5">
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Track Profile</h2>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Track Name</label>
            <input
              name="name"
              type="text"
              defaultValue={tenant?.name ?? ''}
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E] focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Track Nickname</label>
              <input
                name="nickname"
                type="text"
                placeholder="e.g. The Handle"
                defaultValue=""
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Public URL</label>
              <div className="flex items-center rounded-xl bg-zinc-800 border border-zinc-700 overflow-hidden focus-within:ring-2 focus-within:ring-[#22C55E]">
                <span className="pl-4 text-xs text-zinc-500 whitespace-nowrap">turn4.live/</span>
                <input
                  name="slug"
                  type="text"
                  defaultValue={tenant?.slug ?? ''}
                  className="flex-1 bg-transparent px-1 py-3 text-sm text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">City</label>
              <input name="city" type="text" defaultValue={tenant?.city ?? ''}
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">State</label>
              <input name="state" type="text" defaultValue={tenant?.state ?? ''}
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]" />
            </div>
          </div>

          {/* Track type — dirt oval only */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Track Type</label>
              <div className="w-full rounded-xl bg-zinc-800/50 border border-zinc-700 px-4 py-3 text-sm text-zinc-400 cursor-default">
                Dirt Oval Go-Kart Track
              </div>
              <p className="text-[10px] text-zinc-700 mt-1">Turn4 is built for dirt oval kart racing.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Track Length</label>
              <input
                name="track_length"
                type="text"
                placeholder="e.g. 1/8 mile"
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E] placeholder:text-zinc-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Description</label>
            <textarea
              name="description"
              rows={3}
              defaultValue={tenant?.description ?? ''}
              placeholder="Shown on your public fan page..."
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#22C55E] resize-none"
            />
          </div>
        </div>

        {/* Race Night Defaults */}
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-5">
          <div>
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Race Format Defaults</h2>
            <p className="text-xs text-zinc-600 mt-1">Applied to new events. Override per-event any time.</p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Heat Laps</label>
              <input name="heat_laps" type="number" defaultValue={10} min={1} max={25}
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">B-Main Laps</label>
              <input name="bmain_laps" type="number" defaultValue={12} min={1} max={25}
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Feature Laps</label>
              <input name="feature_laps" type="number" defaultValue={20} min={1} max={60}
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Transfers from Heat</label>
              <input name="heat_transfer" type="number" defaultValue={6} min={1} max={20}
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]" />
            </div>
            <div>
              <label className="block text-xs font-medium text-zinc-400 mb-1.5">Transfers from B-Main</label>
              <input name="bmain_transfer" type="number" defaultValue={4} min={1} max={10}
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]" />
            </div>
          </div>

          <div className="bg-zinc-800/50 rounded-xl px-4 py-3 flex items-center gap-3">
            <span className="text-lg">🎱</span>
            <div>
              <p className="text-xs font-bold text-white">Qualifying: Pill Draw</p>
              <p className="text-[10px] text-zinc-500">Standard for dirt oval kart racing — randomized inversion, not time trials.</p>
            </div>
          </div>
        </div>

        {/* Contact */}
        <div className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-6 space-y-5">
          <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-widest">Contact & Officials</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Race Director</label>
              <input name="race_director" type="text" placeholder="Name"
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white placeholder:text-zinc-600 focus:outline-none focus:ring-2 focus:ring-[#22C55E]" />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Phone</label>
              <input name="phone" type="tel" defaultValue={tenant?.phone ?? ''}
                className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]" />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Email</label>
            <input name="email" type="email" defaultValue={tenant?.email ?? ''}
              className="w-full rounded-xl bg-zinc-800 border border-zinc-700 px-4 py-3 text-sm text-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]" />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <button
            type="submit"
            className="rounded-xl text-white font-bold px-6 py-3 text-sm transition-colors hover:brightness-110"
            style={{ background: '#22C55E' }}
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  )
}
