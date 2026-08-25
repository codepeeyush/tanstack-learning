import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { fetchAuthor, fetchAuthors } from '../lib/api'
import { authorKeys } from '../lib/queryKeys'

/**
 * LESSON 02 — The query key IS the dependency array
 *
 * This is the single most important idea in the library, and it is small:
 *
 *   A different queryKey is a different query.
 *
 * Change the key and Query does not "update" anything — it looks up a
 * different cache entry. If that entry exists, you get it instantly. If it
 * does not, it fetches. You never write "if id changed, refetch". The key
 * does that for you.
 *
 * If you have written `useEffect(() => { fetch(id) }, [id])`, the key array
 * is that dependency array. Same job, better semantics.
 *
 * ── RULES FOR KEYS ────────────────────────────────────────────────────────
 *
 * 1. Everything the queryFn depends on must be in the key. If your fetch
 *    uses `id`, `id` belongs in the key. No exceptions. This is the #1
 *    source of "why am I seeing stale/wrong data" bugs.
 *
 * 2. Keys must be serialisable and STABLE. Objects are fine — they are
 *    hashed deterministically, and key order does not matter:
 *      ['posts', { page: 1, tag: 'x' }]  ===  ['posts', { tag: 'x', page: 1 }]
 *    But never put a function, a class instance, or a fresh `new Date()`
 *    in a key — the hash changes every render and you refetch forever.
 *
 * 3. Go from generic to specific: ['posts'] -> ['posts','detail'] ->
 *    ['posts','detail',3]. Prefix matching is how invalidation targets
 *    groups of queries (lesson 07).
 *
 * ── TRY THIS ──────────────────────────────────────────────────────────────
 * 1. Click through the authors. First visit to each = a fetch (600ms).
 * 2. Click BACK to one you already visited. Instant — cache hit on that key.
 * 3. Watch Devtools: you accumulate one entry per author, not one shared one.
 * 4. Delete `selectedId` from the key below and click around. Now every
 *    author shows the first one you loaded. That is bug #1 in rule 1.
 */
export default function Lesson02() {
  const [selectedId, setSelectedId] = useState(1)

  const authorsQuery = useQuery({
    queryKey: authorKeys.lists(),
    queryFn: fetchAuthors,
  })

  const authorQuery = useQuery({
    // Remove `selectedId` here to see the bug this prevents.
    queryKey: authorKeys.detail(selectedId),
    queryFn: () => fetchAuthor(selectedId),
  })

  return (
    <div>
      <p className="muted">
        Each author gets its own cache entry. Revisiting one is instant.
      </p>

      <div className="row">
        {authorsQuery.data?.map((author) => (
          <button
            key={author.id}
            className={author.id === selectedId ? 'active' : ''}
            onClick={() => setSelectedId(author.id)}
          >
            {author.name}
          </button>
        ))}
      </div>

      <div className="panel">
        <code className="muted">
          queryKey: {JSON.stringify(authorKeys.detail(selectedId))}
        </code>
        {authorQuery.isPending ? (
          <p className="muted">Fetching author {selectedId}…</p>
        ) : authorQuery.isError ? (
          <p className="error">{authorQuery.error.message}</p>
        ) : (
          <>
            <h3>{authorQuery.data.name}</h3>
            <p className="muted">{authorQuery.data.email}</p>
          </>
        )}
      </div>
    </div>
  )
}
