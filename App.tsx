
import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import Registry from './components/Registry';
import Attendance from './components/Attendance';
import Reports from './components/Reports';
import Community from './components/Community';
import AILessonPlanner from './components/AILessonPlanner';
import MasterAdmin from './components/MasterAdmin';
import Certificates from './components/Certificates';
import Settings from './components/Settings';
import Login from './components/Login';
import Subscription from './components/Subscription';
import { StorageService } from './services/storage';
import { Menu, ShieldAlert, XCircle, Ban, Zap, X, Sparkles, ArrowRight, PlayCircle } from 'lucide-react';
import { Student, ClassRoom, AttendanceRecord, AppUser, Church, Teacher } from './types';

function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);
  const [currentChurch, setCurrentChurch] = useState<Church | null>(null);
  const [activationKey, setActivationKey] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);
  
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);

  const refreshData = () => {
    const sessionUser = StorageService.getCurrentUser();
    setUser(sessionUser);
    
    if (sessionUser) {
      const churches = StorageService.getChurches();
      const churchId = sessionUser.role === 'master_admin' 
        ? (localStorage.getItem('active_church_context') || churches[0]?.id)
        : sessionUser.churchId;
      
      const church = churches.find(c => c.id === churchId);
      setCurrentChurch(church || null);

      if (church) {
        setStudents(StorageService.getStudents(church.id));
        setTeachers(StorageService.getTeachers(church.id));
        setClasses(StorageService.getClasses(church.id));
        setAttendance(StorageService.getAttendance(church.id));

        // Lógica de Primeiro Acesso
        const hasSeenWelcome = localStorage.getItem(`ebd_welcome_${sessionUser.id}`);
        if (!hasSeenWelcome) {
          setShowWelcome(true);
        }
      }
    }
    setIsLoading(false);
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleLogin = (authenticatedUser: AppUser) => {
    setUser(authenticatedUser);
    refreshData();
  };

  const handleLogout = () => {
    StorageService.setCurrentUser(null);
    setUser(null);
    setCurrentChurch(null);
    setShowWelcome(false);
  };

  const closeWelcome = () => {
    if (user) {
      localStorage.setItem(`ebd_welcome_${user.id}`, 'true');
    }
    setShowWelcome(false);
  };

  const handleSwitchChurch = (id: string) => {
    localStorage.setItem('active_church_context', id);
    refreshData();
  };

  const handleActivate = () => {
    if (currentChurch && StorageService.useAccessKey(activationKey, currentChurch.id)) {
      setActivationKey('');
      refreshData();
      alert('Glória a Deus! Sua assinatura Premium foi ativada com sucesso.');
    } else {
      alert('Chave inválida. Certifique-se de que a chave está correta e ainda não foi utilizada.');
    }
  };

  const getTrialStatus = () => {
    if (!currentChurch || currentChurch.subscriptionStatus === 'active') return { expired: false, daysLeft: 7 };
    const created = new Date(currentChurch.createdAt).getTime();
    const now = new Date().getTime();
    const diff = Math.ceil((created + (7 * 24 * 60 * 60 * 1000) - now) / (1000 * 60 * 60 * 24));
    return { expired: diff <= 0, daysLeft: Math.max(0, diff) };
  };

  if (isLoading) {
    return (
      <div className="h-screen bg-slate-50 flex flex-col items-center justify-center font-black text-slate-400 gap-4">
        <div className="w-12 h-12 border-4 border-slate-200 border-t-blue-600 rounded-full animate-spin"></div>
        <p className="uppercase tracking-[0.2em] text-[10px]">Iniciando EBD Gestor Pro...</p>
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  if (user.role !== 'master_admin' && currentChurch && currentChurch.isActive === false) {
    return (
      <div className="h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl max-w-lg w-full text-center border border-slate-200">
          <div className="w-20 h-20 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-inner">
            <Ban size={40} />
          </div>
          <h2 className="text-3xl font-black text-slate-800 mb-4 tracking-tight">Acesso Suspenso</h2>
          <p className="text-slate-600 mb-8 leading-relaxed font-medium">
            O acesso para esta igreja foi temporariamente suspenso pelo administrador do sistema.
            Por favor, entre em contato com o suporte para regularizar sua situação.
          </p>
          <button onClick={handleLogout} className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-2xl transition-all shadow-xl active:scale-95 uppercase tracking-tighter">Sair do Sistema</button>
        </div>
      </div>
    );
  }

  const trial = getTrialStatus();

  if (user.role !== 'master_admin' && trial.expired && currentChurch?.subscriptionStatus !== 'active') {
    return (
      <div className="h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white p-10 rounded-[2.5rem] shadow-2xl max-w-lg w-full text-center border border-slate-200">
          <div className="w-20 h-20 bg-red-100 text-red-600 rounded-2xl flex items-center justify-center mx-auto mb-8 shadow-inner">
            <XCircle size={40} />
          </div>
          <h2 className="text-3xl font-black text-slate-800 mb-4 tracking-tight">Acesso Bloqueado</h2>
          <p className="text-slate-600 mb-8 leading-relaxed font-medium">
            A paz do Senhor. O período de avaliação de <b>7 dias</b> expirou. 
            Insira sua chave de acesso para continuar gerenciando os dados da sua EBD com excelência.
          </p>
          <div className="space-y-4">
            <input 
              type="text"
              placeholder="Cole aqui sua chave de ativação"
              value={activationKey}
              onChange={(e) => setActivationKey(e.target.value.toUpperCase().trim())}
              className="w-full px-6 py-4 bg-white border-2 border-slate-200 rounded-2xl focus:border-blue-500 outline-none text-center font-mono tracking-widest font-black text-black shadow-inner"
            />
            <button 
              onClick={handleActivate}
              className="w-full bg-slate-900 hover:bg-black text-white font-black py-4 rounded-2xl transition-all shadow-xl active:scale-95 uppercase tracking-tighter"
            >
              Ativar Licença
            </button>
            <button 
              onClick={() => setCurrentTab('subscription')}
              className="w-full bg-blue-50 text-blue-600 font-black py-4 rounded-2xl transition-all hover:bg-blue-100 uppercase tracking-tighter"
            >
              Comprar Nova Chave
            </button>
            <button onClick={handleLogout} className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-4 hover:text-slate-600">Sair do Sistema</button>
          </div>
        </div>
      </div>
    );
  }

  const renderContent = () => {
    if (!currentChurch) return <div className="p-20 text-center font-black text-slate-300">Igreja não encontrada.</div>;

    switch (currentTab) {
      case 'dashboard':
        return <Dashboard students={students} attendance={attendance} classes={classes} trialDays={trial.daysLeft} isTrial={currentChurch.subscriptionStatus === 'trial'} role={user.role} />;
      case 'registry':
        return <Registry students={students} teachers={teachers} classes={classes} onUpdate={refreshData} churchId={currentChurch.id} />;
      case 'attendance':
        return <Attendance students={students} classes={classes} onUpdate={refreshData} churchId={currentChurch.id} />;
      case 'reports':
        return <Reports classes={classes} attendance={attendance} students={students} churchId={currentChurch.id} />;
      case 'community':
        return <Community students={students} churchId={currentChurch.id} />;
      case 'certificates':
        return <Certificates students={students} churchId={currentChurch.id} />;
      case 'ai-planner':
        return <AILessonPlanner />;
      case 'subscription':
        return <Subscription churchId={currentChurch.id} subscriptionStatus={currentChurch.subscriptionStatus} onUpdate={refreshData} />;
      case 'settings':
        return <Settings churchId={currentChurch.id} onUpdate={refreshData} />;
      case 'master':
        return <MasterAdmin onSwitchChurch={handleSwitchChurch} currentChurchId={currentChurch.id} />;
      default:
        return <Dashboard students={students} attendance={attendance} classes={classes} role={user.role} />;
    }
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      <Sidebar 
        currentTab={currentTab} 
        onNavigate={setCurrentTab} 
        isOpen={sidebarOpen}
        toggleSidebar={() => setSidebarOpen(!sidebarOpen)}
        isMaster={user.role === 'master_admin'}
        churchName={currentChurch?.name}
        onLogout={handleLogout}
        isPlus={currentChurch?.subscriptionStatus === 'active'}
      />

      <div className="flex-1 flex flex-col overflow-hidden">
        <header className="bg-white border-b border-slate-200 p-4 flex items-center justify-between md:px-8">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(true)} className="md:hidden text-slate-600 p-2 hover:bg-slate-100 rounded-lg">
              <Menu size={20} />
            </button>
            <div className="flex items-center gap-2">
              <h1 className="font-black text-slate-800 text-sm hidden sm:block uppercase tracking-tight">EBD Gestor PRO</h1>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {currentChurch?.subscriptionStatus === 'trial' ? (
              <div className={`bg-blue-50 text-blue-600 px-3 py-1.5 rounded-full border border-blue-200 text-[10px] font-black uppercase flex items-center gap-1 ${trial.daysLeft <= 3 ? 'animate-pulse bg-red-50 text-red-600 border-red-200' : ''}`}>
                <ShieldAlert size={14} /> {trial.daysLeft} Dias de Trial
              </div>
            ) : (
              <div className="bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-full border border-emerald-200 text-[10px] font-black uppercase flex items-center gap-1">
                <Zap size={14} /> Versão PLUS
              </div>
            )}
            <div className="flex items-center gap-3 pl-4 border-l border-slate-100">
              <div className="text-right hidden sm:block">
                <p className="text-xs font-black text-slate-800 leading-none">{user.name}</p>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{user.role}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-4 md:p-8">
          <div className="max-w-7xl mx-auto">
            {renderContent()}
          </div>
        </main>
      </div>

      {/* MODAL DE BOAS-VINDAS (PRIMEIRO ACESSO) */}
      {showWelcome && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-slate-900/90 backdrop-blur-md animate-fade-in">
          <div className="bg-white w-full max-w-lg rounded-[3rem] shadow-2xl overflow-hidden relative border border-white/20">
            <button 
              onClick={closeWelcome}
              className="absolute top-6 right-6 text-slate-400 hover:text-slate-600 p-2 bg-slate-50 rounded-full transition-all z-10"
            >
              <X size={20} />
            </button>

            <div className="p-10 text-center space-y-8">
              {/* EBD Introduction Video Container */}
              <div className="relative mx-auto w-full aspect-square max-w-[280px]">
                <div className="absolute inset-0 bg-blue-600 rounded-[3rem] rotate-3 shadow-2xl shadow-blue-500/40"></div>
                <div className="absolute inset-0 bg-white rounded-[3rem] -rotate-2 border-8 border-slate-50 overflow-hidden flex flex-col items-center justify-center">
                  <video 
                    className="w-full h-full object-cover"
                    autoPlay 
                    muted 
                    loop 
                    playsInline
                    poster="https://api.iconify.design/fluent-emoji-flat:open-book.svg"
                  >
                    <source src="https://generativelanguage.googleapis.com/v1beta/files/e0lyq9onmgy9" type="video/mp4" />
                    Seu navegador não suporta vídeos.
                  </video>
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-4 flex items-center justify-between text-white">
                    <span className="text-lg font-black tracking-tighter">EBD</span>
                    <PlayCircle size={20} className="animate-pulse" />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <div className="inline-flex items-center gap-2 bg-emerald-50 text-emerald-600 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest">
                  <Sparkles size={14} /> Bem-vindo(a) ao Futuro
                </div>
                <h2 className="text-4xl font-black text-slate-800 tracking-tighter leading-none">
                  A Paz do Senhor, <br/>
                  <span className="text-blue-600">{user?.name.split(' ')[0]}!</span>
                </h2>
                <p className="text-slate-500 font-medium leading-relaxed max-w-sm mx-auto">
                  Estamos muito felizes em ter você aqui. O <b>EBD Gestor PRO</b> foi criado para levar excelência e organização à sua Escola Bíblica.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4 text-left">
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[10px] font-black text-blue-600 uppercase mb-1">Inovação</p>
                  <p className="text-xs font-bold text-slate-700 leading-tight">Use Inteligência Artificial para seus esboços.</p>
                </div>
                <div className="bg-slate-50 p-4 rounded-2xl border border-slate-100">
                  <p className="text-[10px] font-black text-orange-600 uppercase mb-1">Precisão</p>
                  <p className="text-xs font-bold text-slate-700 leading-tight">Relatórios e Rankings automáticos em PDF.</p>
                </div>
              </div>

              <button 
                onClick={closeWelcome}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-6 rounded-2xl font-black uppercase text-sm tracking-tighter shadow-xl shadow-blue-200 transition-all active:scale-95 flex items-center justify-center gap-3 group"
              >
                Começar Minha Gestão
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </button>
              
              <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                © {new Date().getFullYear()} EBD Gestor Pro - Carlos Alves de Araujo
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
