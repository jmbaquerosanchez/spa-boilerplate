import { http, HttpResponse, type RequestHandler } from 'msw';
import mrMime from './pokeapi/mrMime.json' with { type: 'json' };
import pikachu from './pokeapi/pikachu.json' with { type: 'json' };
import pokemonList from './pokeapi/pokemonList.json' with { type: 'json' };

/**
 * Setting: the address of the API and the host of its images, for the tests and Lighthouse. None of
 * them writes the addresses again.
 */
export const apiUrl = 'https://pokeapi.co/api/v2';
export const imagesUrl = 'https://raw.githubusercontent.com';

export const pokemonListUrl = `${apiUrl}/pokemon?limit=151`;

/**
 * Matches the request for the list. With its URL as a text, MSW would not look at the parameters,
 * and the list would also answer for any other number of Pokémon.
 */
export function pokemonListRequest({ request }: { request: Request }) {
  return request.url === pokemonListUrl;
}

export function pokemonUrl(name: string) {
  return `${apiUrl}/pokemon/${name}`;
}

/**
 * A PNG of 96 by 96 pixels that weighs as much as a real sprite, so that Lighthouse measures what
 * they cost. Not an SVG, like the real ones: Chrome draws each SVG on the main thread, and a whole
 * list of them would block it.
 */
const sprite = Uint8Array.from(
  atob(
    'iVBORw0KGgoAAAANSUhEUgAAAGAAAABgCAYAAADimHc4AAACt0lEQVR42u2cS24lIQxFs5a3j6yhN9BSFpBh1tqTSFlLRzVAQsgUP0OBfY5UkzySPPmCP5ji7Q0AAAAAAAAAAAAAAAAAAAAAwCev1+t/74P1HjA6Yiw0+sfnF2LMNv5l5Pc/f8Xn+kx6wufx3/n3/YMIOcOnxskZtFWA+GE1VMz61JCXMFoChPHuRZAMIBk0GF9bgPC4FKI062sM1yvM9Xs5txS7QFf+foavH4kN4buZn/k9Bo1n/owVY9YdpTNs9owujZdcUS4umBNghUtpiQGl4GzO9TwpQM34tB45WoTabCeembMNLcURabwJEVLjp8EwGH5UAMmo18/ufH1rdnS88VuD4WrXlIsPR4pQyvU1DLoqmzrSFY3m+9rjR12cCwF2qA9MCKC1j18a37NLWlsHlPoKpgRIM5heA6XGbRE4l5q6EGDGCsgZ1PwKkPJ+TQF6N+O0xm8vghR8NQzUUmjlXNxoZy38P5cCzKwPWsYftQJ22HTTrrTNCbDTVoRJAWrSuydntPsV8MR2tAsBZqePrYKVxkvb4rnv7zoIS4aqbbCMurgjjjWurgMoxDoEKOXdueKKSrhTgDuD7hBszRZiWruVO/UJ3MaAkguqyV40grN7AVY3cKQVsP3Z0TQV3bmwahl/ZENmp4NW7gXQaD327AWNtCqPFGDVsZSR7ChX2Lk+lrJzDDhagN6jiVqtRJcn42IRdq+ES+PNHNA9RQBp69nE8fS4S3bCCjD7ksbKzbWarQhpQph7T+zpF7JzwTxu8Jh9R+zOFe3ignJ+39SrqmlLb8c6wPxtKnd3RPS+QqQhgKurbEoiPJ3tuLiwQ3oXNxcQ7zbX7g5+1awYrq2puC9oxrF1Lm0qiMCNWRsJITV2WuoGLu5TEkHKVII43Jr4gBgY/RAxsB4AAAAAAAAAAADADvwCFlkJy850FL0AAAAASUVORK5CYII=',
  ),
  (character) => character.charCodeAt(0),
);

// The large illustration of a Pokémon. Its comment makes it weigh as much as a real one.
const artwork = `<svg xmlns="http://www.w3.org/2000/svg" width="475" height="475">
  <rect width="475" height="475" fill="#e9ecee"/>
  <circle cx="237" cy="237" r="160" fill="#5f6b73"/>
  <!--${'.'.repeat(118_000)}-->
</svg>`;

/**
 * The fixed responses from PokeAPI, shared by the three test seams and Lighthouse. They are the real
 * ones of 18 December 2026, trimmed to the fields that the app uses.
 */
export const handlers: RequestHandler[] = [
  http.get(pokemonListRequest, () => HttpResponse.json(pokemonList)),
  // A name of one word, and one type.
  http.get(pokemonUrl('pikachu'), () => HttpResponse.json(pikachu)),
  // A name with a hyphen, and two types.
  http.get(pokemonUrl('mr-mime'), () => HttpResponse.json(mrMime)),
  // It does not exist, and the API answers like this.
  http.get(pokemonUrl('missingno'), () =>
    HttpResponse.json({ status: 404, message: 'Not Found' }, { status: 404 }),
  ),
  http.get(
    `${imagesUrl}/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/*`,
    () =>
      HttpResponse.text(artwork, {
        headers: { 'Content-Type': 'image/svg+xml' },
      }),
  ),
  http.get(`${imagesUrl}/PokeAPI/sprites/*`, () =>
    HttpResponse.arrayBuffer(sprite.buffer, {
      headers: { 'Content-Type': 'image/png' },
    }),
  ),
];
