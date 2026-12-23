import { useEffect } from 'react';

// The storage event fires only when another tab saves. Reload then, or this tab's next save would undo it.
export function useOtherTabs(reload: () => void) {
  useEffect(() => {
    window.addEventListener('storage', reload);
    return () => window.removeEventListener('storage', reload);
  }, [reload]);
}
