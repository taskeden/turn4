import Link from 'next/link'

function SettingsSection({
  title,
  description,
  fields,
}: {
  title: string
  description: string
  fields: string[]
}) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
      <div className="px-6 py-5 border-b border-zinc-800">
        <h3 className="text-sm font-bold text-white">{title}</h3>
        <p className="text-xs text-zinc-500 mt-1">{description}</p>
      </div>
      <div className="p-6 space-y-4">
        {fields.map((field) => (
          <div key={field} className="space-y-1.5">
            <div className="h-3 w-28 bg-zinc-800 rounded animate-pulse" />
            <div className="h-10 bg-zinc-800/60 border border-zinc-700/50 rounded-lg animate-pulse" />
          </div>
        ))}
        <div className="pt-2">
          <div className="h-9 w-24 bg-zinc-700 rounded-lg animate-pulse" />
        </div>
      </div>
    </div>
  )
}

export default function AdminSettingsPage() {
  return (
    <div className="p-8 max-w-4xl space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <p className="text-xs font-bold text-zinc-600 uppercase tracking-widest mb-1">Turn4 Admin</p>
          <h1 className="text-3xl font-black text-white tracking-tight">Admin Settings</h1>
          <p className="text-zinc-500 text-sm mt-1">Global platform configuration for the Turn4 network.</p>
        </div>
        <span className="mt-1 flex-shrink-0 text-[10px] font-black tracking-[0.14em] uppercase text-amber-400 bg-amber-400/10 border border-amber-400/20 px-2.5 py-1 rounded-lg">
          In Development
        </span>
      </div>

      {/* What will be here */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6">
        <h2 className="text-sm font-bold text-white mb-4">Planned Settings</h2>
        <div className="grid grid-cols-2 gap-6 text-sm text-zinc-500">
          <ul className="space-y-2.5">
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
              Platform-wide feature flags (enable/disable features per-track)
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
              Default scoring configs pushed to new tracks
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
              Onboarding flow configuration
            </li>
          </ul>
          <ul className="space-y-2.5">
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
              Email notification templates (admin alerts)
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
              Billing configuration and Stripe keys
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-zinc-600 mt-1.5 flex-shrink-0" />
              API keys and external service integrations
            </li>
          </ul>
        </div>
      </div>

      {/* Placeholder settings sections */}
      <SettingsSection
        title="Platform Identity"
        description="Name, branding, and public-facing details for the Turn4 platform."
        fields={['Platform Name', 'Support Email', 'Terms of Service URL']}
      />

      <SettingsSection
        title="Feature Flags"
        description="Enable or disable platform-wide features across all tracks."
        fields={['Live Scoring', 'Driver Profiles', 'Public Points Standings']}
      />

      <SettingsSection
        title="Billing & Subscriptions"
        description="Manage Stripe integration and subscription tier configuration."
        fields={['Stripe Publishable Key', 'Webhook Endpoint', 'Default Trial Period']}
      />

      {/* Danger zone */}
      <div className="bg-zinc-900 border border-red-900/30 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-red-900/30">
          <h3 className="text-sm font-bold text-red-400">Danger Zone</h3>
          <p className="text-xs text-zinc-500 mt-1">Irreversible and destructive actions. Handle with care.</p>
        </div>
        <div className="p-6 space-y-3">
          <div className="flex items-center justify-between py-3 border-b border-zinc-800/60">
            <div>
              <p className="text-sm font-semibold text-white">Purge inactive tenants</p>
              <p className="text-xs text-zinc-500 mt-0.5">Remove all tenants marked inactive for more than 12 months</p>
            </div>
            <button
              disabled
              className="px-4 py-2 text-xs font-bold text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg opacity-50 cursor-not-allowed"
            >
              Coming soon
            </button>
          </div>
          <div className="flex items-center justify-between py-3">
            <div>
              <p className="text-sm font-semibold text-white">Export full data dump</p>
              <p className="text-xs text-zinc-500 mt-0.5">Download a complete JSON export of all platform data</p>
            </div>
            <button
              disabled
              className="px-4 py-2 text-xs font-bold text-zinc-400 bg-zinc-800 border border-zinc-700 rounded-lg opacity-50 cursor-not-allowed"
            >
              Coming soon
            </button>
          </div>
        </div>
      </div>

      <Link
        href="/admin"
        className="inline-flex items-center gap-2 text-sm text-zinc-500 hover:text-white transition-colors"
      >
        ← Back to Overview
      </Link>
    </div>
  )
}
