import { createBrowserClient } from '@supabase/ssr';
import { supabaseConfig } from './env';

export function createBrowserSupabase() {
  const config = supabaseConfig();
  if (!config) throw new Error('Configuração pública do Supabase ausente.');
  return createBrowserClient(config.url, config.key);
}
