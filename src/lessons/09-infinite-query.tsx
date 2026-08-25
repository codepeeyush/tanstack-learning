import { useInfiniteQuery } from '@tanstack/react-query'
import { fetchPostsPage } from '../lib/api'
import { postKeys } from '../lib/queryKeys'

/**
 * LESSON 09 — useInfiniteQuery
 *
 * "Load more" / endless scroll. Structurally different from useQuery: instead
 * of one value, ONE cache entry holds ALL the pages you have loaded.
 *
 *   data = {
 *     pages:      [page1Response, page2Response, ...],
 *     pageParams: [1, 2, ...]
 *   }
 *
 * So you almost always render `data.pages.flatMap(p => p.items)`.
 *
 * ── THE REQUIRED OPTIONS ──────────────────────────────────────────────────
 *
 *   initialPageParam — where to start. Required in v5 (it was implicit in v4).
 *
 *   getNextPageParam(lastPage, allPages, lastPageParam) — return the param
 *     for the next fetch, or `undefined` / `null` to say "that's the end".
 *     Returning undefined is what flips hasNextPage to false. Getting this
 *     wrong is the usual "it loads page 2 forever" bug.
 *
 *   getPreviousPageParam — same, for backwards paging (chat scrollback).
 *
 * The param is passed to your queryFn as `{ pageParam }`.
 *
 * ── CURSORS vs PAGE NUMBERS ───────────────────────────────────────────────
 * Real APIs usually give you a cursor. Same shape:
 *   getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined
 *
 * ── isFetchingNextPage vs isFetching ──────────────────────────────────────
 * `isFetching` is true when ANY page is loading, including a background
 * refetch of page 1. Use `isFetchingNextPage` for the "Load more" spinner or
 * your button flickers on every refetch.
 *
 * ── THE REFETCH GOTCHA ────────────────────────────────────────────────────
 * Invalidating an infinite query refetches EVERY loaded page, sequentially.
 * A user 20 pages deep triggers 20 requests. `maxPages` caps how many pages
 * are retained; beyond that, prefer targeted setQueryData over invalidation.
 *
 * ── TRY THIS ──────────────────────────────────────────────────────────────
 * 1. Click "Load more" a few times. Watch Devtools: ONE entry, growing.
 * 2. Keep going to the end (43 posts / 5 per page = 9 pages). hasNextPage
 *    goes false and the button disables.
 * 3. Click Refetch all after loading 4 pages. Watch 4 sequential requests.
 * 4. Change getNextPageParam to always return `lastPageParam + 1`. It never
 *    stops — it keeps requesting empty pages.
 */
export default function Lesson09() {
  const query = useInfiniteQuery({
    queryKey: postKeys.infinite(),
    queryFn: ({ pageParam }) => fetchPostsPage(pageParam, 5),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      // undefined => "no more pages" => hasNextPage becomes false
      lastPage.hasMore ? lastPage.page + 1 : undefined,
  })

  // Flatten pages into a single list for rendering.
  const posts = query.data?.pages.flatMap((page) => page.items) ?? []

  return (
    <div>
      <div className="row">
        <span className="badge">
          {query.data?.pages.length ?? 0} pages · {posts.length} posts
        </span>
        <button onClick={() => query.refetch()} disabled={query.isFetching}>
          Refetch all pages
        </button>
        {query.isFetching && !query.isFetchingNextPage && (
          <span className="muted">background refetch…</span>
        )}
      </div>

      {query.isPending ? (
        <p className="muted">Loading first page…</p>
      ) : (
        <ul className="list">
          {posts.map((post) => (
            <li key={post.id}>{post.title}</li>
          ))}
        </ul>
      )}

      <button
        onClick={() => query.fetchNextPage()}
        disabled={!query.hasNextPage || query.isFetchingNextPage}
      >
        {query.isFetchingNextPage
          ? 'Loading more…'
          : query.hasNextPage
            ? 'Load more'
            : 'No more posts'}
      </button>
    </div>
  )
}
