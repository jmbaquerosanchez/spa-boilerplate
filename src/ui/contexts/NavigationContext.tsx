import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { useLocation } from 'react-router';

/**
 * - `changing`: the view has just changed, whether it has its data or not.
 * - `waiting`: the view does not have its data yet, because they have to come from the API.
 */
type NavigationStatus = 'idle' | 'changing' | 'waiting';

interface NavigationProviderProps {
  children: ReactNode;
}

/**
 * Setting: how long the indicator is shown at least, in milliseconds. With the data in the cache,
 * the change is too fast to be noticed.
 */
const shortestChange = 300;

const NavigationContext = createContext<NavigationStatus | undefined>(
  undefined,
);

/** Apart from the status, so that a view does not render again each time the status changes. */
const ReportWaitingContext = createContext<
  ((waiting: boolean) => void) | undefined
>(undefined);

/**
 * Knows whether there is a navigation under way. Opening the app is not one, but its first view
 * may also have to wait for its data.
 */
export function NavigationProvider({ children }: NavigationProviderProps) {
  // The router gives another object in each navigation, also when going back to the same place.
  const location = useLocation();
  const [settled, setSettled] = useState(location);
  const [waiting, setWaiting] = useState(false);
  const changing = location !== settled;

  useEffect(() => {
    const timer = setTimeout(() => {
      setSettled(location);
    }, shortestChange);
    return () => {
      clearTimeout(timer);
    };
  }, [location]);

  return (
    <ReportWaitingContext value={setWaiting}>
      <NavigationContext
        value={waiting ? 'waiting' : changing ? 'changing' : 'idle'}
      >
        {children}
      </NavigationContext>
    </ReportWaitingContext>
  );
}

export function useNavigationStatus() {
  const status = useContext(NavigationContext);
  if (!status) {
    throw new Error('useNavigationStatus needs a NavigationProvider above it');
  }
  return status;
}

/** With it, a view says whether it is waiting for its data. If it closes, it no longer is. */
export function useReportWaiting(waiting: boolean) {
  const reportWaiting = useContext(ReportWaitingContext);
  if (!reportWaiting) {
    throw new Error('useReportWaiting needs a NavigationProvider above it');
  }

  useEffect(() => {
    if (!waiting) return;
    reportWaiting(true);
    return () => {
      reportWaiting(false);
    };
  }, [waiting, reportWaiting]);
}
