'use client'

import { useState } from 'react'

interface ShareButtonProps {
  name: string
  number: string
  driverId: string
  color: string
}

export function ShareButton({ name, number, driverId, color }: ShareButtonProps) {
  const [copied, setCopied] = useState(false)

  function handleCopy() {
    const text = `Follow ${name} #${number} on Turn4 🏁 turn4.live/drivers/${driverId}`
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <button
      onClick={handleCopy}
      className="flex items-center gap-2 text-sm font-bold px-4 py-2.5 rounded-xl border transition-all hover:brightness-110 active:scale-95"
      style={{
        color: copied ? '#000' : color,
        borderColor: copied ? color : `${color}40`,
        background: copied ? color : `${color}10`,
      }}
    >
      {copied ? (
        <>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
          </svg>
          Copied!
        </>
      ) : (
        <>
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
          </svg>
          Copy Share Link
        </>
      )}
    </button>
  )
}
