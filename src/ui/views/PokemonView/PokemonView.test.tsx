import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { pokemonUrl } from '../../../test/handlers';
import { hold } from '../../../test/hold';
import { renderApp } from '../../../test/renderApp';
import { server } from '../../../test/server';

describe('the Pokémon', () => {
  test('shows its name, its artwork, its number, its type, its height and its weight', async () => {
    renderApp('/pokemon/pikachu');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Pikachu' }),
    ).toBeVisible();
    expect(screen.getByRole('presentation')).toHaveAttribute(
      'src',
      expect.stringMatching(/\/official-artwork\/25\.png$/),
    );
    expect(facts()).toEqual([
      ['Number', '#25'],
      ['Type', 'Electric'],
      ['Height', '0.4 m'],
      ['Weight', '6 kg'],
    ]);
  });

  test('with a hyphen in its name and two types, shows them all, the main one first', async () => {
    renderApp('/pokemon/mr-mime');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Mr-mime' }),
    ).toBeVisible();
    expect(facts()).toContainEqual(['Types', 'Psychic, Fairy']);
  });

  test('its name is the title of the page', async () => {
    renderApp('/pokemon/pikachu');

    await waitFor(() => {
      expect(document.title).toBe('Pikachu | spa-boilerplate');
    });
  });
});

describe('loading', () => {
  test('nothing is shown until it arrives', async () => {
    const answer = hold(pokemonUrl('pikachu'));
    renderApp('/pokemon/pikachu');
    expect(screen.getByRole('main')).toBeEmptyDOMElement();

    answer();

    expect(
      await screen.findByRole('heading', { name: 'Pikachu' }),
    ).toBeVisible();
  });

  test('coming from the list, only the Pokémon is requested', async () => {
    renderApp('/');
    const card = await screen.findByRole('link', { name: /^Pikachu/ });
    const request = vi.spyOn(globalThis, 'fetch');

    await userEvent.click(card);

    expect(
      await screen.findByRole('heading', { name: 'Pikachu' }),
    ).toBeVisible();
    expect(request).toHaveBeenCalledOnce();
  });

  test('coming back shows it at once, without asking the API again', async () => {
    renderApp('/');
    await userEvent.click(
      await screen.findByRole('link', { name: /^Pikachu/ }),
    );
    await screen.findByRole('heading', { name: 'Pikachu' });
    await userEvent.click(
      screen.getByRole('link', { name: 'spa-boilerplate' }),
    );
    const request = vi.spyOn(globalThis, 'fetch');

    await userEvent.click(screen.getByRole('link', { name: /^Pikachu/ }));

    expect(screen.getByRole('heading', { name: 'Pikachu' })).toBeVisible();
    expect(request).not.toHaveBeenCalled();
  });
});

describe('when there is no Pokémon to show', () => {
  test('if it does not exist, shows "Not found", and it is not an error', async () => {
    renderApp('/pokemon/missingno');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Not found' }),
    ).toBeVisible();
    await waitFor(() => {
      expect(document.title).toBe('Not found | spa-boilerplate');
    });
  });

  test('if the API fails, shows a sentence and logs the message and the trace', async () => {
    const logged = vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(pokemonUrl('pikachu'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    );
    renderApp('/pokemon/pikachu');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Something went wrong. Please try again later.',
    );
    expect(
      screen.getByRole('heading', { level: 1, name: 'Pokémon' }),
    ).toBeInTheDocument();
    await waitFor(() => {
      expect(document.title).toBe('Pokémon | spa-boilerplate');
    });
    expect(logged).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        message: expect.stringContaining('503') as string,
        stack: expect.stringContaining('pokemon.ts') as string,
      }),
    );
  });
});

/** Each term of the list of facts, with its value. */
function facts() {
  const values = screen.getAllByRole('definition');
  return screen
    .getAllByRole('term')
    .map((term, index) => [term.textContent, values[index]?.textContent]);
}
