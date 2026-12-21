import { Link } from 'react-router';
import { capitalize } from '../../../domain/capitalize';
import type { PokemonSummary } from '../../../domain/pokemon';
import styles from './PokemonCard.module.css';

interface PokemonCardProps {
  pokemon: PokemonSummary;
  /** Whether its image loads at once, or only when the user gets close to the card. */
  eagerImage: boolean;
}

export function PokemonCard({ pokemon, eagerImage }: PokemonCardProps) {
  return (
    <Link to={`/pokemon/${pokemon.name}`} className={styles.card}>
      {/* Without alternative text, because the name right below already says who it is. */}
      <img
        src={pokemon.spriteUrl}
        alt=""
        width={96}
        height={96}
        loading={eagerImage ? 'eager' : 'lazy'}
        className={styles.image}
      />
      <p className={styles.name}>{capitalize(pokemon.name)}</p>
      <p className={styles.number}>#{pokemon.id}</p>
    </Link>
  );
}
