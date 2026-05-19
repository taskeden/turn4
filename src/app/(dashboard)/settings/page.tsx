import { createClient } from '@/lib/supabase/server'

export default async function SettingsPage() {
  const supabase = await createClient()

  const { data: tenant } = await supabase
    .from('tenants')
    .select('*')
    .single()

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Track Settings</h1>
        <p className="text-zinc-400 mt-1">Configure your track profile, public page, and billing</p>
      </div>

      <form className="space-y-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-5">
          <h2 className="text-sm font-semibold text-zinc-300 uppercase tracking-wider">Track Profile</h2>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Track Name</label>
            <input
              name="name"
              type="text"
              defaultValue={tenant?.name ?? ''}
              className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Track Type</label>
              <select
                name="track_type"
                defaultValue={tenant?.track_type ?? 'go_kart'}
                className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="go_kart">Go Kart Track</option>
                <option value="dirt_oval">Dirt Oval</option>
                <option value="asphalt_oval">Asphalt Oval</option>
                <option value="drag_strip">Drag Strip</option>
                <option value="road_course">Road Course</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">URL Slug</label>
              <div className="flex items-center rounded-lg bg-zinc-800 border border-zinc-700 overflow-hidden focus-within:ring-2 focus-within:ring-red-500">
                <span className="pl-3 text-xs text-zinc-500">turn4.live/</span>
                <input
                  name="slug"
                  type="text"
                  defaultValue={tenant?.slug ?? ''}
                  className="flex-1 bg-transparent px-1 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">City</label>
              <input
                name="city"
                type="text"
                defaultValue={tenant?.city ?? ''}
                className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">State</label>
              <input
                name="state"
                type="text"
                defaultValue={tenant?.state ?? ''}
                className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Description</label>
            <textarea
              name="description"
              rows={3}
              defaultValue={tenant?.description ?? ''}
              placeholder="Shown on your public page..."
              className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            className="rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold px-6 py-2 text-sm transition-colors"
          >
            Save Settings
          </button>
        </div>
      </form>
    </div>
  )
}
