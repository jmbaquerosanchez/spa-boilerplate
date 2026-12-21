import * as v from 'valibot';
import { describe, expect, test, vi } from 'vitest';
import { readFromCache, saveToCache } from './cache';

const noon = Date.parse('2026-12-17T12:00:00Z');

test('an entry can be read until 24 hours after its data were requested', () => {
  saveToCache('greeting', 'hello', noon);

  vi.setSystemTime('2026-12-18T11:59:59.999Z');
  expect(readFromCache('greeting', v.string())).toBe('hello');

  vi.setSystemTime('2026-12-18T12:00:00Z');
  expect(readFromCache('greeting', v.string())).toBeUndefined();
});

test('without an entry there is nothing to read', () => {
  expect(readFromCache('greeting', v.string())).toBeUndefined();
});

test('an entry has the version of its format, the date of the request and the data', () => {
  saveToCache('greeting', 'hello', noon);

  const text = localStorage.getItem('spa-boilerplate:greeting') ?? '';
  expect(JSON.parse(text)).toEqual({
    version: 1,
    requestedAt: noon,
    data: 'hello',
  });
});

test.for([
  ['is not JSON', '{"version":1,"reques'],
  ['is not an object', 'null'],
  ['has no date', entry({ requestedAt: undefined })],
  ['has no data', entry({ data: undefined })],
  ['has data of another type', entry({ data: 42 })],
  ['is of another version', entry({ version: 0 })],
  ['has no version', entry({ version: undefined })],
] as const)('an entry that %s does not count', ([, text]) => {
  vi.setSystemTime(noon);
  localStorage.setItem('spa-boilerplate:greeting', entry({}));
  expect(readFromCache('greeting', v.string())).toBe('hello');

  localStorage.setItem('spa-boilerplate:greeting', text);

  expect(readFromCache('greeting', v.string())).toBeUndefined();
});

describe('without space for a new entry', () => {
  const large = 'x'.repeat(3_000_000);

  test('deletes the ones that can no longer be read, and saves it', () => {
    saveToCache('expired', large, noon);
    localStorage.setItem('spa-boilerplate:old', entry({ version: 0 }));
    vi.setSystemTime('2026-12-18T12:00:00Z');

    saveToCache('new', large, Date.now());

    expect(readFromCache('new', v.string())).toBe(large);
    expect(Object.keys(localStorage)).toEqual(['spa-boilerplate:new']);
  });

  test('keeps the ones that are still valid and those of other apps, even if it does not fit', () => {
    vi.setSystemTime(noon);
    saveToCache('valid', large, noon);
    localStorage.setItem('other-app', 'theirs');

    saveToCache('new', large, noon);

    expect(readFromCache('new', v.string())).toBeUndefined();
    expect(readFromCache('valid', v.string())).toBe(large);
    expect(localStorage.getItem('other-app')).toBe('theirs');
  });
});

function entry(wrong: object) {
  return JSON.stringify({
    version: 1,
    requestedAt: noon,
    data: 'hello',
    ...wrong,
  });
}
