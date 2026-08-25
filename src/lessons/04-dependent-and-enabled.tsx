import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchPost, fetchAuthor, searchPosts } from '../lib/api'
import { postKeys, authorKeys } from '../lib/queryKeys'

/**
 * LESSON 04 — `enabled`, dependent queries, and debouncing
 *
 * `enabled: false` means "do not run this query yet". Its status stays
 * 'pending' with fetchStatus 'idle' — which is exactly why v5 split those
 * two fields. A disabled query is not loading; it simply has not started.
 *
 * (Older tutorials check `isLoading` here and render a spinner forever.
 * Use `isPending && isFetching`, or just `isLoading`, which means that.)
 *
 * Two common uses:
 *
 * 1. DEPENDENT QUERIES — query B needs a value from query A.
 *      const post   = useQuery({ queryKey: ..., queryFn: ... })
 *      const author = useQuery({
 *        queryKey: authorKeys.detail(post.data?.authorId!),
 *        queryFn:  () => fetchAuthor(post.data!.authorId),
 *        enabled:  post.data !== undefined,   // <- the gate
 *      })
 *    This serialises requests (A then B), so use it only when B genuinely
 *    cannot be built without A. If your API can return both at once, do that.
 *
 * 2. USER INPUT — don't fire until there is something to fire on.
 *      enabled: term.length > 2
 *
 * ── DEBOUNCING ────────────────────────────────────────────────────────────
 * Query does not debounce for you. Put the DEBOUNCED value in the key, not
 * the raw input value — otherwise every keystroke is a new key and a new
 * request. (The old requests get cancelled/ignored, but you still send them.)
 *
 * ── TRY THIS ──────────────────────────────────────────────────────────────
 * 1. Type one or two characters. Nothing fires — enabled is false.
 * 2. Type three. Watch the 400ms pause before the request.
 * 3. Swap `debounced` for `term` in the key and queryFn. Now watch the
 *    network tab spray a request per keystroke.
 * 4. Search the same term twice — the second time is instant (cached key).
 */
export default function Lesson04() {
  return (
    <div>
      <section>
        <h3>1. Dependent queries</h3>
        <DependentExample />
      </section>
      <section>
        <h3>2. Debounced search</h3>
        <SearchExample />
      </section>
    </div>
  )
}

function DependentExample() {
  const [postId, setPostId] = useState(1)

  const postQuery = useQuery({
    queryKey: postKeys.detail(postId),
    queryFn: () => fetchPost(postId),
  })

  const authorId = postQuery.data?.authorId

  const authorQuery = useQuery({
    // `authorId!` is safe because `enabled` guarantees the queryFn only runs
    // when authorId is defined. The key is only *computed* early.
    queryKey: authorKeys.detail(authorId!),
    queryFn: () => fetchAuthor(authorId!),
    enabled: authorId !== undefined,
  })

  return (
    <div className="panel">
      <div className="row">
        <label>
          Post id
          <input
            type="number"
            min={1}
            max={43}
            value={postId}
            onChange={(e) => setPostId(Number(e.target.value))}
          />
        </label>
      </div>

      <p className="muted">
        Two requests, one after the other: post first, then its author. Total
        ~1.2s. Notice the author query sits at fetchStatus <code>idle</code>{' '}
        until the post resolves.
      </p>

      <p>
        <strong>Post:</strong>{' '}
        {postQuery.isPending ? 'loading…' : postQuery.data?.title}
      </p>
      <p>
        <strong>Author:</strong>{' '}
        {authorId === undefined
          ? 'waiting for the post…'
          : authorQuery.isPending
            ? 'loading…'
            : authorQuery.data?.name}
      </p>
    </div>
  )
}

function SearchExample() {
  const [term, setTerm] = useState('')
  const debounced = useDebounced(term, 400)

  const query = useQuery({
    queryKey: postKeys.search(debounced),
    queryFn: () => searchPosts(debounced),
    enabled: debounced.length > 2,
  })

  return (
    <div className="panel">
      <input
        placeholder="Search posts (3+ characters)…"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
      />

      <p className="muted">
        typing: <code>{term || '—'}</code> · searching:{' '}
        <code>{debounced || '—'}</code> ·{' '}
        {query.fetchStatus === 'fetching' ? 'fetching' : 'idle'}
      </p>

      {debounced.length <= 2 ? (
        <p className="muted">Query is disabled. No request has been sent.</p>
      ) : query.isPending ? (
        <p className="muted">Searching…</p>
      ) : (
        <ul className="list">
          {query.data?.length === 0 && <li className="muted">No matches.</li>}
          {query.data?.slice(0, 5).map((p) => <li key={p.id}>{p.title}</li>)}
        </ul>
      )}
    </div>
  )
}

/** Plain React — nothing to do with Query. Delays a value by `ms`. */
function useDebounced<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(id)
  }, [value, ms])

  return debounced
}
