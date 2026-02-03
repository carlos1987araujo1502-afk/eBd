
import { createClient } from '@supabase/supabase-js';

/**
 * Função para extrair a URL do Supabase a partir do JWT (Anon Key).
 */
function getUrlFromKey(key: string): string | null {
  try {
    const parts = key.split('.');
    if (parts.length !== 3) return null;
    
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

// Chave Anon fornecida pelo usuário
const DEFAULT_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhibGdpd2hwcnZtY2JtZHR3ZHJ0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzAwNDI2NjMsImV4cCI6MjA4NTYxODY2M30.0h1z7cRa7NcQvWngwWkFk5r2pGLkCxJrs8qCnke46wQ';

let supabaseUrl = String(process.env.SUPABASE_URL || '').trim();
let supabaseAnonKey = String(process.env.SUPABASE_ANON_KEY || '').trim();

if (!supabaseAnonKey || supabaseAnonKey === 'undefined') {
  supabaseAnonKey = DEFAULT_ANON_KEY;
}

if (!supabaseUrl || !supabaseUrl.startsWith('http')) {
  const derivedUrl = getUrlFromKey(supabaseAnonKey);
  if (derivedUrl) {
    supabaseUrl = derivedUrl;
  }
}

const isConfigured = supabaseUrl.startsWith('http') && supabaseAnonKey.length > 20;

export const supabase = isConfigured 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : {
      from: () => ({
        select: () => ({ order: () => Promise.resolve({ data: [], error: null }), eq: () => Promise.resolve({ data: [], error: null }) }),
        insert: () => Promise.resolve({ error: { message: "Supabase não configurado." } }),
        upsert: () => Promise.resolve({ error: { message: "Supabase não configurado." } }),
        update: () => Promise.resolve({ error: { message: "Supabase não configurado." } }),
        delete: () => Promise.resolve({ error: { message: "Supabase não configurado." } }),
      }),
      auth: {
        getSession: () => Promise.resolve({ data: { session: null }, error: null }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe: () => {} } } }),
      }
    } as any;

export const SUPABASE_CONFIGURED = isConfigured;
