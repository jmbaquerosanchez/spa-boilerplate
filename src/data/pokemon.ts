import * as v from 'valibot';
import type { Pokemon } from '../domain/pokemon';
import { decimetresToMetres, hectogramsToKilograms } from '../domain/units';
import { ApiError, askApi, validate } from './api';
import { readFromCache, saveToCache } from './cache';

const TextSchema = v.pipe(v.string(), v.nonEmpty());
const PositiveIntegerSchema = v.pipe(v.number(), v.integer(), v.minValue(1));

const ResponseSchema = v.object({
  id: PositiveIntegerSchema,
  name: TextSchema,
  height: PositiveIntegerSchema,
  weight: PositiveIntegerSchema,
  types: v.pipe(
    v.array(v.object({ type: v.object({ name: TextSchema }) })),
    v.nonEmpty(),
  ),
  sprites: v.object({
    other: v.object({
      'official-artwork': v.object({
        front_default: v.pipe(v.string(), v.url()),
      }),
    }),
  }),
});

const SavedPokemonSchema: v.GenericSchema<unknown, Pokemon> = v.object({
  id: v.number(),
  name: v.string(),
  artworkUrl: v.string(),
  types: v.array(v.string()),
  height: v.number(),
  weight: v.number(),
});

export function cachedPokemon(name: string) {
  return readFromCache(cacheKey(name), SavedPokemonSchema);
}

/**
 * Asks the API for a Pokémon, by its name or its number, and saves it in the cache. Without one, it
 * does not exist.
 */
export async function fetchPokemon(
  name: string,
  signal: AbortSignal,
): Promise<Pokemon | undefined> {
  const requestedAt = Date.now();
  let response: unknown;
  try {
    response = await askApi(`/pokemon/${encodeURIComponent(name)}`, signal);
  } catch (error) {
    // The API answers with a 404 to a Pokémon that does not exist: it is not found, not an error.
    if (error instanceof ApiError && error.status === 404) return undefined;
    throw error;
  }

  const pokemon = toPokemon(
    validate(ResponseSchema, response, `Pokémon ${name}`),
  );
  saveToCache(cacheKey(name), pokemon, requestedAt);
  return pokemon;
}

function cacheKey(name: string) {
  return `pokemon:${name}`;
}

function toPokemon(response: v.InferOutput<typeof ResponseSchema>): Pokemon {
  return {
    id: response.id,
    name: response.name,
    artworkUrl: response.sprites.other['official-artwork'].front_default,
    types: response.types.map(({ type }) => type.name),
    height: decimetresToMetres(response.height),
    weight: hectogramsToKilograms(response.weight),
  };
}
