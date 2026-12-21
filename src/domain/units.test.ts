import { expect, test } from 'vitest';
import { decimetresToMetres, hectogramsToKilograms } from './units';

test.for([
  [4, 0.4],
  [13, 1.3],
  [20, 2],
  [1, 0.1],
] as const)('%i decimetres are %d metres', ([decimetres, metres]) => {
  expect(decimetresToMetres(decimetres)).toBe(metres);
});

test.for([
  [60, 6],
  [545, 54.5],
  [4600, 460],
  [1, 0.1],
] as const)('%i hectograms are %d kilograms', ([hectograms, kilograms]) => {
  expect(hectogramsToKilograms(hectograms)).toBe(kilograms);
});
