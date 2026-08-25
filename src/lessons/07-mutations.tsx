import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createPost, deletePost, fetchPosts } from '../lib/api'
import { postKeys } from '../lib/queryKeys'

/**
 * LESSON 07 — useMutation and invalidation
 *
 * Queries READ. Mutations WRITE. The differences that matter:
 *
 *   - a mutation does not run on mount; you call `mutate()`
 *   - it has no cache key — there is nothing to cache
 *   - it does not retry by default (a failed POST may have landed anyway)
 *
 * ── mutate vs mutateAsync ─────────────────────────────────────────────────
 *
 *   mutate(vars)       — fire and forget. Errors land in `mutation.error`
 *                        and in onError. Nothing to catch. USE THIS.
 *
 *   mutateAsync(vars)  — returns a real Promise. If it rejects and you do
 *                        not catch it, you get an unhandled rejection. Only
 *                        reach for it when you must await (e.g. sequencing
 *                        several mutations), and always try/catch.
 *
 * ── THE CORE LOOP: invalidateQueries ──────────────────────────────────────
 *
 * You changed data on the server. Anything you cached about it might now be
 * wrong. Tell Query:
 *
 *   queryClient.invalidateQueries({ queryKey: postKeys.lists() })
 *
 * That marks matching queries stale AND refetches the ACTIVE ones immediately.
 * Inactive ones refetch next time they mount. You do not have to know which
 * components are on screen — that is the point.
 *
 * ── PREFIX MATCHING ───────────────────────────────────────────────────────
 * Keys match by prefix, which is why the factory in lib/queryKeys.ts is
 * shaped the way it is:
 *
 *   { queryKey: ['posts'] }                    -> every post query
 *   { queryKey: ['posts','list'] }             -> all list queries
 *   { queryKey: ['posts','detail',3] }         -> just post 3
 *   { queryKey: ['posts'], exact: true }       -> ONLY the literal ['posts']
 *
 * Default to invalidating BROADLY. An extra refetch is cheap; a stale screen
 * is a bug. Optimise later, once you can prove it matters.
 *
 * ── THE CALLBACKS ─────────────────────────────────────────────────────────
 *   onMutate    — before the request fires (used for optimistic updates)
 *   onSuccess   — it worked; invalidate here
 *   onError     — it failed; roll back / toast here
 *   onSettled   — either way; the safest place to invalidate
 *
 * Returning the promise from onSuccess/onSettled keeps `isPending` true until
 * the refetch finishes, so your button stays disabled until the UI is correct.
 *
 * ── TRY THIS ──────────────────────────────────────────────────────────────
 * 1. Add a post. Watch: mutation fires (600ms) -> invalidate -> list refetches
 *    (600ms). ~1.2s before it appears. That lag is what lesson 08 removes.
 * 2. `apiConfig.failureRate = 1` in the console, then add a post. See the
 *    error, then set it back to 0.
 * 3. Change the invalidate key to postKeys.detail(999) — nothing refetches
 *    and the list goes stale. That is what a wrong key costs you.
 */
export default function Lesson07() {
  const [title, setTitle] = useState('')
  const queryClient = useQueryClient()

  const postsQuery = useQuery({
    queryKey: postKeys.lists(),
    queryFn: fetchPosts,
  })

  const createMutation = useMutation({
    mutationFn: createPost,
    onSuccess: (created) => {
      console.log('[create] server returned', created)
      // Returning the promise keeps isPending true through the refetch,
      // so the button stays disabled until the list is actually correct.
      return queryClient.invalidateQueries({ queryKey: postKeys.lists() })
    },
    onError: (error) => console.error('[create] failed', error),
  })

  const deleteMutation = useMutation({
    mutationFn: deletePost,
    // onSettled runs on success AND error — the safest place to resync.
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: postKeys.lists() }),
  })

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    createMutation.mutate(
      { title, body: 'Written from lesson 07.', authorId: 1 },
      // Per-call callbacks. These run AFTER the ones on useMutation, and are
      // skipped if the component unmounts first — so put cache work in the
      // hook's callbacks and UI-only work (closing a modal, resetting a
      // form) here.
      { onSuccess: () => setTitle('') },
    )
  }

  return (
    <div>
      <form onSubmit={handleSubmit} className="row">
        <input
          placeholder="New post title…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit" disabled={createMutation.isPending}>
          {createMutation.isPending ? 'Saving…' : 'Add post'}
        </button>
      </form>

      {createMutation.isError && (
        <p className="error">{createMutation.error.message}</p>
      )}

      <p className="muted">
        Notice the delay: mutation (600ms) then refetch (600ms). Lesson 08
        makes this feel instant.
      </p>

      <ul className="list">
        {postsQuery.isPending && <li className="muted">Loading…</li>}
        {postsQuery.data?.slice(0, 6).map((post) => (
          <li key={post.id} className="row-between">
            <span>{post.title}</span>
            <button
              onClick={() => deleteMutation.mutate(post.id)}
              disabled={deleteMutation.isPending}
            >
              Delete
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
