import { expect, test } from 'vitest';

// Only the paths are read: without `eager`, the glob does not import any module.
const views = Object.keys(import.meta.glob('./*/*View.tsx'));
const tests = new Set(Object.keys(import.meta.glob('./*/*View.test.tsx')));

test('every view has its test', () => {
  const untested = views.filter(
    (view) => !tests.has(view.replace(/\.tsx$/, '.test.tsx')),
  );

  expect(views).not.toHaveLength(0);
  expect(untested).toEqual([]);
});
