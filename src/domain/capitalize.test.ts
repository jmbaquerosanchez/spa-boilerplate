import { expect, test } from 'vitest';
import { capitalize } from './capitalize';

test.for([
  ['pikachu', 'Pikachu'],
  ['mr-mime', 'Mr-mime'],
  ['nidoran-f', 'Nidoran-f'],
  ['electric', 'Electric'],
  ['Pikachu', 'Pikachu'],
  ['', ''],
] as const)('%s is written as %s', ([name, written]) => {
  expect(capitalize(name)).toBe(written);
});
