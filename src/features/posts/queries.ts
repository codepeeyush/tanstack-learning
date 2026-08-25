/**
 * src/features/posts/queries.ts
 *
 * THIS is the shape a real app uses: keys, queryOptions, and hooks live
 * together in one file per feature, and components import the hooks.
 *
 * See src/lessons/11-custom-hooks.tsx for the full explanation.
 */
import { useMutation, useQuery, useQueryClient, queryOptions } from '@tanstack/react-query'
import { createPost, fetchPost, fetchPosts } from '../../lib/api'
import { postKeys } from '../../lib/queryKeys'

// ─────────────────────────────────────────────── reusable options
//
// queryOptions() bundles key + fn + config into one typed object. Reuse it
// anywhere a query config is accepted: useQuery, prefetchQuery,
// ensureQueryData, useSuspenseQuery, getQueryData.

export function postListOptions() {
  return queryOptions({
    queryKey: postKeys.lists(),
    queryFn: fetchPosts,
    staleTime: 1000 * 30,
  })
}

export function postDetailOptions(id: number) {
  return queryOptions({
    queryKey: postKeys.detail(id),
    queryFn: () => fetchPost(id),
    staleTime: 1000 * 30,
  })
}

// ─────────────────────────────────────────────── hooks

export function usePosts() {
  return useQuery(postListOptions())
}

export function usePost(id: number) {
  return useQuery(postDetailOptions(id))
}

export function useCreatePost() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: createPost,
    onSuccess: (created) => {
      // Seed the detail cache so navigating to the new post is instant —
      // we already have the server's response, no need to fetch it again.
      queryClient.setQueryData(postDetailOptions(created.id).queryKey, created)
      return queryClient.invalidateQueries({ queryKey: postKeys.lists() })
    },
  })
}
