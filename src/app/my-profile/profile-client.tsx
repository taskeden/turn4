'use client'

import { useState } from 'react'

interface Props {
  publicUrl: string
  driverId: string
  shareMode?: boolean
}

export function ProfileClient({ publicUrl, shareMode }: Props) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    const text = shareMode
      ? `I'm racing on Turn4! Follow my season at ${publicUrl} 🏁`
      : publicUrl
    await navigator.clipboard.writeText(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (shareMode) {
    return (
      <button
        onClick={handleCopy}
        className="w-full bg-[#E8651A] hover:bg-green-400 text-black font-bold px-5 py-2.5 rounded-lg text-sm transition-colors"
      >
        {copied ? '✓ Copied!' : 'Copy Share Link'}
      </button>
    )
  }

  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 px-4 py-2 border border-zinc-700 text-zinc-300 text-sm font-medium rounded-lg hover:border-zinc-500 hover:text-white transition-colors"
    >
      <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
      </svg>
      {copied ? 'Copied!' : 'Share'}
    </button>
  )
}
