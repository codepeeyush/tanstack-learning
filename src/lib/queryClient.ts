import { QueryClient } from '@tanstack/react-query'

/**
 * THE QUERY CLIENT
 *
 * One per app. It owns the cache. Everything else is a view onto it.
 *
 * The defaults below are deliberately LEFT AT THEIR DEFAULT VALUES, spelled
 * out explicitly so you can see them and change them. Change one, watch the
 * Devtools panel, change it back. That is the fastest way to learn this API.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      /**
       * staleTime — how long data is considered FRESH.
       *
       * Fresh data is never refetched. Stale data is refetched on the next
       * trigger (mount / window focus / reconnect).
       *
       * Default is 0: data is stale the instant it arrives. That is why a
       * new Query app appears to "refetch constantly" — it is working as
       * designed, you just haven't told it how long the data is good for.
       *
       * Try: 1000 * 30, then tab away and back. No refetch.
       */
      staleTime: 0,

      /**
       * gcTime — how long an UNUSED cache entry stays in memory.
       *
       * "Unused" means zero components are subscribed to it. After gcTime
       * with no observers, the entry is garbage collected.
       *
       * This is NOT the same as staleTime. Stale data is still served
       * instantly from cache while a background refetch happens; collected
       * data is gone and produces a real loading state.
       *
       * (Called cacheTime before v5.)
       */
      gcTime: 1000 * 60 * 5,

      /** Refetch stale queries when a component mounts. */
      refetchOnMount: true,

      /** Refetch stale queries when the browser tab regains focus. */
      refetchOnWindowFocus: true,

      /** Refetch stale queries when the network comes back. */
      refetchOnReconnect: true,

      /**
       * How many times to retry a failed query. Default is 3 with
       * exponential backoff. Set to 0 while learning error states or you
       * will wait ~7 seconds to see an error.
       */
      retry: 1,
    },
    mutations: {
      /** Mutations do not retry by default — a failed POST may have landed. */
      retry: 0,
    },
  },
})
