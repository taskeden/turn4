'use client'

import { useState } from 'react'

const BASE_URL = 'https://www.turn4.live'

interface EmbedOption {
  id: string
  label: string
  path: string
  height: number
  description: string
}

const EMBED_OPTIONS: EmbedOption[] = [
  {
    id: 'standings',
    label: 'Points Standings',
    path: 'widget/standings',
    height: 480,
    description: 'Current season championship standings',
  },
  {
    id: 'results',
    label: 'Recent Results',
    path: 'widget/results',
    height: 520,
    description: 'Top 5 finishers from recent events',
  },
]

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false)
  function copy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }
  return (
    <button
      onClick={copy}
      className="text-xs font-bold px-3 py-1.5 rounded-lg border border-zinc-700 text-zinc-400 hover:border-[#E8651A] hover:text-[#E8651A] transition-colors flex items-center gap-1.5 flex-shrink-0"
    >
      {copied ? (
        <>
          <svg className="w-3.5 h-3.5 text-green-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
          <span className="text-green-400">Copied!</span>
        </>
      ) : (
        <>
          <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.666 3.888A2.25 2.25 0 0013.5 2.25h-3c-1.03 0-1.9.693-2.166 1.638m7.332 0c.055.194.084.4.084.612v0a.75.75 0 01-.75.75H9a.75.75 0 01-.75-.75v0c0-.212.03-.418.084-.612m7.332 0c.646.049 1.288.11 1.927.184 1.1.128 1.907 1.077 1.907 2.185V19.5a2.25 2.25 0 01-2.25 2.25H6.75A2.25 2.25 0 014.5 19.5V6.257c0-1.108.806-2.057 1.907-2.185a48.208 48.208 0 011.927-.184" />
          </svg>
          Copy
        </>
      )}
    </button>
  )
}

export function EmbedSection({ slug }: { slug: string }) {
  return (
    <div className="mt-10 space-y-4">
      <div>
        <h2 className="text-base font-black text-white">Embed on Your Website</h2>
        <p className="text-zinc-500 text-sm mt-1">
          Paste any snippet below into your existing website to show live Turn4 data.
        </p>
      </div>

      {EMBED_OPTIONS.map((opt) => {
        const src = `${BASE_URL}/${slug}/${opt.path}`
        const snippet = `<iframe src="${src}" width="100%" height="${opt.height}" frameborder="0" style="border-radius:8px;overflow:hidden;" title="${opt.label}"></iframe>`
        return (
          <div key={opt.id} className="bg-zinc-900/50 border border-white/[0.06] rounded-2xl p-5 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-bold text-white">{opt.label}</p>
                <p className="text-xs text-zinc-500 mt-0.5">{opt.description}</p>
              </div>
              <a
                href={src}
                target="_blank"
                rel="noopener"
                className="text-xs text-zinc-500 hover:text-[#E8651A] transition-colors flex-shrink-0"
              >
                Preview ↗
              </a>
            </div>
            <div className="flex items-start gap-2">
              <code className="flex-1 bg-black/40 rounded-lg px-3 py-2.5 text-xs text-zinc-400 font-mono leading-relaxed break-all">
                {snippet}
              </code>
              <CopyButton text={snippet} />
            </div>
          </div>
        )
      })}

      <p className="text-xs text-zinc-700">
        Widgets update live. No API key required — just paste and go.
      </p>
    </div>
  )
}
