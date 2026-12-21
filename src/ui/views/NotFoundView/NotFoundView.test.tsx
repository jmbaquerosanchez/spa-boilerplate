import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, test } from 'vitest';
import { renderApp } from '../../../test/renderApp';

test('a route that does not exist shows "Not found"', () => {
  renderApp('/does/not/exist');

  expect(
    screen.getByRole('heading', { level: 1, name: 'Not found' }),
  ).toBeInTheDocument();
});

test('links to the list', async () => {
  renderApp('/does/not/exist');

  const main = within(screen.getByRole('main'));
  await userEvent.click(main.getByRole('link'));

  expect(
    screen.getByRole('heading', { name: 'The first 151 Pokémon' }),
  ).toBeInTheDocument();
});
