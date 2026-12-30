import { useEffect, useState } from 'react';

/** Refresh at a minute boundary and when a background tab returns to the foreground. */
export function useLocalMinute() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    let timer: number;
    const refresh = () => {
      window.clearTimeout(timer);
      const current = new Date();
      setNow(current);
      timer = window.setTimeout(refresh, 60_000 - (current.getTime() % 60_000));
    };
    timer = window.setTimeout(refresh, 60_000 - (Date.now() % 60_000));
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return [now, setNow] as const;
}
