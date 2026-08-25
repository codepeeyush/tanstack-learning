/**
 * QUERY KEY FACTORY
 *
 * A query key is just a serialisable array. React Query hashes it and uses it
 * as the cache address. Two components using the same key share one cache
 * entry and one request.
 *
 * The problem: if you scatter `['posts', 'detail', id]` across 20 files, you
 * will eventually typo one and spend an hour wondering why invalidation did
 * nothing. So define them all in one place.
 *
 * The hierarchy matters. Keys are matched by PREFIX:
 *
 *   invalidateQueries({ queryKey: postKeys.all })      -> every post query
 *   invalidateQueries({ queryKey: postKeys.lists() })  -> only lists
 *   invalidateQueries({ queryKey: postKeys.detail(3) })-> only post 3
 *
 * That is why each level builds on the one above it.
 */

export const postKeys = {
  all: ['posts'] as const,

  lists: () => [...postKeys.all, 'list'] as const,
  list: (filters: { page?: number } = {}) =>
    [...postKeys.lists(), filters] as const,

  details: () => [...postKeys.all, 'detail'] as const,
  detail: (id: number) => [...postKeys.details(), id] as const,

  search: (term: string) => [...postKeys.all, 'search', term] as const,

  infinite: () => [...postKeys.all, 'infinite'] as const,
}

export const authorKeys = {
  all: ['authors'] as const,
  lists: () => [...authorKeys.all, 'list'] as const,
  details: () => [...authorKeys.all, 'detail'] as const,
  detail: (id: number) => [...authorKeys.details(), id] as const,
}
