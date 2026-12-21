import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { App } from '../ui/App';

/** Mounts the whole app as if the user had opened `path`. */
export function renderApp(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}
