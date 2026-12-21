import { renderHook, waitFor } from '@testing-library/react';
import { delay, http } from 'msw';
import { expect, test, vi } from 'vitest';
import { pokemonListRequest } from '../test/handlers';
import { server } from '../test/server';
import { usePokemonList } from './usePokemonList';

test('leaving before the response arrives cancels the request, without logging an error', async () => {
  let request: Request | undefined;
  server.use(
    http.get(pokemonListRequest, async (info) => {
      request = info.request;
      await delay('infinite');
    }),
  );
  const { result, unmount } = renderHook(() => usePokemonList());
  await waitFor(() => {
    expect(request).toBeDefined();
  });

  unmount();

  expect(request?.signal.aborted).toBe(true);
  // The rejection of the request arrives later. If it was logged, the console guard fails the test.
  await new Promise((resolve) => setTimeout(resolve));
  expect(result.current).toEqual({ status: 'loading' });
});

test('with the list in the cache, not even the first render is loading', async () => {
  const firstVisit = renderHook(() => usePokemonList());
  await waitFor(() => {
    expect(firstVisit.result.current.status).toBe('success');
  });
  firstVisit.unmount();

  const statuses: string[] = [];
  renderHook(() => {
    statuses.push(usePokemonList().status);
  });

  expect(statuses).not.toContain('loading');
});

test('a view that stays open keeps its list when it expires', async () => {
  const request = vi.spyOn(globalThis, 'fetch');
  vi.setSystemTime('2026-12-17T12:00:00Z');
  const { result, rerender } = renderHook(() => usePokemonList());
  await waitFor(() => {
    expect(result.current.status).toBe('success');
  });
  const shown = result.current;

  vi.setSystemTime('2026-12-18T12:00:00Z');
  rerender();

  expect(result.current).toBe(shown);
  expect(request).toHaveBeenCalledOnce();
});
