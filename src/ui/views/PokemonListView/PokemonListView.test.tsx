import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import pokemonList from '../../../test/pokeapi/pokemonList.json' with { type: 'json' };
import { pokemonListRequest } from '../../../test/handlers';
import { hold } from '../../../test/hold';
import { renderApp } from '../../../test/renderApp';
import { server } from '../../../test/server';

test('has a heading', () => {
  renderApp('/');

  expect(
    screen.getByRole('heading', { level: 1, name: 'The first 151 Pokémon' }),
  ).toBeInTheDocument();
});

test('shows the 151 Pokémon', async () => {
  renderApp('/');

  expect(await screen.findAllByRole('listitem')).toHaveLength(151);
});

test('while the Pokémon load, shows a skeleton that screen readers ignore', async () => {
  const answer = hold(pokemonListRequest);
  renderApp('/');

  expect(skeletonCards()).toHaveLength(151);

  answer();
  expect(await screen.findAllByRole('listitem')).toHaveLength(151);
  expect(skeletonCards()).toHaveLength(0);
});

test('each card shows the sprite, the name and the number, and the whole of it links to the Pokémon', async () => {
  renderApp('/');

  const link = await screen.findByRole('link', { name: 'Pikachu #25' });

  expect(link).toHaveAttribute('href', '/pokemon/pikachu');
  expect(within(link).getByRole('presentation')).toHaveAttribute(
    'src',
    expect.stringMatching(/\/sprites\/pokemon\/25\.png$/),
  );
});

test('a name with a hyphen keeps it, with only its first letter in upper case', async () => {
  renderApp('/');

  expect(
    await screen.findByRole('link', { name: 'Mr-mime #122' }),
  ).toHaveAttribute('href', '/pokemon/mr-mime');
});

test('a card leads to its Pokémon', async () => {
  renderApp('/');

  await userEvent.click(await screen.findByRole('link', { name: /^Pikachu/ }));

  expect(
    await screen.findByRole('heading', { level: 1, name: 'Pikachu' }),
  ).toBeInTheDocument();
});

test('if the API fails, shows a sentence and logs the message and the trace', async () => {
  const logged = vi.spyOn(console, 'error').mockReturnValue();
  server.use(
    http.get(pokemonListRequest, () => HttpResponse.json({}, { status: 503 })),
  );
  renderApp('/');

  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Something went wrong. Please try again later.',
  );
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  expect(logged).toHaveBeenCalledExactlyOnceWith(
    expect.objectContaining({
      message: expect.stringContaining('503') as string,
      stack: expect.stringContaining('pokemonList.ts') as string,
    }),
  );
});

test('if the API fails, the sentence takes the place of the skeleton', async () => {
  vi.spyOn(console, 'error').mockReturnValue();
  server.use(
    http.get(pokemonListRequest, () => HttpResponse.json({}, { status: 503 })),
  );
  const answer = hold(pokemonListRequest);
  renderApp('/');
  expect(skeletonCards()).toHaveLength(151);
  expect(screen.queryByRole('alert')).not.toBeInTheDocument();

  answer();

  expect(await screen.findByRole('alert')).toBeInTheDocument();
  expect(skeletonCards()).toHaveLength(0);
});

test('coming back shows the Pokémon at once, without asking the API again', async () => {
  renderApp('/');
  await leaveWhenLoaded();
  const request = vi.spyOn(globalThis, 'fetch');

  await userEvent.click(screen.getByRole('link', { name: 'spa-boilerplate' }));

  expect(screen.getAllByRole('listitem')).toHaveLength(151);
  expect(skeletonCards()).toHaveLength(0);
  expect(request).not.toHaveBeenCalled();
});

describe('coming back after 24 hours', () => {
  test('asks the API again and shows the new list', async () => {
    vi.setSystemTime('2026-12-17T12:00:00Z');
    renderApp('/');
    await leaveWhenLoaded();

    vi.setSystemTime('2026-12-18T12:00:00Z');
    const [, ivysaur] = pokemonList.results;
    server.use(
      http.get(pokemonListRequest, () =>
        HttpResponse.json({ results: [ivysaur] }),
      ),
    );
    await userEvent.click(
      screen.getByRole('link', { name: 'spa-boilerplate' }),
    );

    expect(await screen.findAllByRole('listitem')).toHaveLength(1);
    expect(screen.getByText('Ivysaur')).toBeInTheDocument();
  });

  test('if the API fails, shows the error and not the old list', async () => {
    vi.spyOn(console, 'error').mockReturnValue();
    vi.setSystemTime('2026-12-17T12:00:00Z');
    renderApp('/');
    await leaveWhenLoaded();

    vi.setSystemTime('2026-12-18T12:00:00Z');
    server.use(
      http.get(pokemonListRequest, () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    );
    await userEvent.click(
      screen.getByRole('link', { name: 'spa-boilerplate' }),
    );

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
  });
});

test('if the browser does not allow saving, the Pokémon are shown the same', async () => {
  // What Chrome does when the user blocks the data of the sites.
  vi.spyOn(globalThis, 'localStorage', 'get').mockImplementation(() => {
    throw new DOMException('Access is denied', 'SecurityError');
  });

  renderApp('/');

  expect(await screen.findAllByRole('listitem')).toHaveLength(151);
});

/** The cards that are on the screen but that a screen reader does not find. */
function skeletonCards() {
  const found = screen.queryAllByRole('listitem');
  return screen
    .queryAllByRole('listitem', { hidden: true })
    .filter((card) => !found.includes(card));
}

async function leaveWhenLoaded() {
  await userEvent.click(await screen.findByRole('link', { name: /^Pikachu/ }));
  expect(screen.queryByRole('listitem')).not.toBeInTheDocument();
}
