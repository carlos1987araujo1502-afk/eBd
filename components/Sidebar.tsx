
import React from 'react';
import { 
  LayoutDashboard, Users, BookCheck, PieChart, Sparkles, 
  LogOut, MessageCircleHeart, ShieldAlert,
  Settings, Award, Gem, GraduationCap
} from 'lucide-react';

interface SidebarProps {
  currentTab: string;
  onNavigate: (tab: string) => void;
  isOpen: boolean;
  toggleSidebar: () => void;
  isMaster?: boolean;
  churchName?: string;
  onLogout: () => void;
  isPlus?: boolean;
  userEmail?: string;
}

const Sidebar: React.FC<SidebarProps> = ({ 
  currentTab, onNavigate, isOpen, toggleSidebar, 
  isMaster, churchName, onLogout, isPlus, userEmail 
}) => {
  const isSuperAdmin = userEmail?.toLowerCase() === 'admin@ebd.com';

  const NavItem = ({ id, label, icon, color = "text-slate-400", badge }: { id: string, label: string, icon: React.ReactNode, color?: string, badge?: string }) => (
    <button
      onClick={() => { onNavigate(id); if (window.innerWidth < 768) toggleSidebar(); }}
      className={`w-full flex items-center gap-3 px-5 py-3.5 rounded-2xl transition-all font-bold relative group ${
        currentTab === id 
          ? 'bg-blue-600 text-white shadow-xl shadow-blue-900/40' 
          : `${color} hover:bg-white/10 hover:text-white`
      }`}
    >
      <div className={`${currentTab === id ? 'text-white' : ''} transition-colors`}>
        {icon}
      </div>
      <span className="text-sm tracking-tight">{label}</span>
      {badge && (
        <span className={`ml-auto text-[8px] font-black px-2 py-0.5 rounded-lg border ${currentTab === id ? 'bg-white text-blue-600 border-white' : 'bg-blue-600/20 text-blue-400 border-blue-600/30'}`}>
          {badge}
        </span>
      )}
      {currentTab === id && (
        <div className="absolute -left-1 w-1.5 h-6 bg-white rounded-full" />
      )}
    </button>
  );

  return (
    <>
      <div 
        className={`fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={toggleSidebar}
      />

      <div className={`fixed inset-y-0 left-0 z-50 w-72 sidebar-glass text-white transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:h-screen ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-8 flex flex-col h-full">
          <div className="flex items-center gap-4 mb-12">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-700 rounded-2xl flex items-center justify-center font-black text-2xl shadow-2xl shadow-blue-500/50">
              E
            </div>
            <div>
              <h1 className="text-xl font-black tracking-tighter leading-none">EBD Gestor</h1>
              <p className="text-[10px] text-blue-400 font-black uppercase tracking-[0.2em] mt-1.5">{isPlus ? 'PLUS EDITION' : 'PRO EDITION'}</p>
            </div>
          </div>

          <nav className="space-y-2 flex-1 overflow-y-auto custom-scrollbar pr-2">
            <NavItem id="dashboard" label="Visão Geral" icon={<LayoutDashboard size={20} />} />
            <NavItem id="attendance" label="Frequência" icon={<BookCheck size={20} />} />
            <NavItem id="community" label="Mural da EBD" icon={<MessageCircleHeart size={20} />} color="text-pink-400" />
            <NavItem id="registry" label="Cadastros" icon={<GraduationCap size={20} />} />
            <NavItem id="reports" label="Relatórios" icon={<PieChart size={20} />} />
            <NavItem id="certificates" label="Certificados" icon={<Award size={20} />} color="text-amber-400" />
            
            <div className="pt-10 pb-3">
              <p className="px-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Recursos Plus</p>
            </div>
            <NavItem id="ai-planner" label="Planejador IA" icon={<Sparkles size={20} />} color="text-blue-400" />
            <NavItem id="subscription" label="Assinatura" icon={<Gem size={20} />} color="text-emerald-400" badge={isPlus ? "ATIVO" : "NOVO"} />

            <div className="pt-10 pb-3">
              <p className="px-5 text-[10px] font-black text-slate-500 uppercase tracking-[0.3em]">Geral</p>
            </div>
            <NavItem id="settings" label="Configurações" icon={<Settings size={20} />} color="text-slate-500" />

            {isSuperAdmin && (
              <>
                <div className="pt-10 pb-3">
                  <p className="px-5 text-[10px] font-black text-rose-500 uppercase tracking-[0.3em]">SaaS Master</p>
                </div>
                <NavItem id="master" label="Gestão Global" icon={<ShieldAlert size={20} />} color="text-rose-400" />
              </>
            )}
          </nav>

          <div className="mt-auto pt-8 border-t border-slate-800/50">
            <div className="bg-white/5 backdrop-blur-md p-5 rounded-2xl mb-6 border border-white/5">
              <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-1.5">Contexto Atual</p>
              <p className="text-xs font-black text-slate-200 truncate leading-tight">{churchName || 'Unidade Local'}</p>
            </div>
            <button 
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-5 py-4 text-slate-400 hover:text-white transition-all rounded-2xl hover:bg-rose-500/10 group font-bold"
            >
              <LogOut size={20} className="group-hover:text-rose-400" />
              <span className="text-sm">Sair do Sistema</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
