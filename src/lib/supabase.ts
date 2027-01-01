import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

/**
 * Client Supabase, ou `null` tant que les variables d'environnement ne sont pas
 * renseignées (voir `.env.example`). L'app fonctionne alors avec les données factices.
 */
export const supabase: SupabaseClient | null =
  url && anonKey
    ? createClient(url, anonKey, {
        auth: {
          storage: AsyncStorage,
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: false,
          // Le lien de confirmation porte un code que seul ce téléphone peut échanger contre une session.
          flowType: 'pkce',
        },
      })
    : null;
