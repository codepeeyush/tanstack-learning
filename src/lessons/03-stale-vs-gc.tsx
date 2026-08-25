import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchAuthors } from '../lib/api'

/**
 * LESSON 03 — staleTime vs gcTime
 *
 * The two settings everyone confuses. They answer different questions.
 *
 *   staleTime — "how long is this data good for?"
 *               Controls REFETCHING. Fresh data is never refetched.
 *               Default: 0.
 *
 *   gcTime    — "how long do I keep this after nobody is looking?"
 *               Controls MEMORY. Only starts counting when the last
 *               component using the query unmounts.
 *               Default: 5 minutes.
 *
 * A query's life:
 *
 *   fetch -> fresh ──(staleTime elapses)──> stale
 *                                            │
 *                          (a trigger fires) │ refetch, back to fresh
 *                                            │
 *   component unmounts -> inactive ──(gcTime elapses)──> deleted
 *
 * The four refetch triggers, all only firing on STALE queries:
 *   - a component mounts               (refetchOnMount)
 *   - the window regains focus         (refetchOnWindowFocus)
 *   - the network reconnects           (refetchOnReconnect)
 *   - you call refetch() / invalidate  (always, ignores staleTime)
 *
 * ── PICKING A staleTime ───────────────────────────────────────────────────
 * Ask: "if this were 30 seconds out of date, would anyone care?"
 *   - a stock ticker            -> 0
 *   - a list of posts           -> 30s to 2min
 *   - the current user's profile-> 5min
 *   - a country dropdown        -> Infinity
 * Most apps are far too twitchy because they never set this. Setting a sane
 * global staleTime (say 60s) in queryClient.ts is a legitimate first move.
 *
 * ── TRY THIS ──────────────────────────────────────────────────────────────
 *
 * In Devtools, type `lesson03` in the filter box first — other lessons leave
 * their own entries behind (that IS gcTime working) and they get distracting.
 *
 * 1. staleTime 0. Unmount, then Mount -> refetches every time.
 * 2. staleTime 10s. Unmount, Mount again within 10s -> NO refetch, instant.
 *    Wait 11s and Mount -> it refetches. Fresh became stale.
 * 3. THE IMPORTANT ONE. Set staleTime 60s AND gcTime 3s. Mount it so the
 *    entry exists, then Unmount and count to four. The entry DISAPPEARS from
 *    Devtools. Mount again -> a full loading spinner, even though staleTime
 *    was 60s. Freshness is irrelevant once the data is gone.
 * 4. Same with gcTime 5min: unmounting leaves a greyed "inactive" entry that
 *    sticks around, and remounting is instant.
 *
 * NOTE: gcTime is fixed on a cache entry when that entry is created, so this
 * lesson puts gcTime in the query key — each setting gets its own entry.
 * Without that trick, switching the dropdown would appear to do nothing,
 * because the existing entry keeps the gcTime it was born with.
 *
 */
export default function Lesson03() {
  const [mounted, setMounted] = useState(true)
  const [staleTime, setStaleTime] = useState(0)
  const [gcTime, setGcTime] = useState(1000 * 60 * 5)

  return (
    <div>
      <div className="row">
        <label>
          staleTime
          <select
            value={staleTime}
            onChange={(e) => setStaleTime(Number(e.target.value))}
          >
            <option value={0}>0 (always stale)</option>
            <option value={10000}>10s</option>
            <option value={60000}>60s</option>
            <option value={Infinity}>Infinity (never refetch)</option>
          </select>
        </label>

        <label>
          gcTime
          <select
            value={gcTime}
            onChange={(e) => setGcTime(Number(e.target.value))}
          >
            <option value={3000}>3s (watch it vanish)</option>
            <option value={1000 * 60 * 5}>5min (default)</option>
          </select>
        </label>

        <button onClick={() => setMounted((m) => !m)}>
          {mounted ? 'Unmount' : 'Mount'} the component
        </button>
      </div>

      <p className="muted">
        Changing staleTime/gcTime remounts the query with new options. Unmount,
        wait, and remount to feel the difference between the two.
      </p>

      {mounted ? (
        <Widget key={`${staleTime}-${gcTime}`} staleTime={staleTime} gcTime={gcTime} />
      ) : (
        <div className="panel">
          <p className="muted">
            Unmounted. The cache entry is now <em>inactive</em> — find it greyed
            out in Devtools. It will be deleted {gcTime === 3000 ? 'in 3s' : 'in 5min'}.
          </p>
        </div>
      )}
    </div>
  )
}

function Widget({ staleTime, gcTime }: { staleTime: number; gcTime: number }) {
  const query = useQuery({
    // The gcTime is baked into a cache entry when that entry is CREATED.
    // Putting it in the key gives each setting its own entry, so switching
    // the dropdown actually creates a new entry with the new gcTime
    // instead of reusing an old 5-minute one.
    queryKey: ['authors', 'lesson03', { gcTime }],
    queryFn: fetchAuthors,
    staleTime,
    gcTime,
  })

  return (
    <div className="panel">
      <div className="row">
        <Badge label="status" value={query.status} />
        <Badge label="fetchStatus" value={query.fetchStatus} />
        <Badge label="isStale" value={String(query.isStale)} />
        <Badge label="gcTime" value={gcTime === 3000 ? '3s' : '5min'} />
      </div>

      {query.isPending ? (
        <p className="muted">Loading — no data in cache at all.</p>
      ) : (
        <ul className="list">
          {query.data?.map((a) => <li key={a.id}>{a.name}</li>)}
        </ul>
      )}

      <p className="muted">
        Watch this key in Devtools:{' '}
        <code>{JSON.stringify(['authors', 'lesson03', { gcTime }])}</code>
      </p>

      <p className="muted">
        Last updated at{' '}
        {query.dataUpdatedAt
          ? new Date(query.dataUpdatedAt).toLocaleTimeString()
          : '—'}
      </p>
    </div>
  )
}

function Badge({ label, value }: { label: string; value: string }) {
  return (
    <span className="badge">
      {label}: <strong>{value}</strong>
    </span>
  )
}
