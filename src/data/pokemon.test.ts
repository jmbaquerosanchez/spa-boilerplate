import { http, HttpResponse, type JsonBodyType } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import pikachu from '../test/pokeapi/pikachu.json' with { type: 'json' };
import { pokemonUrl } from '../test/handlers';
import { server } from '../test/server';
import { cachedPokemon, fetchPokemon } from './pokemon';

const { signal } = new AbortController();

test('turns the response of the API into the Pokémon, with its height in metres and its weight in kilograms', async () => {
  expect(await fetchPokemon('pikachu', signal)).toEqual({
    id: 25,
    name: 'pikachu',
    artworkUrl:
      'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/25.png',
    types: ['electric'],
    height: 0.4,
    weight: 6,
  });
});

test('keeps the order of the types, the main one first', async () => {
  const pokemon = await fetchPokemon('mr-mime', signal);

  expect(pokemon?.types).toEqual(['psychic', 'fairy']);
});

test('a Pokémon that does not exist has no data, and it is not an error', async () => {
  expect(await fetchPokemon('missingno', signal)).toBeUndefined();
});

test.for([
  ['id', { id: undefined }],
  ['name', { name: '' }],
  ['height', { height: 0 }],
  ['weight', { weight: 'heavy' }],
  ['types', { types: [] }],
  [
    'sprites.other.official-artwork.front_default',
    { sprites: { other: { 'official-artwork': { front_default: null } } } },
  ],
] as const)(
  'a Pokémon with a wrong %s is an error that says it',
  async ([field, wrong]) => {
    answerWith({ ...pikachu, ...wrong });

    await expect(fetchPokemon('pikachu', signal)).rejects.toThrow(
      `at ${field}`,
    );
  },
);

test('a response with an error status other than 404 is an error that says which one', async () => {
  server.use(
    http.get(pokemonUrl('pikachu'), () =>
      HttpResponse.json({}, { status: 503 }),
    ),
  );

  await expect(fetchPokemon('pikachu', signal)).rejects.toThrow('503');
});

describe('cache', () => {
  test('saves the Pokémon for 24 hours, counted from the request and not from the response', async () => {
    vi.setSystemTime('2026-12-17T12:00:00Z');
    server.use(
      http.get(pokemonUrl('pikachu'), () => {
        vi.setSystemTime('2026-12-17T12:00:30Z');
      }),
    );
    const pokemon = await fetchPokemon('pikachu', signal);

    vi.setSystemTime('2026-12-18T11:59:59Z');
    expect(cachedPokemon('pikachu')).toEqual(pokemon);

    vi.setSystemTime('2026-12-18T12:00:00Z');
    expect(cachedPokemon('pikachu')).toBeUndefined();
  });

  test('each Pokémon has its own entry', async () => {
    const first = await fetchPokemon('pikachu', signal);
    expect(cachedPokemon('mr-mime')).toBeUndefined();

    const second = await fetchPokemon('mr-mime', signal);

    expect(cachedPokemon('pikachu')).toEqual(first);
    expect(cachedPokemon('mr-mime')).toEqual(second);
  });

  test('one that does not exist is not saved', async () => {
    await fetchPokemon('missingno', signal);

    expect(localStorage).toHaveLength(0);
  });

  test('a saved Pokémon that is not valid does not count', async () => {
    const pokemon = await fetchPokemon('pikachu', signal);
    const key = 'spa-boilerplate:pokemon:pikachu';
    const entry = JSON.parse(localStorage.getItem(key) ?? '{}') as object;

    localStorage.setItem(
      key,
      JSON.stringify({ ...entry, data: { ...pokemon, types: [42] } }),
    );

    expect(cachedPokemon('pikachu')).toBeUndefined();
  });
});

function answerWith(body: unknown) {
  server.use(
    http.get(pokemonUrl('pikachu'), () =>
      HttpResponse.json(body as JsonBodyType),
    ),
  );
}
