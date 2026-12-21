import { cachedPokemonList, fetchPokemonList } from './pokemonList';
import { useCachedRequest } from './useCachedRequest';

/** The list, from the cache if it is there when the view opens. Otherwise, from the API. */
export function usePokemonList() {
  return useCachedRequest(cachedPokemonList, fetchPokemonList);
}
