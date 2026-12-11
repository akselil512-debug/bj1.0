import { createContext, useContext, useEffect } from 'react';

/** Lets a game tell the app that money is in play, so the currency cannot be changed mid-round. */
export const BusyContext = createContext<(delta: number) => void>(() => {});

export function useBusy(active: boolean) {
  const report = useContext(BusyContext);
  useEffect(() => {
    if (!active) return;
    report(1);
    return () => report(-1);
  }, [active, report]);
}
