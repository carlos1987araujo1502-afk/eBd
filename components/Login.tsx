
import React, { useState, useEffect } from 'react';
import { Mail, Lock, ArrowRight, Loader2, UserPlus, ShieldCheck } from 'lucide-react';
import { StorageService } from '../services/storage';
import { SUPABASE_CONFIGURED } from '../services/supabase';
import { AppUser, ChurchSettings } from '../types';

interface LoginProps {
  onLogin: (user: AppUser) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isEmptyDb, setIsEmptyDb] = useState(false);
  const [branding, setBranding] = useState<ChurchSettings | null>(null);

  useEffect(() => {
    const checkDbState = async () => {
      if (!SUPABASE_CONFIGURED) return;
      try {
        const users = await StorageService.getAllUsers();
        if (users.length === 0) {
          setIsEmptyDb(true);
        }
        
        const lastId = localStorage.getItem('active_church_context') || 'church_main';
        const settings = await StorageService.getSettings(lastId);
        setBranding(settings);
      } catch (e) {
        console.warn("Aviso: Banco de dados parece estar vazio ou inacessível.");
        setIsEmptyDb(true);
      }
    };
    checkDbState();
  }, []);

  const handleBootstrap = async () => {
    setIsLoading(true);
    try {
      // 1. Criar Igreja Padrão
      const churchId = 'church_' + Math.random().toString(36).substr(2, 9);
      await StorageService.saveChurch({
        id: churchId,
        name: 'Minha Primeira Igreja',
        city: 'Cidade',
        state: 'UF',
        createdAt: new Date().toISOString(),
        subscriptionStatus: 'trial',
        isActive: true
      });

      // 2. Criar Admin Mestre
      const adminUser: AppUser = {
        id: 'admin_master',
        name: 'Administrador Geral',
        email: email || 'admin@ebd.com',
        password: password || '123456',
        role: 'master_admin',
        churchId: churchId
      };
      await StorageService.saveUser(adminUser);
      
      localStorage.setItem('active_church_context', churchId);
      StorageService.setCurrentUser(adminUser);
      onLogin(adminUser);
    } catch (e: any) {
      setError('Erro ao inicializar banco: ' + e.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    if (!email || !password) {
      setError('Por favor, preencha todos os campos.');
      return;
    }

    setIsLoading(true);

    try {
      const users = await StorageService.getAllUsers();
      
      if (users.length === 0) {
        setIsEmptyDb(true);
        setIsLoading(false);
        return;
      }

      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

      if (user && (!user.password || user.password === password)) {
        if (user.churchId) {
          localStorage.setItem('active_church_context', user.churchId);
        }
        StorageService.setCurrentUser(user);
        onLogin(user);
      } else {
        setError('E-mail ou senha incorretos.');
      }
    } catch (e: any) {
      console.error(e);
      setError('Falha na conexão. Verifique se as tabelas foram criadas no Supabase.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl overflow-hidden animate-fade-in border border-slate-50">
        <div className="relative h-64 flex flex-col items-center justify-center p-8 overflow-hidden">
          {branding?.loginBackgroundUrl ? (
            <div className="absolute inset-0 bg-cover bg-center" style={{ backgroundImage: `url(${branding.loginBackgroundUrl})` }} />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-700 to-slate-900" />
          )}
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]" />
          <div className="z-10 bg-white p-1 rounded-full shadow-2xl mb-4 w-28 h-28 flex items-center justify-center border-4 border-white/20 overflow-hidden">
             {branding?.logoUrl ? (
               <img src={branding.logoUrl} alt="Logo" className="w-full h-full object-contain" />
             ) : (
               <div className="text-4xl font-black text-slate-800">E</div>
             )}
          </div>
          <div className="z-10 text-center">
            <h1 className="text-white font-black text-2xl tracking-tight">EBD Gestor Pro</h1>
            <p className="text-white/90 text-[11px] font-black uppercase tracking-[0.2em] mt-2 drop-shadow-md">
              {branding?.churchName || 'Portal de Gestão EBD'}
            </p>
          </div>
        </div>

        <div className="p-10">
          {isEmptyDb ? (
            <div className="space-y-6 text-center">
              <div className="bg-blue-50 p-6 rounded-3xl border border-blue-100">
                <ShieldCheck className="mx-auto text-blue-600 mb-3" size={32} />
                <h3 className="font-black text-slate-800 uppercase text-xs tracking-widest">Primeiro Acesso</h3>
                <p className="text-slate-500 text-[10px] font-bold mt-2 leading-relaxed">
                  Detectamos que seu banco de dados está vazio. Preencha os campos abaixo para criar seu acesso de Administrador Mestre.
                </p>
              </div>
              <div className="space-y-4 text-left">
                <input 
                  type="email" 
                  value={email} 
                  onChange={e => setEmail(e.target.value)} 
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-800" 
                  placeholder="Seu e-mail de admin" 
                />
                <input 
                  type="password" 
                  value={password} 
                  onChange={e => setPassword(e.target.value)} 
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 px-6 outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-800" 
                  placeholder="Crie uma senha" 
                />
              </div>
              <button 
                onClick={handleBootstrap}
                disabled={isLoading}
                className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest flex items-center justify-center gap-3 shadow-xl active:scale-95 transition-all"
              >
                {isLoading ? <Loader2 className="animate-spin" /> : <><UserPlus size={18} /> Inicializar Sistema</>}
              </button>
            </div>
          ) : (
            <form onSubmit={handleLogin} className="space-y-6">
              {error && (
                <div className="p-4 bg-rose-50 text-rose-600 text-xs font-bold rounded-2xl text-center border border-rose-100">
                  {error}
                </div>
              )}
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-Mail de Acesso</label>
                <div className="relative">
                  <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                  <input 
                    type="email" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-14 pr-6 outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-800 shadow-inner" 
                    placeholder="exemplo@igreja.com" 
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Senha</label>
                <div className="relative">
                  <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                  <input 
                    type="password" 
                    value={password} 
                    onChange={e => setPassword(e.target.value)} 
                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl py-4 pl-14 pr-6 outline-none focus:ring-2 focus:ring-blue-500 font-bold text-slate-800 shadow-inner" 
                    placeholder="••••••" 
                  />
                </div>
              </div>
              <button 
                type="submit" 
                disabled={isLoading} 
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest flex items-center justify-center gap-3 shadow-xl shadow-blue-100 active:scale-95 transition-all"
              >
                {isLoading ? <Loader2 className="animate-spin" /> : <>Entrar no Sistema <ArrowRight size={18} /></>}
              </button>
            </form>
          )}

          {!SUPABASE_CONFIGURED && (
            <div className="mt-8 p-4 bg-amber-50 rounded-2xl border border-amber-100 flex items-start gap-3">
              <div className="w-2 h-2 bg-amber-400 rounded-full mt-1.5 shrink-0" />
              <p className="text-[10px] text-amber-700 font-bold leading-relaxed uppercase">
                Atenção: Modo Offline. Configure SUPABASE_ANON_KEY.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Login;
