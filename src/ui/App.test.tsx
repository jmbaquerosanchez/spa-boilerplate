import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import { describe, expect, test, vi } from 'vitest';
import { pokemonListRequest, pokemonUrl } from '../test/handlers';
import { hold } from '../test/hold';
import { renderApp } from '../test/renderApp';
import { server } from '../test/server';

describe('header', () => {
  test('its title links to the list', async () => {
    renderApp('/does/not/exist');

    const header = within(screen.getByRole('banner'));
    await userEvent.click(
      header.getByRole('link', { name: 'spa-boilerplate' }),
    );

    expect(
      screen.getByRole('heading', { name: 'The first 151 Pokémon' }),
    ).toBeInTheDocument();
  });
});

describe('changing view', () => {
  test('changes the page title', async () => {
    renderApp('/does/not/exist');
    expect(document.title).toBe('Not found | spa-boilerplate');

    await userEvent.click(homeLink());

    expect(document.title).toBe('The first 151 Pokémon | spa-boilerplate');
  });

  test('moves the focus to the heading of the new view', async () => {
    renderApp('/does/not/exist');

    await userEvent.click(homeLink());

    expect(
      screen.getByRole('heading', { name: 'The first 151 Pokémon' }),
    ).toHaveFocus();
  });

  test('when the new view has to load, the page title and the focus change once it has its data', async () => {
    renderApp('/');

    await userEvent.click(
      await screen.findByRole('link', { name: /^Pikachu/ }),
    );

    const heading = await screen.findByRole('heading', { name: 'Pikachu' });
    await waitFor(() => {
      expect(heading).toHaveFocus();
    });
    expect(document.title).toBe('Pikachu | spa-boilerplate');
  });

  test('when the new view fails to load, the focus also moves to its heading', async () => {
    vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(pokemonUrl('pikachu'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    );
    renderApp('/');

    await userEvent.click(
      await screen.findByRole('link', { name: /^Pikachu/ }),
    );

    const heading = await screen.findByRole('heading', { name: 'Pokémon' });
    await waitFor(() => {
      expect(heading).toHaveFocus();
    });
  });

  test('opening the app does not move the focus', () => {
    renderApp('/');

    expect(document.body).toHaveFocus();
  });

  test('opening the app in a view that has to load does not move the focus either', async () => {
    renderApp('/pokemon/pikachu');

    // The heading gives the page its title when it could also have taken the focus.
    await waitFor(() => {
      expect(document.title).toBe('Pikachu | spa-boilerplate');
    });
    expect(document.body).toHaveFocus();
  });
});

describe('navigation indicator', () => {
  test('with the data in the cache it is shown for 300 ms, and the content does not wait for it', async () => {
    await openPikachuFromTheList();
    holdTheClock();

    fireEvent.click(homeLink());

    expect(screen.getAllByRole('listitem')).toHaveLength(151);
    expect(indicator()).toBeInTheDocument();
    pass(299);
    expect(indicator()).toBeInTheDocument();
    pass(1);
    expect(indicator()).not.toBeInTheDocument();
  });

  test('with several navigations in a row it is shown until 300 ms after the last one', async () => {
    await openPikachuFromTheList();
    holdTheClock();

    fireEvent.click(homeLink());
    pass(200);
    fireEvent.click(screen.getByRole('link', { name: /^Pikachu/ }));

    pass(299);
    expect(indicator()).toBeInTheDocument();
    pass(1);
    expect(indicator()).not.toBeInTheDocument();
  });

  test('when the new view has to load, it is shown until it has its data', async () => {
    renderApp('/');
    const card = await screen.findByRole('link', { name: /^Pikachu/ });
    const answer = hold(pokemonUrl('pikachu'));
    holdTheClock();

    fireEvent.click(card);

    pass(10_000);
    expect(indicator()).toBeInTheDocument();

    vi.useRealTimers();
    answer();
    expect(
      await screen.findByRole('heading', { name: 'Pikachu' }),
    ).toBeVisible();
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });
  });

  test('when the new view fails to load, it goes away', async () => {
    vi.spyOn(console, 'error').mockReturnValue();
    server.use(
      http.get(pokemonUrl('pikachu'), () =>
        HttpResponse.json({}, { status: 503 }),
      ),
    );
    renderApp('/');

    await userEvent.click(
      await screen.findByRole('link', { name: /^Pikachu/ }),
    );

    expect(await screen.findByRole('alert')).toBeVisible();
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });
  });

  test('after leaving a view that was still loading, it only waits for the last one', async () => {
    renderApp('/');
    const card = await screen.findByRole('link', { name: /^Pikachu/ });
    hold(pokemonUrl('pikachu'));
    holdTheClock();
    fireEvent.click(card);
    pass(1000);

    fireEvent.click(homeLink());

    expect(indicator()).toBeInTheDocument();
    pass(300);
    expect(indicator()).not.toBeInTheDocument();
  });

  test('a link to the view that is already open shows it, but does not move the focus', async () => {
    renderApp('/');
    await screen.findAllByRole('listitem');
    await waitFor(() => {
      expect(indicator()).not.toBeInTheDocument();
    });

    await userEvent.click(homeLink());

    expect(indicator()).toBeInTheDocument();
    expect(homeLink()).toHaveFocus();
  });

  test('opening the app in a view without data does not show it', () => {
    renderApp('/does/not/exist');

    expect(indicator()).not.toBeInTheDocument();
  });

  test.for([
    ['/', pokemonListRequest],
    ['/pokemon/pikachu', pokemonUrl('pikachu')],
  ] as const)(
    'opening the app in %s shows it until its data arrive',
    async ([path, request]) => {
      const answer = hold(request);
      renderApp(path);

      expect(indicator()).toBeInTheDocument();

      answer();
      await waitFor(() => {
        expect(indicator()).not.toBeInTheDocument();
      });
    },
  );
});

describe('announcing the load to screen readers', () => {
  test('it is announced while the new view waits for the API', async () => {
    renderApp('/');
    const card = await screen.findByRole('link', { name: /^Pikachu/ });
    await waitFor(() => {
      expect(announcement()).toBeEmptyDOMElement();
    });
    const answer = hold(pokemonUrl('pikachu'));

    await userEvent.click(card);

    expect(announcement()).toHaveTextContent(/^Loading$/);

    answer();
    expect(
      await screen.findByRole('heading', { name: 'Pikachu' }),
    ).toBeVisible();
    await waitFor(() => {
      expect(announcement()).toBeEmptyDOMElement();
    });
  });

  test('with the data in the cache there is nothing to announce', async () => {
    await openPikachuFromTheList();

    fireEvent.click(homeLink());

    expect(indicator()).toBeInTheDocument();
    expect(announcement()).toBeEmptyDOMElement();
  });
});

function homeLink() {
  return screen.getByRole('link', { name: 'spa-boilerplate' });
}

function indicator() {
  return within(screen.getByRole('banner')).queryByRole('progressbar', {
    name: 'Loading',
  });
}

/** By its role, because that is what makes a screen reader announce its changes. */
function announcement() {
  return within(screen.getByRole('banner')).getByRole('status');
}

/** Leaves both views in the cache, and the app without any navigation under way. */
async function openPikachuFromTheList() {
  renderApp('/');
  await userEvent.click(await screen.findByRole('link', { name: /^Pikachu/ }));
  await screen.findByRole('heading', { name: 'Pikachu' });
  await waitFor(() => {
    expect(indicator()).not.toBeInTheDocument();
  });
}

/** From here on, time only passes with `pass()`. */
function holdTheClock() {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
}

function pass(milliseconds: number) {
  act(() => {
    vi.advanceTimersByTime(milliseconds);
  });
}
