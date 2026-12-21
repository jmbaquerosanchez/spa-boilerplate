/**
 * A name or a type as PokeAPI gives it, in lower case, with its first letter in upper case:
 * `mr-mime` is `Mr-mime`. Here and not in CSS, because the heading of a view is also the title of
 * the page.
 */
export function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
