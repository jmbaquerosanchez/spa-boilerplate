import { Link } from 'react-router';
import { NavigationIndicator } from '../NavigationIndicator/NavigationIndicator';
import styles from './Header.module.css';

export function Header() {
  return (
    <header className={styles.header}>
      <Link to="/" className={styles.title}>
        spa-boilerplate
      </Link>
      <NavigationIndicator />
    </header>
  );
}
