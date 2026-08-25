import { useQuery } from '@tanstack/react-query'
import { fetchPosts } from '../lib/api'
import { postKeys } from '../lib/queryKeys'

/**
 * LESSON 01 — useQuery
 *
 * The entire library starts here. useQuery needs exactly two things:
 *
 *   queryKey — WHERE in the cache this data lives (a serialisable array)
 *   queryFn  — HOW to get it (any function returning a Promise)
 *
 * Note what is NOT here: no useState, no useEffect, no `loading` boolean you
 * set yourself, no `try/catch`. Query owns all of that.
 *
 * ── THE STATUS FIELDS (v5 names) ──────────────────────────────────────────
 *
 *   status: 'pending' | 'error' | 'success'
 *     Describes THE DATA. 'pending' means "I have nothing to show you yet".
 *
 *   fetchStatus: 'fetching' | 'paused' | 'idle'
 *     Describes THE REQUEST. Is a network call in flight right now?
 *
 * These are separate on purpose, because a query can have data AND be
 * fetching at the same time (a background refetch of stale data). That
 * combination is the whole reason the library feels fast.
 *
 *   isPending   -> status === 'pending'   (no data yet)
 *   isFetching  -> fetchStatus === 'fetching' (request in flight, any time)
 *   isLoading   -> isPending && isFetching (first load only)
 *
 * Use isPending for "show a skeleton". Use isFetching for "show a subtle
 * spinner in the corner while I refresh what's already on screen".
 *
 * ── TRY THIS ──────────────────────────────────────────────────────────────
 * 1. Load the page. Watch Devtools: the entry goes fetching -> fresh -> stale.
 * 2. Switch to another lesson and back. Data appears INSTANTLY (from cache),
 *    then the "refetching" dot flashes. That is stale-while-revalidate.
 * 3. Tab away to another window, come back. It refetches. That is
 *    refetchOnWindowFocus.
 * 4. Set `staleTime: 1000 * 60` below and repeat steps 2 and 3. No refetch —
 *    the data is still fresh, so Query does not ask again.
 * 5. In the browser console run `apiConfig.failureRate = 1` then hit Refetch.
 *    Watch the error path. Set it back to 0 after.
 */
export default function Lesson01() {
  const query = useQuery({
    queryKey: postKeys.lists(),
    queryFn: fetchPosts,
    // staleTime: 1000 * 60,   // <- uncomment for step 4
  })

  if (query.isPending) {
    return <p className="muted">Loading posts for the first time…</p>
  }

  if (query.isError) {
    return (
      <div className="error">
        <p>{query.error.message}</p>
        <button onClick={() => query.refetch()}>Try again</button>
      </div>
    )
  }

  // Past this point TypeScript knows `data` is Post[] — not undefined.
  // That narrowing is why you check isPending/isError before rendering.
  return (
    <div>
      <div className="row">
        <button onClick={() => query.refetch()}>Refetch</button>
        <span className="muted">
          {query.isFetching ? 'fetching…' : 'idle'} ·{' '}
          {query.isStale ? 'stale' : 'fresh'} · {query.data.length} posts
        </span>
      </div>

      <ul className="list">
        {query.data.slice(0, 8).map((post) => (
          <li key={post.id}>
            <strong>{post.title}</strong>
            <p className="muted">{post.body}</p>
          </li>
        ))}
      </ul>
    </div>
  )
}
