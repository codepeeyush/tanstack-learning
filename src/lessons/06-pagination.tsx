import { useState } from 'react'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { fetchPostsPage } from '../lib/api'
import { postKeys } from '../lib/queryKeys'

/**
 * LESSON 06 — Pagination, `placeholderData`, and prefetching
 *
 * Page number goes in the KEY, so each page is its own cache entry. Pages you
 * have already seen come back instantly.
 *
 * ── THE PROBLEM ───────────────────────────────────────────────────────────
 * Naively, clicking "next" changes the key -> new cache entry -> no data ->
 * isPending is true -> your list unmounts and a spinner replaces it. The
 * layout jumps on every page change. Horrible.
 *
 * ── THE FIX: placeholderData: keepPreviousData ────────────────────────────
 * Keep showing the PREVIOUS page's data while the next one loads. Query gives
 * you `isPlaceholderData: true` so you can dim the list and disable the
 * buttons. No unmount, no layout shift.
 *
 *   (In v4 this was the `keepPreviousData: true` boolean. In v5 it is the
 *   `keepPreviousData` function passed to `placeholderData`.)
 *
 * ── placeholderData vs initialData ────────────────────────────────────────
 * Worth getting straight, they are not the same:
 *
 *   placeholderData — fake data shown while loading. NOT written to the
 *                     cache. The query still fetches immediately.
 *                     Use for: skeletons, previous page, optimistic guesses.
 *
 *   initialData     — real data you already have. IS written to the cache and
 *                     treated as a genuine fetch result, so staleTime applies
 *                     and it may not fetch at all.
 *                     Use for: SSR payloads, seeding a detail view from a
 *                     list you already loaded.
 *
 * ── PREFETCHING ───────────────────────────────────────────────────────────
 * `queryClient.prefetchQuery` warms the cache before the user asks. Hover the
 * "Next" button below and the next page loads in the background; by the time
 * you click, it is already there. Same trick works on hovering a link to a
 * detail page — it is the cheapest perceived-performance win in the library.
 *
 * ── TRY THIS ──────────────────────────────────────────────────────────────
 * 1. Page forward. The old list stays visible and dims. No spinner, no jump.
 * 2. Comment out `placeholderData` and page again. Feel the difference.
 * 3. Page back to 1. Instant — that entry is still cached.
 * 4. Hover "Next" for a second, then click. Zero perceived latency.
 */
export default function Lesson06() {
  const [page, setPage] = useState(1)
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: postKeys.list({ page }),
    queryFn: () => fetchPostsPage(page),
    placeholderData: keepPreviousData, // <- comment out for step 2
    staleTime: 1000 * 30,
  })

  /** Warm the cache for a page the user has not asked for yet. */
  function prefetch(targetPage: number) {
    if (targetPage < 1) return
    queryClient.prefetchQuery({
      queryKey: postKeys.list({ page: targetPage }),
      queryFn: () => fetchPostsPage(targetPage),
      staleTime: 1000 * 30, // won't refetch if already fresh
    })
  }

  return (
    <div>
      <div className="row">
        <button
          onClick={() => setPage((p) => Math.max(1, p - 1))}
          onMouseEnter={() => prefetch(page - 1)}
          disabled={page === 1}
        >
          ← Prev
        </button>

        <span className="badge">
          page {query.data?.page ?? page} / {query.data?.totalPages ?? '?'}
        </span>

        <button
          onClick={() => setPage((p) => p + 1)}
          onMouseEnter={() => prefetch(page + 1)}
          disabled={!query.data?.hasMore || query.isPlaceholderData}
        >
          Next →
        </button>

        {query.isFetching && <span className="muted">fetching…</span>}
      </div>

      <p className="muted">
        Hover the buttons before clicking — that is <code>prefetchQuery</code>{' '}
        warming the next cache entry.
      </p>

      <ul
        className="list"
        // Dim while showing the previous page's data.
        style={{ opacity: query.isPlaceholderData ? 0.45 : 1 }}
      >
        {query.isPending && <li className="muted">Loading first page…</li>}
        {query.data?.items.map((post) => (
          <li key={post.id}>
            <strong>{post.title}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}
