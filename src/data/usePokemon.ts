import type { Pokemon } from '../domain/pokemon';
import { cachedPokemon, fetchPokemon } from './pokemon';
import type { Result } from './result';
import { useCachedRequest } from './useCachedRequest';

/**
 * A Pokémon by its name or its number, from the cache if it is there when the view opens. Otherwise,
 * from the API. One that does not exist is not found, which is not an error.
 */
export function usePokemon(
  name: string,
): Result<Pokemon> | { status: 'notFound' } {
  const result = useCachedRequest<Pokemon | undefined>(
    () => cachedPokemon(name),
    (signal) => fetchPokemon(name, signal),
  );

  if (result.status !== 'success') return result;
  return result.data
    ? { status: 'success', data: result.data }
    : { status: 'notFound' };
}
