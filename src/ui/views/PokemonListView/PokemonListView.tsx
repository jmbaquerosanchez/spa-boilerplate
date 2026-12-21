import { usePokemonList } from '../../../data/usePokemonList';
import { listLength } from '../../../domain/pokemon';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';
import { PokemonCard } from '../../components/PokemonCard/PokemonCard';
import { PokemonCardSkeleton } from '../../components/PokemonCardSkeleton/PokemonCardSkeleton';
import { ViewHeading } from '../../components/ViewHeading/ViewHeading';
import { useReportWaiting } from '../../contexts/NavigationContext';
import styles from './PokemonListView.module.css';

/** As many as Pokémon in the list, so that the page has its final height from the beginning. */
const skeletonCards = Array.from({ length: listLength }, (_, index) => index);

/**
 * Setting: how many images load at once, without waiting for Chrome to lay out the page: the three
 * rows that fit on a desktop screen. The others load when the user gets close to them.
 */
const eagerImages = 24;

export function PokemonListView() {
  const list = usePokemonList();
  useReportWaiting(list.status === 'loading');

  return (
    <>
      <ViewHeading title={`The first ${String(listLength)} Pokémon`} />
      {list.status === 'loading' && (
        <ul className={styles.skeleton} aria-hidden="true">
          {skeletonCards.map((index) => (
            <li key={index}>
              <PokemonCardSkeleton />
            </li>
          ))}
        </ul>
      )}
      {list.status === 'error' && <ErrorMessage />}
      {list.status === 'success' && (
        <ul className={styles.list}>
          {list.data.map((pokemon, index) => (
            <li key={pokemon.id}>
              <PokemonCard pokemon={pokemon} eagerImage={index < eagerImages} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
