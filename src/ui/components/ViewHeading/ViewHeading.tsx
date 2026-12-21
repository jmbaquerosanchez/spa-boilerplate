import { useEffect, type ReactNode } from 'react';
import { useViewFocus } from '../../contexts/ViewFocusContext';
import styles from './ViewHeading.module.css';

interface ViewHeadingProps {
  /** It is also the title of the page. */
  title: string;
  /** What it shows, if it is more than the title. */
  children?: ReactNode;
  /** Replaces its styles. */
  className?: string | undefined;
}

/** The heading of a view. It also gives the page its title, and receives the focus. */
export function ViewHeading({
  title,
  children = title,
  className = styles.heading,
}: ViewHeadingProps) {
  const ref = useViewFocus();

  useEffect(() => {
    document.title = `${title} | spa-boilerplate`;
  }, [title]);

  return (
    <h1 ref={ref} tabIndex={-1} className={className}>
      {children}
    </h1>
  );
}
