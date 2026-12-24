import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

const CLE_STOCKAGE = 'chicha:majorite-confirmee';

type ContexteMajorite = {
  /** `null` pendant la lecture du stockage, puis vrai si la personne a confirmé avoir 18 ans ou plus. */
  confirmee: boolean | null;
  confirmer: () => void;
};

const Contexte = createContext<ContexteMajorite>({ confirmee: null, confirmer: () => {} });

/** Confirmation de majorité, gardée sur le téléphone : demandée une seule fois, au premier lancement. */
export function MajoriteProvider({ children }: { children: ReactNode }) {
  const [confirmee, setConfirmee] = useState<boolean | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(CLE_STOCKAGE)
      .then((v) => setConfirmee(v === 'oui'))
      .catch(() => setConfirmee(false));
  }, []);

  const confirmer = useCallback(() => {
    setConfirmee(true);
    AsyncStorage.setItem(CLE_STOCKAGE, 'oui').catch(() => {});
  }, []);

  const valeur = useMemo(() => ({ confirmee, confirmer }), [confirmee, confirmer]);
  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export const useMajorite = () => useContext(Contexte);
