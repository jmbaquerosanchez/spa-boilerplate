import { Link } from 'react-router';
import { ViewHeading } from '../../components/ViewHeading/ViewHeading';

export function NotFoundView() {
  return (
    <>
      <ViewHeading title="Not found" />
      <Link to="/">See the list of Pokémon</Link>
    </>
  );
}
