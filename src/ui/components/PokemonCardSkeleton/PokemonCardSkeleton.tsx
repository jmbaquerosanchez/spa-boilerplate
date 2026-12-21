import card from '../PokemonCard/PokemonCard.module.css';
import styles from './PokemonCardSkeleton.module.css';

/**
 * The grey shape of a card, while its Pokémon loads. It takes its size from the styles of the real
 * card, so that the two cannot stop matching.
 */
export function PokemonCardSkeleton() {
  return (
    <div className={card.card}>
      <div className={card.image} />
      <div className={[card.name, styles.text].join(' ')}>
        <div className={styles.line} />
      </div>
      <div className={[card.number, styles.text].join(' ')}>
        <div className={styles.line} />
      </div>
    </div>
  );
}
