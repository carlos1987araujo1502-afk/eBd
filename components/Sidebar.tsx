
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

  const NavItem = ({ id, label, icon, color = "text-gray-400", badge }: { id: string, label: string, icon: React.ReactNode, color?: string, badge?: string }) => (
    <button
      onClick={() => { onNavigate(id); if (window.innerWidth < 768) toggleSidebar(); }}
      className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all font-medium relative group ${
        currentTab === id 
          ? 'bg-blue-600 text-white shadow-lg' 
          : `${color} hover:bg-gray-800 hover:text-white`
      }`}
    >
      <div className={`${currentTab === id ? 'text-white' : ''} transition-colors`}>
        {icon}
      </div>
      <span className="text-sm">{label}</span>
      {badge && (
        <span className={`ml-auto text-[8px] font-black px-1.5 py-0.5 rounded-md ${currentTab === id ? 'bg-white text-blue-600' : 'bg-blue-600 text-white'}`}>
          {badge}
        </span>
      )}
      {currentTab === id && (
        <div className="absolute left-0 w-1 h-6 bg-white rounded-r-full" />
      )}
    </button>
  );

  return (
    <>
      <div 
        className={`fixed inset-0 bg-black/60 backdrop-blur-sm z-40 md:hidden transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        onClick={toggleSidebar}
      />

      <div className={`fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white transform transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:h-screen ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 flex flex-col h-full">
          <div className="flex items-center gap-3 mb-10">
            <div className="w-10 h-10 bg-blue-600 rounded-xl flex items-center justify-center font-black text-xl shadow-lg shadow-blue-900/40">
              E
            </div>
            <div>
              <h1 className="text-lg font-black tracking-tight leading-none">EBD Gestor</h1>
              <p className="text-[10px] text-blue-400 font-bold uppercase tracking-widest mt-1">{isPlus ? 'PLUS EDITION' : 'PRO EDITION'}</p>
            </div>
          </div>

          <nav className="space-y-1.5 flex-1 overflow-y-auto custom-scrollbar">
            <NavItem id="dashboard" label="Visão Geral" icon={<LayoutDashboard size={20} />} />
            <NavItem id="attendance" label="Frequência" icon={<BookCheck size={20} />} />
            <NavItem id="community" label="Mural da EBD" icon={<MessageCircleHeart size={20} className="text-pink-400" />} />
            <NavItem id="registry" label="Cadastros" icon={<GraduationCap size={20} />} />
            <NavItem id="reports" label="Relatórios" icon={<PieChart size={20} />} />
            <NavItem id="certificates" label="Certificados" icon={<Award size={20} className="text-yellow-400" />} />
            
            <div className="pt-6 pb-2">
              <p className="px-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Plus</p>
            </div>
            <NavItem id="ai-planner" label="Planejador IA" icon={<Sparkles size={20} className="text-yellow-400" />} />
            <NavItem id="subscription" label="Assinatura" icon={<Gem size={20} className="text-emerald-400" />} badge={isPlus ? "ATIVO" : "NOVO"} />

            <div className="pt-6 pb-2">
              <p className="px-4 text-[10px] font-black text-slate-500 uppercase tracking-[0.2em]">Configurações</p>
            </div>
            <NavItem id="settings" label="Configurações" icon={<Settings size={20} className="text-slate-400" />} />

            {isSuperAdmin && (
              <>
                <div className="pt-6 pb-2">
                  <p className="px-4 text-[10px] font-black text-red-500 uppercase tracking-[0.2em]">Administração SaaS</p>
                </div>
                <NavItem id="master" label="Gestão Global" icon={<ShieldAlert size={20} />} color="text-red-400" />
              </>
            )}
          </nav>

          <div className="mt-auto pt-6 border-t border-slate-800">
            <div className="bg-slate-800/50 p-4 rounded-xl mb-4">
              <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1">Contexto Atual</p>
              <p className="text-xs font-bold text-slate-200 truncate">{churchName || 'Carregando...'}</p>
            </div>
            <button 
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-4 py-3 text-slate-400 hover:text-white transition-colors rounded-xl hover:bg-red-500/10 group"
            >
              <LogOut size={20} className="group-hover:text-red-400" />
              <span className="text-sm font-medium">Sair do Sistema</span>
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default Sidebar;
