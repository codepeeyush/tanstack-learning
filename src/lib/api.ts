/**
 * A fake "server" that lives in memory.
 *
 * Everything here pretends to be a real backend: it is async, it is slow,
 * and it sometimes fails. That is the whole point — React Query only makes
 * sense when the data lives somewhere you do not control.
 *
 * You should not need to edit this file while learning. Just know:
 *   - every call takes ~600ms
 *   - `failureRate` lets you make calls fail on purpose
 *   - the data survives until you refresh the page
 */

export type Post = {
  id: number
  title: string
  body: string
  authorId: number
}

export type Author = {
  id: number
  name: string
  email: string
}

// ---------------------------------------------------------------- fake db

const TITLES = [
  'On Analytical Engines',
  'Thinking Machines',
  'Debugging the First Bug',
  'Notes on Recursion',
  'A Theory of Caches',
  'Why Servers Lie',
  'The Cost of Staleness',
]

const BODIES = [
  'It concerns state that lives on another machine.',
  'The cache is the interesting part, not the fetch.',
  'Invalidation is the hard problem, as always.',
  'Freshness is a decision, not a fact.',
  'Every render is a question about the cache.',
]

const authors: Author[] = [
  { id: 1, name: 'Ada Lovelace', email: 'ada@example.com' },
  { id: 2, name: 'Alan Turing', email: 'alan@example.com' },
  { id: 3, name: 'Grace Hopper', email: 'grace@example.com' },
]

let posts: Post[] = Array.from({ length: 43 }, (_, i) => ({
  id: i + 1,
  title: `Post #${i + 1}: ${TITLES[i % TITLES.length]}`,
  body: `This is the body of post number ${i + 1}. ${BODIES[i % BODIES.length]}`,
  authorId: (i % 3) + 1,
}))

let nextPostId = posts.length + 1

// ------------------------------------------------------------- knobs

/** Set to e.g. 0.5 in the console to make half of all requests fail. */
export const config = {
  latencyMs: 600,
  failureRate: 0,
}

// expose for playing in devtools console
;(globalThis as unknown as { apiConfig: typeof config }).apiConfig = config

// ------------------------------------------------------------- helpers

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function fake<T>(value: T | (() => T)): Promise<T> {
  await sleep(config.latencyMs)
  if (Math.random() < config.failureRate) {
    throw new Error('Network error (simulated). Lower apiConfig.failureRate to stop this.')
  }
  return typeof value === 'function' ? (value as () => T)() : value
}

// ------------------------------------------------------------- endpoints

export async function fetchPosts(): Promise<Post[]> {
  return fake(() => [...posts])
}

export async function fetchPostsPage(
  page: number,
  perPage = 5,
): Promise<{ items: Post[]; page: number; totalPages: number; hasMore: boolean }> {
  return fake(() => {
    const start = (page - 1) * perPage
    const items = posts.slice(start, start + perPage)
    const totalPages = Math.ceil(posts.length / perPage)
    return { items, page, totalPages, hasMore: page < totalPages }
  })
}

export async function fetchPost(id: number): Promise<Post> {
  return fake(() => {
    const found = posts.find((p) => p.id === id)
    if (!found) throw new Error(`No post with id ${id}`)
    return { ...found }
  })
}

export async function fetchAuthor(id: number): Promise<Author> {
  return fake(() => {
    const found = authors.find((a) => a.id === id)
    if (!found) throw new Error(`No author with id ${id}`)
    return { ...found }
  })
}

export async function fetchAuthors(): Promise<Author[]> {
  return fake(() => [...authors])
}

export async function searchPosts(term: string): Promise<Post[]> {
  return fake(() => {
    if (!term.trim()) return []
    const lower = term.toLowerCase()
    return posts.filter(
      (p) =>
        p.title.toLowerCase().includes(lower) ||
        p.body.toLowerCase().includes(lower),
    )
  })
}

export async function createPost(input: {
  title: string
  body: string
  authorId: number
}): Promise<Post> {
  return fake(() => {
    const created: Post = { id: nextPostId++, ...input }
    posts = [created, ...posts]
    return created
  })
}

export async function updatePost(input: {
  id: number
  title?: string
  body?: string
}): Promise<Post> {
  return fake(() => {
    const index = posts.findIndex((p) => p.id === input.id)
    if (index === -1) throw new Error(`No post with id ${input.id}`)
    const updated = { ...posts[index], ...input }
    posts = posts.map((p) => (p.id === input.id ? updated : p))
    return updated
  })
}

export async function deletePost(id: number): Promise<{ id: number }> {
  return fake(() => {
    posts = posts.filter((p) => p.id !== id)
    return { id }
  })
}
