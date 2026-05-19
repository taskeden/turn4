export default function NewEventPage() {
  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <a href="/dashboard/events" className="text-sm text-zinc-500 hover:text-zinc-300 mb-2 inline-block">
          &larr; Back to Events
        </a>
        <h1 className="text-2xl font-bold text-white">Create Event</h1>
        <p className="text-zinc-400 mt-1">
          Set up a new arrive-and-drive session, rental session, race event, or practice.
        </p>
      </div>

      <form className="space-y-6">
        <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-6 space-y-5">
          <h2 className="text-sm font-semibold text-zinc-300 uppercase tracking-wider">Event Details</h2>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Event Name</label>
            <input
              name="name"
              type="text"
              required
              placeholder="Friday Night Arrive & Drive"
              className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Event Type</label>
              <select
                name="event_type"
                className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="arrive_and_drive">Arrive & Drive</option>
                <option value="rental_session">Rental Session</option>
                <option value="practice_session">Practice Session</option>
                <option value="kart_league">Kart League</option>
                <option value="junior_program">Junior Program</option>
                <option value="points_race">Points Race</option>
                <option value="endurance">Endurance</option>
                <option value="special_event">Special Event</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Date & Time</label>
              <input
                name="event_date"
                type="datetime-local"
                required
                className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Entry Fee</label>
              <input
                name="entry_fee"
                type="number"
                step="0.01"
                min="0"
                placeholder="25.00"
                className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Max Entries</label>
              <input
                name="max_entries"
                type="number"
                min="1"
                placeholder="20"
                className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-zinc-300 mb-1.5">Description</label>
            <textarea
              name="description"
              rows={3}
              placeholder="Optional description shown on the public event page..."
              className="w-full rounded-lg bg-zinc-800 border border-zinc-700 px-3 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-500 resize-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <a
            href="/dashboard/events"
            className="rounded-lg border border-zinc-700 text-zinc-300 hover:text-white px-4 py-2 text-sm transition-colors"
          >
            Cancel
          </a>
          <button
            type="submit"
            className="rounded-lg bg-red-600 hover:bg-red-500 text-white font-semibold px-6 py-2 text-sm transition-colors"
          >
            Create Event
          </button>
        </div>
      </form>
    </div>
  )
}
