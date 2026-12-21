import { http } from 'msw';
import { server } from './server';

/** Leaves a request waiting until the returned function is called. */
export function hold(request: Parameters<typeof http.get>[0]) {
  let answer!: () => void;
  const answered = new Promise<void>((resolve) => {
    answer = resolve;
  });
  // Without a response of its own, the request goes on to the next one, which is the fixed one.
  server.use(http.get(request, () => answered));
  return answer;
}
