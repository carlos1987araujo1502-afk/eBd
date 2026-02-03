
import { createClient } from '@supabase/supabase-js';

/**
 * Função robusta para extrair a URL do Supabase a partir do JWT (Anon Key).
 * JWTs do Supabase contêm um campo 'ref' que é o ID do projeto.
 */
function getUrlFromKey(key: string): string | null {
  try {
    const parts = key.split('.');
    if (parts.length !== 3) return null;
    
    // Adiciona padding se necessário para atob
    let base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    while (base64.length % 4) {
      base64 += '=';
    }
    
    const payload = JSON.parse(atob(base64));
    if (payload.ref) {
      return `https://${payload.ref}.supabase.co`;
    }
    return null;
  } catch (e) {
    console.error("Erro ao derivar URL do Supabase:", e);
    return null;
  }
}

// Obtém as chaves das variáveis de ambiente
let supabaseUrl = String(process.env.SUPABASE_URL || '').trim();
const supabaseAnonKey = String(process.env.SUPABASE_ANON_KEY || '').trim();

// Tenta derivar a URL se ela estiver ausente mas a chave existir
if (!supabaseUrl.startsWith('http') && supabaseAnonKey.length > 50) {
  const derivedUrl = getUrlFromKey(supabaseAnonKey);
  if (derivedUrl) {
    supabaseUrl = derivedUrl;
  }
}

// Validação final
const isConfigured = supabaseUrl.startsWith('http') && supabaseAnonKey.length > 20;

export const supabase = isConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : {
      from: () => ({
        select: () => Promise.resolve({ data: [], error: null }),
        insert: () => Promise.resolve({ error: { message: "Supabase não configurado." } }),
        upsert: () => Promise.resolve({ error: { message: "Supabase não configurado." } }),
        update: () => Promise.resolve({ error: { message: "Supabase não configurado." } }),
        delete: () => Promise.resolve({ error: { message: "Supabase não configurado." } }),
        eq: function() { return this; },
        order: function() { return this; },
        is: function() { return this; },
        single: () => Promise.resolve({ data: null, error: null }),
      }),
      auth: {
        getSession: () => Promise.resolve({ data: { session: null }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      }
    } as any;

export const SUPABASE_CONFIGURED = isConfigured;
