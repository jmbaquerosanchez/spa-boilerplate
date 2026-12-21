/** A height in decimetres, the unit of PokeAPI, in metres. */
export function decimetresToMetres(decimetres: number) {
  return decimetres / 10;
}

/** A weight in hectograms, the unit of PokeAPI, in kilograms. */
export function hectogramsToKilograms(hectograms: number) {
  return hectograms / 10;
}
