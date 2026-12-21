import * as v from 'valibot';
import { hasExpired } from '../domain/expiration';

/** Goes up every time the type of any of the saved data changes. */
const version = 1;

/**
 * Setting: tells the entries of the app apart from those of others on the same origin, like
 * localhost.
 */
const prefix = 'spa-boilerplate:';

const EntrySchema = v.object({
  version: v.literal(version),
  requestedAt: v.number(),
  data: v.unknown(),
});

/** The data saved with that key, unless they have expired or are not valid. */
export function readFromCache<T>(
  key: string,
  schema: v.GenericSchema<unknown, T>,
): T | undefined {
  const entry = readEntry(prefix + key);
  if (!entry) return undefined;
  const data = v.safeParse(schema, entry.data);
  return data.success ? data.output : undefined;
}

/** Saves the data with the moment they were requested, in milliseconds. */
export function saveToCache(key: string, data: unknown, requestedAt: number) {
  const entry = JSON.stringify({ version, requestedAt, data });
  try {
    saveMakingSpace(prefix + key, entry);
  } catch {
    // It does not fit, or the browser does not allow it. The app works the same, with more requests.
  }
}

function saveMakingSpace(storageKey: string, entry: string) {
  try {
    localStorage.setItem(storageKey, entry);
  } catch {
    deleteUselessEntries();
    localStorage.setItem(storageKey, entry);
  }
}

/** Deletes the entries that would not be read: the expired, the damaged and those of other versions. */
function deleteUselessEntries() {
  for (const storageKey of Object.keys(localStorage)) {
    if (storageKey.startsWith(prefix) && !readEntry(storageKey)) {
      localStorage.removeItem(storageKey);
    }
  }
}

function readEntry(storageKey: string) {
  try {
    const text = localStorage.getItem(storageKey) ?? 'null';
    const entry = v.parse(EntrySchema, JSON.parse(text));
    return hasExpired(entry.requestedAt, Date.now()) ? undefined : entry;
  } catch {
    // There is none, it is damaged or the browser does not allow reading: the data are requested.
    return undefined;
  }
}
