import { http, HttpResponse, type JsonBodyType } from 'msw';
import { expect, test, vi } from 'vitest';
import pokemonList from '../test/pokeapi/pokemonList.json' with { type: 'json' };
import { pokemonListRequest } from '../test/handlers';
import { server } from '../test/server';
import { cachedPokemonList, fetchPokemonList } from './pokemonList';

const { signal } = new AbortController();
const [bulbasaur, ivysaur] = pokemonList.results;

test('turns the response of the API into the Pokémon, in the same order, each one with its sprite', async () => {
  const list = await fetchPokemonList(signal);

  expect(list).toHaveLength(151);
  expect(list[0]).toEqual({
    id: 1,
    name: 'bulbasaur',
    spriteUrl:
      'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/1.png',
  });
  expect(list[150]).toMatchObject({ id: 151, name: 'mew' });
});

test('asks for the first 151 at the address the app was built with', async () => {
  vi.stubEnv('VITE_API_URL', 'https://example.com/api');
  server.use(
    http.get('https://example.com/api/pokemon', ({ request }) =>
      new URL(request.url).searchParams.get('limit') === '151'
        ? HttpResponse.json({ results: [ivysaur] })
        : undefined,
    ),
  );

  const list = await fetchPokemonList(signal);

  expect(list.map(({ name }) => name)).toEqual(['ivysaur']);
});

test.for([
  ['name', { name: '' }],
  ['url', { url: 'bulbasaur' }],
  ['url', { url: 'https://pokeapi.co/api/v2/pokemon/bulbasaur/' }],
] as const)(
  'a Pokémon with a wrong %s is discarded and logged, and the others are kept',
  async ([field, wrong]) => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    answerWith({ results: [{ ...bulbasaur, ...wrong }, ivysaur] });

    const list = await fetchPokemonList(signal);

    expect(list.map(({ name }) => name)).toEqual(['ivysaur']);
    expect(logged).toHaveBeenCalledOnce();
    const [error] = logged.mock.lastCall as [Error];
    expect(error.message).toContain(`at ${field}`);
  },
);

test('a response without the list is an error that says which field is wrong', async () => {
  answerWith({ count: 151 });

  await expect(fetchPokemonList(signal)).rejects.toThrow('at results');
});

test('a list without a single valid Pokémon is an error', async () => {
  const logged = vi.spyOn(console, 'error').mockReturnValue();
  answerWith({ results: [{ ...bulbasaur, name: '' }] });

  await expect(fetchPokemonList(signal)).rejects.toThrow(
    'None of the Pokémon of the list is valid',
  );
  expect(logged).toHaveBeenCalledOnce();
});

test.for([503, 404])(
  'a response with the status %i is an error that says which one',
  async (status) => {
    server.use(
      http.get(pokemonListRequest, () => HttpResponse.json({}, { status })),
    );

    await expect(fetchPokemonList(signal)).rejects.toThrow(String(status));
  },
);

test('saves the list for 24 hours, counted from the request and not from the response', async () => {
  vi.setSystemTime('2026-12-17T12:00:00Z');
  server.use(
    http.get(pokemonListRequest, () => {
      vi.setSystemTime('2026-12-17T12:00:30Z');
    }),
  );
  const list = await fetchPokemonList(signal);

  vi.setSystemTime('2026-12-18T11:59:59Z');
  expect(cachedPokemonList()).toEqual(list);

  vi.setSystemTime('2026-12-18T12:00:00Z');
  expect(cachedPokemonList()).toBeUndefined();
});

test('saves the Pokémon, not the response of the API', async () => {
  const list = await fetchPokemonList(signal);

  expect(savedList()).toHaveProperty('data', list);
});

test('a saved list with a Pokémon that is not valid does not count', async () => {
  const [first] = await fetchPokemonList(signal);
  const damaged = { ...savedList(), data: [{ ...first, name: 42 }] };
  localStorage.setItem('spa-boilerplate:pokemonList', JSON.stringify(damaged));

  expect(cachedPokemonList()).toBeUndefined();
});

function savedList() {
  const text = localStorage.getItem('spa-boilerplate:pokemonList') ?? '{}';
  return JSON.parse(text) as object;
}

function answerWith(body: unknown) {
  server.use(
    http.get(pokemonListRequest, () => HttpResponse.json(body as JsonBodyType)),
  );
}
