import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { modifierChoixPubs, preparerPubs, type EtatPubs } from '@/lib/pubs';

type ContextePubs = EtatPubs & { modifierChoix: () => Promise<void> };

const Contexte = createContext<ContextePubs>({
  pret: false,
  choixModifiables: false,
  modifierChoix: async () => {},
});

/** Recueille le consentement RGPD au lancement et indique si la bannière peut se charger. */
export function PubsProvider({ children }: { children: ReactNode }) {
  const [etat, setEtat] = useState<EtatPubs>({ pret: false, choixModifiables: false });

  useEffect(() => {
    let actif = true;
    preparerPubs().then((e) => actif && setEtat(e));
    return () => {
      actif = false;
    };
  }, []);

  const modifierChoix = useCallback(async () => {
    try {
      setEtat(await modifierChoixPubs());
    } catch {
      // Formulaire indisponible (hors ligne) : on garde l'état actuel.
    }
  }, []);

  const valeur = useMemo(() => ({ ...etat, modifierChoix }), [etat, modifierChoix]);
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export const usePubs = () => useContext(Contexte);
