import { useParams } from 'react-router';
import { usePokemon } from '../../../data/usePokemon';
import { capitalize } from '../../../domain/capitalize';
import { ErrorMessage } from '../../components/ErrorMessage/ErrorMessage';
import { ViewHeading } from '../../components/ViewHeading/ViewHeading';
import { useReportWaiting } from '../../contexts/NavigationContext';
import { NotFoundView } from '../NotFoundView/NotFoundView';
import styles from './PokemonView.module.css';

export function PokemonView() {
  const { name = '' } = useParams();
  const result = usePokemon(name);
  useReportWaiting(result.status === 'loading');

  if (result.status === 'loading') return null;
  if (result.status === 'notFound') return <NotFoundView />;
  if (result.status === 'error') {
    return (
      <>
        <ViewHeading title="Pokémon" className="visuallyHidden" />
        <ErrorMessage />
      </>
    );
  }

  const pokemon = result.data;
  return (
    <>
      <ViewHeading title={capitalize(pokemon.name)} />
      <div className={styles.pokemon}>
        {/* Without alternative text, because the heading right above already says who it is. */}
        <img
          src={pokemon.artworkUrl}
          alt=""
          width={475}
          height={475}
          className={styles.artwork}
        />
        <dl className={styles.facts}>
          <dt>Number</dt>
          <dd>#{pokemon.id}</dd>
          <dt>{pokemon.types.length > 1 ? 'Types' : 'Type'}</dt>
          <dd>{pokemon.types.map(capitalize).join(', ')}</dd>
          <dt>Height</dt>
          <dd>{pokemon.height} m</dd>
          <dt>Weight</dt>
          <dd>{pokemon.weight} kg</dd>
        </dl>
      </div>
    </>
  );
}
