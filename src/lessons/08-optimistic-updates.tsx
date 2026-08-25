import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { createPost, deletePost, fetchPosts, type Post } from '../lib/api'
import { postKeys } from '../lib/queryKeys'

/**
 * LESSON 08 — Optimistic updates
 *
 * Lesson 07 took ~1.2s to show a new post: 600ms to save, 600ms to refetch.
 * Optimistic updates assume success and write to the cache IMMEDIATELY, then
 * roll back if the server disagrees. The UI responds in 0ms.
 *
 * ── THE FOUR-STEP DANCE ───────────────────────────────────────────────────
 *
 * onMutate(variables):
 *   1. CANCEL in-flight refetches for this key. An older request that lands
 *      after your optimistic write would overwrite it. This step is not
 *      optional and it is the one people skip.
 *   2. SNAPSHOT the current cache value — this is your undo buffer.
 *   3. WRITE the optimistic value with setQueryData.
 *   4. RETURN the snapshot. It becomes `context` in onError/onSettled.
 *
 * onError(err, variables, context):
 *   Restore the snapshot. The UI rewinds.
 *
 * onSettled():
 *   Invalidate. Whether it worked or not, resync with the server — your
 *   optimistic guess was never authoritative (ids, timestamps, computed
 *   fields all come from the server).
 *
 * ── setQueryData ──────────────────────────────────────────────────────────
 * Writes directly into the cache. The updater MUST be immutable — return a
 * new array/object. Mutating the cached value in place will not re-render.
 *
 *   queryClient.setQueryData(key, (old) => [...old, newItem])
 *
 * Return `undefined` from the updater to leave the entry untouched, and
 * always handle `old === undefined` (the entry may not exist yet).
 *
 * ── WHEN NOT TO BOTHER ────────────────────────────────────────────────────
 * Optimistic updates are code you have to maintain and a rollback path you
 * have to get right. Use them for high-frequency, low-stakes, high-confidence
 * actions: likes, toggles, reordering, adding a todo. Do NOT use them for
 * payments, or anything where showing a success that later evaporates is
 * worse than waiting 600ms.
 *
 * ── TRY THIS ──────────────────────────────────────────────────────────────
 * 1. Add a post. It appears INSTANTLY, greyed. Watch it settle into a real
 *    row when the server responds.
 * 2. Run `apiConfig.failureRate = 1` in the console, then add another.
 *    It appears, then vanishes — that is your rollback firing. Set it to 0.
 * 3. Delete a row. Gone immediately.
 * 4. Comment out the `cancelQueries` line, set apiConfig.latencyMs = 2000,
 *    then click Refetch and immediately add a post. Watch the stale refetch
 *    land and eat your optimistic row. That is why step 1 exists.
 */
export default function Lesson08() {
  const [title, setTitle] = useState('')
  const queryClient = useQueryClient()

  const postsQuery = useQuery({
    queryKey: postKeys.lists(),
    queryFn: fetchPosts,
  })

  const createMutation = useMutation({
    mutationFn: createPost,

    onMutate: async (newPost) => {
      // 1. Cancel — stop any in-flight refetch from clobbering our write.
      await queryClient.cancelQueries({ queryKey: postKeys.lists() })

      // 2. Snapshot — our undo buffer.
      const previous = queryClient.getQueryData<Post[]>(postKeys.lists())

      // 3. Write optimistically. Negative id marks it as not-yet-real so we
      //    can style it and give React a stable key.
      const optimistic: Post = { id: -Date.now(), ...newPost }
      queryClient.setQueryData<Post[]>(postKeys.lists(), (old) =>
        old ? [optimistic, ...old] : [optimistic],
      )

      // 4. Hand the snapshot to onError as `context`.
      return { previous }
    },

    onError: (_error, _newPost, context) => {
      // Rewind.
      if (context?.previous) {
        queryClient.setQueryData(postKeys.lists(), context.previous)
      }
    },

    onSettled: () => {
      // Always resync — the server is the source of truth.
      queryClient.invalidateQueries({ queryKey: postKeys.lists() })
    },
  })

  const deleteMutation = useMutation({
    mutationFn: deletePost,
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: postKeys.lists() })
      const previous = queryClient.getQueryData<Post[]>(postKeys.lists())
      queryClient.setQueryData<Post[]>(postKeys.lists(), (old) =>
        old?.filter((p) => p.id !== id),
      )
      return { previous }
    },
    onError: (_e, _id, context) => {
      if (context?.previous) {
        queryClient.setQueryData(postKeys.lists(), context.previous)
      }
    },
    onSettled: () =>
      queryClient.invalidateQueries({ queryKey: postKeys.lists() }),
  })

  return (
    <div>
      <form
        className="row"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim()) return
          createMutation.mutate({ title, body: 'Optimistic.', authorId: 2 })
          setTitle('') // clear immediately — we are being optimistic
        }}
      >
        <input
          placeholder="New post title…"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit">Add optimistically</button>
      </form>

      <p className="muted">
        Rows with a negative id are optimistic — not yet confirmed by the
        server. Set <code>apiConfig.failureRate = 1</code> in the console to
        watch the rollback.
      </p>

      <ul className="list">
        {postsQuery.data?.slice(0, 6).map((post) => {
          const isOptimistic = post.id < 0
          return (
            <li
              key={post.id}
              className="row-between"
              style={{ opacity: isOptimistic ? 0.5 : 1 }}
            >
              <span>
                {post.title} {isOptimistic && <em className="muted">(saving…)</em>}
              </span>
              <button
                onClick={() => deleteMutation.mutate(post.id)}
                disabled={isOptimistic}
              >
                Delete
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
