'use client'

import { useState, useRef } from 'react'
import { createBrowserClient } from '@supabase/ssr'
import { saveDriverSection, saveCarSection } from '@/app/actions/driver-profile'

interface UploadProps {
  driverId: string
  bucket: string
  table?: 'drivers' | 'cars'
  column: string
  currentUrl?: string | null
  label: string
  accept?: string
  preview?: 'circle' | 'wide' | 'contain'
  hint?: string
  onSuccess?: (url: string) => void
}

export function DriverPhotoUpload({
  driverId,
  bucket,
  table = 'drivers',
  column,
  currentUrl,
  label,
  accept = 'image/*',
  preview = 'contain',
  hint,
  onSuccess,
}: UploadProps) {
  const [uploading, setUploading] = useState(false)
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentUrl ?? null)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      setError('File must be under 5MB')
      return
    }

    setUploading(true)
    setError(null)

    try {
      const supabase = createBrowserClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      )

      const fileExt = file.name.split('.').pop()
      const fileName = `${driverId}_${Date.now()}.${fileExt}`

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(fileName, file, { upsert: true })

      if (uploadError) throw uploadError

      const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(fileName)
      const publicUrl = urlData.publicUrl

      // Auto-save via server action (uses admin client — no RLS issues)
      const saveResult = table === 'cars'
        ? await saveCarSection(driverId, { [column]: publicUrl })
        : await saveDriverSection(driverId, { [column]: publicUrl })

      if (saveResult.error) throw new Error(saveResult.error)

      setPreviewUrl(publicUrl)
      onSuccess?.(publicUrl)
    } catch (err: unknown) {
      setError((err as { message?: string }).message ?? 'Upload failed')
    } finally {
      setUploading(false)
      if (inputRef.current) inputRef.current.value = ''
    }
  }

  const previewEl = previewUrl ? (
    <div className="relative inline-block">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={previewUrl}
        alt="Preview"
        className={
          preview === 'circle'
            ? 'w-20 h-20 rounded-full object-cover border-2 border-zinc-700'
            : preview === 'wide'
            ? 'w-full h-24 rounded-xl object-cover border border-zinc-700'
            : 'max-h-28 max-w-full rounded-xl object-contain bg-zinc-950 p-2 border border-zinc-700'
        }
      />
      <button
        type="button"
        onClick={() => setPreviewUrl(null)}
        className="absolute -top-2 -right-2 w-5 h-5 rounded-full bg-red-600 text-white text-xs flex items-center justify-center leading-none hover:bg-red-500 transition-colors"
      >
        ×
      </button>
    </div>
  ) : null

  return (
    <div className="space-y-2">
      <p className="text-xs font-semibold text-zinc-400 uppercase tracking-wider">{label}</p>

      {previewEl}

      <div
        role="button"
        tabIndex={0}
        onClick={() => !uploading && inputRef.current?.click()}
        onKeyDown={e => e.key === 'Enter' && !uploading && inputRef.current?.click()}
        className={`border-2 border-dashed rounded-xl p-5 text-center transition-colors select-none ${
          uploading
            ? 'border-[#ff5a1f]/60 cursor-not-allowed'
            : 'border-zinc-700 hover:border-[#ff5a1f]/60 cursor-pointer'
        }`}
      >
        {uploading ? (
          <div className="flex items-center justify-center gap-2 text-[#ff5a1f] text-sm font-semibold">
            <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Uploading…
          </div>
        ) : (
          <div>
            <svg className="w-6 h-6 text-zinc-600 mx-auto mb-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5m-13.5-9L12 3m0 0l4.5 4.5M12 3v13.5" />
            </svg>
            <p className="text-zinc-400 text-sm">{previewUrl ? 'Replace' : 'Click to upload'}</p>
            <p className="text-zinc-600 text-xs mt-0.5">{hint ?? 'PNG, JPG, WebP up to 5MB'}</p>
          </div>
        )}
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />

      {error && <p className="text-red-400 text-xs">{error}</p>}
    </div>
  )
}
