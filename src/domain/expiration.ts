/** Setting: how long the data are kept, in milliseconds. */
const maxAge = 24 * 60 * 60 * 1000;

/** Whether some data are too old to be shown. Both moments are in milliseconds, like `Date.now()`. */
export function hasExpired(requestedAt: number, now: number) {
  return now - requestedAt >= maxAge;
}
