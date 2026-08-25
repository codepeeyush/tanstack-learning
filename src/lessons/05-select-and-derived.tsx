import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchPosts, type Post } from '../lib/api'
import { postKeys } from '../lib/queryKeys'

/**
 * LESSON 05 — `select`, and never copying data into state
 *
 * ── THE RULE ──────────────────────────────────────────────────────────────
 *
 *   DO NOT do this:
 *     const { data } = useQuery(...)
 *     const [posts, setPosts] = useState([])
 *     useEffect(() => { if (data) setPosts(data) }, [data])
 *
 *   You have just created a second copy of the truth that goes stale, an
 *   extra render, and a bug where refetched data does not show up. The cache
 *   IS your state. Read from it directly.
 *
 *   The one legitimate exception: a form draft the user is editing. That is
 *   genuine client state — seed it from query data once, then own it.
 *
 * ── `select` ──────────────────────────────────────────────────────────────
 *
 * `select` transforms the data on its way out of the cache to your component.
 * The cache still holds the full response; only what you return re-renders.
 *
 *   useQuery({ queryKey, queryFn, select: (posts) => posts.length })
 *
 * Two real benefits:
 *
 * 1. RENDER OPTIMISATION. If select returns a value that is referentially
 *    equal to last time, the component does NOT re-render — even though the
 *    query refetched. A component that only needs `data.length` will not
 *    re-render when an unrelated field changes.
 *
 * 2. Several components can subscribe to different slices of ONE cache entry
 *    and one request. That is the pattern at the bottom of this file.
 *
 * ── THE GOTCHA ────────────────────────────────────────────────────────────
 * select runs on every render where data exists, and an INLINE arrow function
 * is a new reference each time. For cheap transforms that is fine. For
 * expensive ones, define the function outside the component (or useCallback)
 * so Query can skip re-running it.
 *
 * ── TRY THIS ──────────────────────────────────────────────────────────────
 * 1. Open the console. Both panels below share ONE cache entry and ONE
 *    request — check the network tab.
 * 2. Hit Refetch. The "count" panel logs a render only when the count
 *    actually changes; the list panel re-renders every time.
 * 3. Change the author filter. No network request — it re-selects from cache.
 */

// Defined OUTSIDE the component: a stable reference Query can memoise on.
const selectCount = (posts: Post[]) => posts.length

export default function Lesson05() {
  const [authorId, setAuthorId] = useState<number | 'all'>('all')

  return (
    <div>
      <p className="muted">
        Both panels use the same queryKey, so they share one cache entry and
        one network request. Each picks a different slice via <code>select</code>.
      </p>

      <div className="row">
        <label>
          Filter by author
          <select
            value={String(authorId)}
            onChange={(e) =>
              setAuthorId(e.target.value === 'all' ? 'all' : Number(e.target.value))
            }
          >
            <option value="all">All</option>
            <option value="1">Ada Lovelace</option>
            <option value="2">Alan Turing</option>
            <option value="3">Grace Hopper</option>
          </select>
        </label>
      </div>

      <CountPanel />
      <FilteredList authorId={authorId} />
    </div>
  )
}

function CountPanel() {
  // This component only ever sees a number. When a refetch returns identical
  // data, the count is unchanged, so this does not re-render.
  const { data: count, isPending } = useQuery({
    queryKey: postKeys.lists(),
    queryFn: fetchPosts,
    select: selectCount,
  })

  console.log('[CountPanel] rendered with count =', count)

  return (
    <div className="panel">
      <h3>{isPending ? '…' : count} posts</h3>
      <p className="muted">
        This panel subscribes to a number, not an array. Check the console:
        it logs far less often than the list below.
      </p>
    </div>
  )
}

function FilteredList({ authorId }: { authorId: number | 'all' }) {
  const query = useQuery({
    queryKey: postKeys.lists(),
    queryFn: fetchPosts,
    // Filtering belongs in `select`, NOT in the query key — the server
    // returns the same data either way, so there is nothing to refetch.
    // Put a filter in the key only when the SERVER does the filtering.
    select: (posts) =>
      authorId === 'all' ? posts : posts.filter((p) => p.authorId === authorId),
  })

  console.log('[FilteredList] rendered')

  return (
    <div className="panel">
      <div className="row">
        <button onClick={() => query.refetch()}>Refetch</button>
        <span className="muted">{query.data?.length ?? 0} shown</span>
      </div>
      <ul className="list">
        {query.data?.slice(0, 6).map((p) => <li key={p.id}>{p.title}</li>)}
      </ul>
    </div>
  )
}
