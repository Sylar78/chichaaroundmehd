import { useEffect, useState } from 'react';

/** L'heure courante, rafraîchie chaque minute pour que « Ouvert » reste juste pendant que l'écran est affiché. */
export function useMaintenant(): Date {
  const [maintenant, setMaintenant] = useState(() => new Date());
  useEffect(() => {
    const minuteur = setInterval(() => setMaintenant(new Date()), 60_000);
    return () => clearInterval(minuteur);
  }, []);
  return maintenant;
}
