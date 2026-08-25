/**
 * LESSON 11 — Custom hooks and queryOptions (how you actually ship this)
 *
 * Everything so far put useQuery directly in components for teaching. In a
 * real app you do not. You wrap each query in a hook and never import
 * useQuery in a component file again.
 *
 * Why it matters:
 *   - the key and the fetcher stay together, so they cannot drift apart
 *   - the return type is declared once
 *   - swapping REST for GraphQL touches one file
 *   - components read like plain data access
 *
 * Convention: colocate by feature, not by type. This lesson is split exactly
 * that way — read the hooks first, then come back here:
 *
 *   src/lib/api.ts                   <- fetchers
 *   src/lib/queryKeys.ts             <- the key factory
 *   src/features/posts/queries.ts    <- queryOptions + hooks  ← READ THIS
 *   this file                        <- the component
 *
 * ── queryOptions() ────────────────────────────────────────────────────────
 * A v5 helper that bundles key + fn + options into one typed object you can
 * reuse anywhere a query config is accepted:
 *
 *   useQuery(postListOptions())
 *   queryClient.prefetchQuery(postListOptions())
 *   queryClient.ensureQueryData(postListOptions())
 *   useSuspenseQuery(postListOptions())
 *
 * The big win is type-safe cache access: because the key and the return type
 * are linked, `getQueryData(postListOptions().queryKey)` is typed as Post[]
 * instead of unknown. This is the recommended way to define queries in v5,
 * and it is what TanStack Router loaders expect.
 *
 * ── WHAT TO DO NEXT ───────────────────────────────────────────────────────
 * You now know the whole core API. The remaining topics, in order of payoff:
 *
 *   1. Suspense — useSuspenseQuery + <Suspense> + error boundaries. Removes
 *      isPending checks entirely. `data` is never undefined.
 *   2. SSR / hydration — prefetch on the server, dehydrate, hydrate on the
 *      client. Essential for Next.js.
 *   3. persistQueryClient — write the cache to localStorage/IndexedDB so the
 *      app is warm on reload.
 *   4. TanStack Router — its loaders call ensureQueryData with these exact
 *      queryOptions objects. Query + Router is the intended combination.
 *
 * ── TRY THIS ──────────────────────────────────────────────────────────────
 * 1. Read src/features/posts/queries.ts, then see how thin this component is.
 * 2. Hover a post title — prefetch reuses the SAME options object.
 * 3. Hover `data` in your editor. Fully typed, no annotations written.
 */

import { useQueryClient } from '@tanstack/react-query'
import type { Post } from '../lib/api'
import {
  postListOptions,
  postDetailOptions,
  usePosts,
  useCreatePost,
} from '../features/posts/queries'

export default function Lesson11() {
  const queryClient = useQueryClient()
  const posts = usePosts()
  const createPostMutation = useCreatePost()

  // Because the options carry the type, this is Post[] | undefined —
  // not unknown. That is the queryOptions payoff.
  const cached: Post[] | undefined = queryClient.getQueryData(
    postListOptions().queryKey,
  )

  return (
    <div>
      <p className="muted">
        This component never imports <code>useQuery</code>. It reads like plain
        data access — which is the point.
      </p>

      <div className="row">
        <button
          onClick={() =>
            createPostMutation.mutate({
              title: `Post created at ${new Date().toLocaleTimeString()}`,
              body: 'Made by a custom hook.',
              authorId: 3,
            })
          }
          disabled={createPostMutation.isPending}
        >
          {createPostMutation.isPending ? 'Creating…' : 'Create a post'}
        </button>
        <span className="muted">{cached?.length ?? 0} in cache</span>
      </div>

      <ul className="list">
        {posts.isPending && <li className="muted">Loading…</li>}
        {posts.data?.slice(0, 6).map((post) => (
          <li
            key={post.id}
            // Same options object, reused for prefetching on hover.
            onMouseEnter={() =>
              queryClient.prefetchQuery(postDetailOptions(post.id))
            }
          >
            {post.title}
          </li>
        ))}
      </ul>
    </div>
  )
}
