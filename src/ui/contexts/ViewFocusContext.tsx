import {
  createContext,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  type ReactNode,
  type RefObject,
} from 'react';
import { useLocation } from 'react-router';

interface ViewFocusProviderProps {
  children: ReactNode;
}

/** Whether the view has changed and its heading has not received the focus yet. */
const ViewFocusContext = createContext<RefObject<boolean> | undefined>(
  undefined,
);

/**
 * Shows each new view from the top, and remembers that it has changed until its heading appears,
 * which is not at once if the view has to load. Opening the app is not a change of view: there the
 * focus stays where the browser puts it.
 */
export function ViewFocusProvider({ children }: ViewFocusProviderProps) {
  const { pathname } = useLocation();
  const currentView = useRef(pathname);
  const pendingRef = useRef(false);

  // Otherwise, when going back, Chrome returns to where the view was, with the focus out of sight.
  useEffect(() => {
    history.scrollRestoration = 'manual';
  }, []);

  // A layout effect, so that it runs before the effect of the heading that reads it.
  useLayoutEffect(() => {
    if (currentView.current === pathname) return;
    currentView.current = pathname;
    pendingRef.current = true;
    document.documentElement.scrollTop = 0;
  }, [pathname]);

  return <ViewFocusContext value={pendingRef}>{children}</ViewFocusContext>;
}

/**
 * Moves the focus to the heading of a new view, so that a screen reader announces it. Returns the
 * ref of the heading.
 */
export function useViewFocus() {
  const pendingRef = useContext(ViewFocusContext);
  if (!pendingRef) {
    throw new Error('useViewFocus needs a ViewFocusProvider above it');
  }
  const { pathname } = useLocation();
  const heading = useRef<HTMLHeadingElement>(null);

  // Also when the path changes, because two views in a row can share their heading: "Not found".
  useEffect(() => {
    if (!pendingRef.current) return;
    pendingRef.current = false;
    // The view is already seen from the top, where a tall heading may not fit whole.
    heading.current?.focus({ preventScroll: true });
  }, [pathname, pendingRef]);

  return heading;
}
