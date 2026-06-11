import { ImportClient } from './import-client'

export default function ImportPage() {
  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-black text-white">Import</h1>
        <p className="text-zinc-500 text-sm mt-1">
          Bulk import drivers or historical race results from a CSV file.
        </p>
      </div>
      <ImportClient />
    </div>
  )
}
