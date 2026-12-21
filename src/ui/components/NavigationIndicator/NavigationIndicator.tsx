import { useNavigationStatus } from '../../contexts/NavigationContext';
import styles from './NavigationIndicator.module.css';

/** Shows that the app is changing view or waiting for data. Its place is always reserved. */
export function NavigationIndicator() {
  const status = useNavigationStatus();

  return (
    <div className={styles.place}>
      {status !== 'idle' && (
        <div
          role="progressbar"
          aria-label="Loading"
          className={styles.indicator}
        />
      )}
      {/* A screen reader only announces what changes inside it, so it is there from the beginning. */}
      <output className="visuallyHidden">
        {status === 'waiting' && 'Loading'}
      </output>
    </div>
  );
}
