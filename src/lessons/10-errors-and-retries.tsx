import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { config, fetchAuthors } from '../lib/api'

/**
 * LESSON 10 — Errors, retries, and where to handle them
 *
 * ── RETRIES ───────────────────────────────────────────────────────────────
 * Default: 3 retries with exponential backoff (~1s, 2s, 4s). So a genuinely
 * broken endpoint takes ~7 seconds to surface an error, which is why "my
 * error state never shows" is a common first complaint. It shows — you were
 * not patient enough.
 *
 * Retrying a 404 or a 401 is pointless. Retry only what might succeed later:
 *
 *   retry: (failureCount, error) => {
 *     if (error instanceof HttpError && error.status < 500) return false
 *     return failureCount < 3
 *   }
 *
 * ── YOUR queryFn MUST THROW ───────────────────────────────────────────────
 * The single biggest footgun with `fetch`: it does NOT reject on 404 or 500.
 * It only rejects on network failure. So this "works" and silently caches
 * your error page as data:
 *
 *   queryFn: () => fetch(url).then(r => r.json())   // ❌ BROKEN
 *
 * Always check `res.ok`:
 *
 *   queryFn: async () => {
 *     const res = await fetch(url)
 *     if (!res.ok) throw new Error(`HTTP ${res.status}`)
 *     return res.json()
 *   }
 *
 * axios and ky throw on non-2xx already, which is one reason people prefer
 * them here.
 *
 * ── THE THREE PLACES TO HANDLE ERRORS ─────────────────────────────────────
 *
 * 1. `isError` in the component — what this file does. Precise, local,
 *    verbose. Right for one important query.
 *
 * 2. Error boundaries via `throwOnError: true` — the query throws during
 *    render and the nearest React error boundary catches it. Removes the
 *    if/else ladder from every component. Combine with useQueryErrorResetBoundary
 *    to wire up a "Try again" button.
 *
 * 3. The QueryCache's global `onError` — for toasts and logging. Set once on
 *    the QueryClient; never for rendering UI.
 *
 * ── ERROR + DATA TOGETHER ─────────────────────────────────────────────────
 * If a refetch fails, you keep the last good `data` AND get an `error`. Do
 * not blank the screen — show the stale data with an "update failed" banner.
 * Check `isError && !data` before wiping the UI.
 *
 * ── TRY THIS ──────────────────────────────────────────────────────────────
 * 1. Set failure rate to 100% and hit Refetch with retry = 3. Count the
 *    seconds before the error appears. That is the backoff.
 * 2. Same with retry = 0. Instant error.
 * 3. Load successfully, THEN set failure to 100% and refetch. Data stays on
 *    screen alongside the error — that is the pattern you want in production.
 */
export default function Lesson10() {
  const [retry, setRetry] = useState(0)
  const [failureRate, setFailureRate] = useState(0)

  function applyFailureRate(value: number) {
    setFailureRate(value)
    config.failureRate = value // mutates the fake API's knob
  }

  const query = useQuery({
    queryKey: ['authors', 'lesson10', retry],
    queryFn: fetchAuthors,
    retry,
    retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 30_000),
  })

  return (
    <div>
      <div className="row">
        <label>
          retry
          <select value={retry} onChange={(e) => setRetry(Number(e.target.value))}>
            <option value={0}>0 (fail fast)</option>
            <option value={1}>1</option>
            <option value={3}>3 (the default)</option>
          </select>
        </label>

        <label>
          failure rate
          <select
            value={failureRate}
            onChange={(e) => applyFailureRate(Number(e.target.value))}
          >
            <option value={0}>0% (healthy)</option>
            <option value={0.5}>50% (flaky)</option>
            <option value={1}>100% (down)</option>
          </select>
        </label>

        <button onClick={() => query.refetch()}>Refetch</button>
      </div>

      <div className="panel">
        <div className="row">
          <span className="badge">status: {query.status}</span>
          <span className="badge">fetchStatus: {query.fetchStatus}</span>
          <span className="badge">failures: {query.failureCount}</span>
        </div>

        {/* Only blank the screen if there is NO data to show. */}
        {query.isError && !query.data && (
          <p className="error">Failed: {query.error.message}</p>
        )}

        {query.isError && query.data && (
          <p className="error">
            Couldn't refresh — showing the last known good data.
          </p>
        )}

        {query.data ? (
          <ul className="list">
            {query.data.map((a) => <li key={a.id}>{a.name}</li>)}
          </ul>
        ) : query.isPending ? (
          <p className="muted">
            Loading… (with retry {retry}, a total failure takes a while)
          </p>
        ) : null}
      </div>

      <p className="muted">
        Remember to set failure rate back to 0% before moving on — it is a
        global knob on the fake API and affects every other lesson.
      </p>
    </div>
  )
}
