'use client'

import { useState } from 'react'

export function SummaryCopyCard({ text, resultsUrl }: { text: string; resultsUrl: string }) {
  const [copied, setCopied] = useState(false)

  function copy() {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="bg-zinc-900/50 border border-[#E8651A]/20 rounded-2xl overflow-hidden">
      <div className="px-5 py-3.5 border-b border-white/[0.06] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#E8651A]" />
          <h2 className="text-xs font-black text-zinc-400 uppercase tracking-widest">Race Night Summary</h2>
        </div>
        <div className="flex items-center gap-2">
          <a
            href={resultsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-bold text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            Public Results →
          </a>
          <button
            onClick={copy}
            className={`text-xs font-bold px-3 py-1.5 rounded-lg transition-all ${
              copied
                ? 'bg-green-900/60 text-green-400 border border-green-900/40'
                : 'bg-zinc-800 text-zinc-300 hover:bg-zinc-700 hover:text-white border border-transparent'
            }`}
          >
            {copied ? '✓ Copied!' : 'Copy'}
          </button>
        </div>
      </div>
      <pre className="px-5 py-4 text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap font-sans">
        {text}
      </pre>
    </div>
  )
}
