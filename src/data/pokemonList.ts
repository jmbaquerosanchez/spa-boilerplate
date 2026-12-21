import * as v from 'valibot';
import {
  listLength,
  type PokemonList,
  type PokemonSummary,
} from '../domain/pokemon';
import { askApi, validate, validItems } from './api';
import { readFromCache, saveToCache } from './cache';

/** The URL of a Pokémon ends in its number: `…/pokemon/25/`. */
const numberAtTheEnd = /\/(\d+)\/$/;

/** The list only gives the name of each one and its URL. */
const EntrySchema = v.object({
  name: v.pipe(v.string(), v.nonEmpty()),
  url: v.pipe(v.string(), v.url(), v.regex(numberAtTheEnd)),
});

const ResponseSchema = v.object({ results: v.array(v.unknown()) });

/** Where the small images are, by number, since the list does not give them. */
const spritesUrl =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

const cacheKey = 'pokemonList';

const PokemonListSchema: v.GenericSchema<unknown, PokemonList> = v.array(
  v.object({ id: v.number(), name: v.string(), spriteUrl: v.string() }),
);

export function cachedPokemonList() {
  return readFromCache(cacheKey, PokemonListSchema);
}

/**
 * Asks the API for the list and saves it in the cache. The Pokémon that are not valid are logged and
 * left out.
 */
export async function fetchPokemonList(
  signal: AbortSignal,
): Promise<PokemonList> {
  const requestedAt = Date.now();
  const response = await askApi(`/pokemon?limit=${String(listLength)}`, signal);
  const { results } = validate(ResponseSchema, response, 'The list');

  const list = validItems(
    EntrySchema,
    results,
    (position) => `Pokémon ${String(position)} of the list`,
  ).map(toSummary);
  if (list.length === 0) {
    throw new Error('None of the Pokémon of the list is valid');
  }
  saveToCache(cacheKey, list, requestedAt);
  return list;
}

function toSummary({
  name,
  url,
}: v.InferOutput<typeof EntrySchema>): PokemonSummary {
  const id = Number(numberAtTheEnd.exec(url)?.[1]);
  return { id, name, spriteUrl: `${spritesUrl}/${String(id)}.png` };
}
