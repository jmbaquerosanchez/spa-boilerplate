/** How many Pokémon the list has: those of the first generation. */
export const listLength = 151;

/** A Pokémon as the list gives it. */
export interface PokemonSummary {
  /** Its number in the National Pokédex. */
  id: number;
  /** In lower case and with hyphens, as PokeAPI gives it. It is also the one of its URL. */
  name: string;
  /** The small image, of 96 by 96 pixels. */
  spriteUrl: string;
}

/** The first Pokémon, in the order of their numbers. */
export type PokemonList = PokemonSummary[];

export interface Pokemon {
  /** Its number in the National Pokédex. */
  id: number;
  /** In lower case and with hyphens, as PokeAPI gives it. */
  name: string;
  /** The large illustration, of 475 by 475 pixels. */
  artworkUrl: string;
  /** In lower case, like the name. The first one is the main one. */
  types: string[];
  /** In metres. */
  height: number;
  /** In kilograms. */
  weight: number;
}
