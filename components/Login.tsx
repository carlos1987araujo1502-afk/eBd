
import React, { useState, useMemo } from 'react';
import { Mail, Lock, ArrowRight } from 'lucide-react';
import { StorageService } from '../services/storage';
import { AppUser } from '../types';

interface LoginProps {
  onLogin: (user: AppUser) => void;
}

const Login: React.FC<LoginProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  // Lógica atualizada: Recupera as configurações baseadas na última igreja acessada (Contexto Ativo)
  const brandingSettings = useMemo(() => {
    // 1. Tenta recuperar o ID da última igreja ativa do localStorage
    const lastActiveContext = localStorage.getItem('active_church_context');
    const allChurches = StorageService.getChurches();

    let targetChurchId = 'church_main';

    if (lastActiveContext) {
      // Verifica se a igreja do contexto ainda existe
      const churchExists = allChurches.find(c => c.id === lastActiveContext);
      if (churchExists) {
        targetChurchId = lastActiveContext;
      }
    } else if (allChurches.length > 0) {
      // Se não houver contexto, tenta pegar a primeira da lista caso church_main não exista
      const mainExists = allChurches.find(c => c.id === 'church_main');
      if (!mainExists) {
        targetChurchId = allChurches[0].id;
      }
    }

    return StorageService.getSettings(targetChurchId);
  }, []);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Por favor, preencha todos os campos.');
      return;
    }

    const users = StorageService.getAllUsers();
    const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());

    if (user && (!user.password || user.password === password)) {
      // Se o usuário tem uma igreja vinculada, definimos ela como contexto ativo ao logar
      if (user.churchId) {
        localStorage.setItem('active_church_context', user.churchId);
      }
      StorageService.setCurrentUser(user);
      onLogin(user);
    } else {
      setError('Credenciais inválidas. Verifique seu e-mail e senha.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 font-['Inter']">
      <div className="max-w-md w-full bg-white rounded-[2.5rem] shadow-2xl overflow-hidden animate-fade-in border border-slate-50">
        
        {/* Header with Background Image Overlay */}
        <div className="relative h-64 flex flex-col items-center justify-center p-8 overflow-hidden">
          {/* Background Image / Placeholder */}
          {brandingSettings.loginBackgroundUrl ? (
            <div 
              className="absolute inset-0 bg-cover bg-center transition-all duration-1000"
              style={{ backgroundImage: `url(${brandingSettings.loginBackgroundUrl})` }}
            />
          ) : (
            <div className="absolute inset-0 bg-gradient-to-br from-slate-600 to-slate-800" />
          )}
          
          {/* Dark Overlay for Readability */}
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[1px]" />

          {/* Logo Content */}
          <div className="z-10 bg-white p-1 rounded-full shadow-2xl mb-4 w-28 h-28 flex items-center justify-center border-4 border-white/20 overflow-hidden group">
            <div className="w-full h-full bg-slate-50 rounded-full flex items-center justify-center p-3 relative overflow-hidden">
               {brandingSettings.logoUrl ? (
                 <img src={brandingSettings.logoUrl} alt="Logo" className="w-full h-full object-contain" />
               ) : (
                 <img src="https://api.iconify.design/twemoji:dove.svg" alt="Logo" className="w-14 h-14 opacity-80" />
               )}
            </div>
          </div>
          <div className="z-10 text-center">
            <h1 className="text-white font-black text-2xl tracking-tight shadow-sm">EBD Gestor Pro</h1>
            <p className="text-white/90 text-[11px] font-black uppercase tracking-[0.2em] mt-2 drop-shadow-md px-4 leading-relaxed">
              {brandingSettings.churchName || 'Sua Igreja Aqui'}
            </p>
          </div>
        </div>

        <div className="p-10">
          <div className="text-center mb-8">
            <h2 className="text-xl font-black text-slate-800 uppercase tracking-tight">Área Restrita</h2>
            <p className="text-slate-400 text-xs font-medium mt-1">Insira suas credenciais para acessar o painel.</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-rose-50 border border-rose-100 text-rose-600 text-xs font-bold rounded-2xl animate-pulse text-center">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-Mail de Acesso</label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="email" 
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-4 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black transition-all shadow-inner"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Senha</label>
              <div className="relative">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                  type="password" 
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••"
                  className="w-full bg-white border border-slate-200 rounded-2xl py-4 pl-12 pr-4 outline-none focus:ring-2 focus:ring-blue-500 font-medium text-black transition-all shadow-inner"
                />
              </div>
            </div>

            <button 
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-700 text-white py-5 rounded-2xl font-black uppercase text-sm tracking-tighter flex items-center justify-center gap-2 shadow-xl shadow-blue-200 transition-all active:scale-95 group mt-8"
            >
              Entrar no Sistema
              <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
            </button>
          </form>

          <div className="mt-8 text-center">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Acesso exclusivo para administradores e secretários cadastrados.
            </p>
          </div>
        </div>
      </div>

      <div className="fixed bottom-6 text-center opacity-30 pointer-events-none">
        <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">EBD Gestor PRO - Sistema de Gestão Inteligente</p>
      </div>
    </div>
  );
};

export default Login;
