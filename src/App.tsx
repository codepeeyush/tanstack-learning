import { useState, lazy, Suspense } from 'react'

/**
 * The shell. There is no routing here on purpose — TanStack Router is a
 * separate thing to learn later, and adding it now would put two unfamiliar
 * libraries in your way at once.
 *
 * Each lesson is lazy-loaded so switching tabs genuinely unmounts the
 * previous one. That matters: unmounting is how you observe gcTime and
 * refetch-on-mount in the Devtools panel.
 */

const LESSONS = [
  {
    id: '01',
    file: '01-useQuery.tsx',
    title: 'useQuery basics',
    blurb: 'queryKey, queryFn, and the status fields',
    load: () => import('./lessons/01-useQuery'),
  },
  {
    id: '02',
    file: '02-query-keys.tsx',
    title: 'Query keys',
    blurb: 'The key is the dependency array',
    load: () => import('./lessons/02-query-keys'),
  },
  {
    id: '03',
    file: '03-stale-vs-gc.tsx',
    title: 'staleTime vs gcTime',
    blurb: 'Freshness and memory are different questions',
    load: () => import('./lessons/03-stale-vs-gc'),
  },
  {
    id: '04',
    file: '04-dependent-and-enabled.tsx',
    title: 'enabled & dependent',
    blurb: 'Gating queries, chaining them, debouncing input',
    load: () => import('./lessons/04-dependent-and-enabled'),
  },
  {
    id: '05',
    file: '05-select-and-derived.tsx',
    title: 'select & derived data',
    blurb: 'Transform without copying into state',
    load: () => import('./lessons/05-select-and-derived'),
  },
  {
    id: '06',
    file: '06-pagination.tsx',
    title: 'Pagination',
    blurb: 'keepPreviousData and prefetching',
    load: () => import('./lessons/06-pagination'),
  },
  {
    id: '07',
    file: '07-mutations.tsx',
    title: 'Mutations',
    blurb: 'useMutation and invalidateQueries',
    load: () => import('./lessons/07-mutations'),
  },
  {
    id: '08',
    file: '08-optimistic-updates.tsx',
    title: 'Optimistic updates',
    blurb: 'Cancel, snapshot, write, roll back',
    load: () => import('./lessons/08-optimistic-updates'),
  },
  {
    id: '09',
    file: '09-infinite-query.tsx',
    title: 'Infinite queries',
    blurb: 'Load more, pages, cursors',
    load: () => import('./lessons/09-infinite-query'),
  },
  {
    id: '10',
    file: '10-errors-and-retries.tsx',
    title: 'Errors & retries',
    blurb: 'Backoff, throwing correctly, keeping stale data',
    load: () => import('./lessons/10-errors-and-retries'),
  },
  {
    id: '11',
    file: '11-custom-hooks.tsx',
    title: 'Custom hooks',
    blurb: 'queryOptions and how you actually ship this',
    load: () => import('./lessons/11-custom-hooks'),
  },
] as const

const views = Object.fromEntries(
  LESSONS.map((lesson) => [lesson.id, lazy(lesson.load)]),
)

export default function App() {
  const [activeId, setActiveId] = useState<string>(LESSONS[0].id)
  const active = LESSONS.find((l) => l.id === activeId)!
  const View = views[activeId]

  return (
    <div className="app">
      <aside className="sidebar">
        <header>
          <h1>TanStack Query</h1>
          <p className="muted">
            Open the Devtools (bottom-left) and keep them open.
          </p>
        </header>

        <nav>
          {LESSONS.map((lesson) => (
            <button
              key={lesson.id}
              className={lesson.id === activeId ? 'nav-item active' : 'nav-item'}
              onClick={() => setActiveId(lesson.id)}
            >
              <span className="nav-num">{lesson.id}</span>
              <span>
                <strong>{lesson.title}</strong>
                <small className="muted">{lesson.blurb}</small>
              </span>
            </button>
          ))}
        </nav>

        <footer className="muted">
          <p>
            Every lesson file opens with a long comment. Read it first, run the
            "TRY THIS" steps, then edit the code.
          </p>
          <p>
            Console knobs: <code>apiConfig.latencyMs</code>,{' '}
            <code>apiConfig.failureRate</code>
          </p>
        </footer>
      </aside>

      <main className="content">
        <div className="content-head">
          <h2>
            {active.id}. {active.title}
          </h2>
          <p className="muted">src/lessons/{active.file}</p>
        </div>

        <Suspense fallback={<p className="muted">Loading lesson…</p>}>
          <View />
        </Suspense>
      </main>
    </div>
  )
}
