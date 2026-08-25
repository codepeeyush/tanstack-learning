# TanStack Query — a learning playground

A hands-on course for TanStack Query v5. Eleven lessons, each a single file
with a long comment at the top explaining the concept and a **TRY THIS** list
of experiments to run.

There is no tutorial to follow elsewhere — the lesson files *are* the material.

```bash
npm run dev
```

## The one rule

**Keep the Devtools panel open.** Bottom-left flower button.

You do not learn this library by reading about caching. You learn it by
watching cache entries move between `fresh` → `stale` → `fetching` →
`inactive` while you click around. Everything in this project is arranged so
that panel tells you the story.

## The lessons

| # | Lesson | The idea |
|---|---|---|
| 01 | `useQuery` basics | `queryKey` + `queryFn`, and why `status` and `fetchStatus` are separate |
| 02 | Query keys | The key IS the dependency array |
| 03 | `staleTime` vs `gcTime` | Freshness and memory are different questions |
| 04 | `enabled` & dependent queries | Gating, chaining, debouncing user input |
| 05 | `select` & derived data | Transform on read; never copy cache into `useState` |
| 06 | Pagination | `keepPreviousData` and prefetch-on-hover |
| 07 | Mutations | `useMutation` and the invalidation loop |
| 08 | Optimistic updates | Cancel → snapshot → write → roll back |
| 09 | Infinite queries | Pages, cursors, and the refetch trap |
| 10 | Errors & retries | Backoff, throwing correctly, keeping stale data on screen |
| 11 | Custom hooks | `queryOptions` and how you actually structure a real app |

Do them in order. 01–03 are the foundation; if those three click, the rest is
detail.

## Project layout

```
src/
  main.tsx                     QueryClientProvider + Devtools
  App.tsx                      lesson picker (no router — that's a later topic)
  lib/
    api.ts                     fake in-memory server, ~600ms latency
    queryClient.ts             every default spelled out and commented
    queryKeys.ts               the query key factory pattern
  features/posts/
    queries.ts                 queryOptions + hooks (the lesson 11 pattern)
  lessons/
    01-*.tsx … 11-*.tsx        one concept each
```

## The fake API

`src/lib/api.ts` is a pretend backend. It's async, slow on purpose, and can
be made to fail. Two knobs are exposed on `window` for use in the browser
console:

```js
apiConfig.latencyMs = 2000   // make races visible
apiConfig.failureRate = 1    // 1 = every request fails, 0 = healthy
```

Several lessons ask you to use these. **Set `failureRate` back to `0` when
you're done** — it's global and will break the other lessons.

Data lives in memory. Refresh the page to reset it.

## Mental model, in one box

> Server state is not client state. It lives on someone else's machine, it
> goes stale without telling you, and it's shared across your whole app.

Once you adopt Query you delete: loading booleans, error booleans, "did I
already fetch this?" flags, manual caching, refetch-on-focus logic, and most
of your global store.

The corollary that trips up nearly everyone: **do not copy query data into
`useState`.** The cache is your state. (Lesson 05.)

## Where to go after lesson 11

1. **Suspense** — `useSuspenseQuery` + error boundaries; `data` is never undefined
2. **SSR / hydration** — `dehydrate` / `HydrationBoundary`, needed for Next.js
3. **`persistQueryClient`** — cache to localStorage so reloads start warm
4. **TanStack Router** — its loaders take the same `queryOptions` objects from lesson 11

## Reading

- [TanStack Query docs](https://tanstack.com/query/latest/docs) — the Guides section, top to bottom
- [TkDodo's blog](https://tkdodo.eu/blog/practical-react-query) — a Query maintainer; the best writing on the library

Be careful with video tutorials: many still show v4 names. In v5 `isLoading`
became `isPending`, `cacheTime` became `gcTime`, and `keepPreviousData: true`
became `placeholderData: keepPreviousData`.
