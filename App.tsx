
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
import { SUPABASE_CONFIGURED } from './services/supabase';
import { Menu, ShieldAlert, Zap, X, Sparkles, ArrowRight, PlayCircle, AlertTriangle, Building2, Plus, Loader2 } from 'lucide-react';
import { Student, ClassRoom, AttendanceRecord, AppUser, Church, Teacher, ChurchSettings } from './types';

function App() {
  const [currentTab, setCurrentTab] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [user, setUser] = useState<AppUser | null>(null);
  const [currentChurch, setCurrentChurch] = useState<Church | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);
  const [quickChurchName, setQuickChurchName] = useState('');
  const [isCreatingChurch, setIsCreatingChurch] = useState(false);
  
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [classes, setClasses] = useState<ClassRoom[]>([]);
  const [attendance, setAttendance] = useState<AttendanceRecord[]>([]);
  const [settings, setSettings] = useState<ChurchSettings | null>(null);
  const [allUsers, setAllUsers] = useState<AppUser[]>([]);

  const refreshData = async () => {
    if (!SUPABASE_CONFIGURED) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const sessionUser = StorageService.getCurrentUser();
      setUser(sessionUser);
      
      if (sessionUser) {
        const churches = await StorageService.getChurches();
        
        let churchId = sessionUser.role === 'master_admin' 
          ? (localStorage.getItem('active_church_context') || churches[0]?.id)
          : sessionUser.churchId;
        
        if (!churchId && churches.length > 0) {
          churchId = churches[0].id;
          localStorage.setItem('active_church_context', churchId);
        }

        const church = churches.find(c => c.id === churchId);
        setCurrentChurch(church || null);

        if (church) {
          const [studentsData, teachersData, classesData, attendanceData, settingsData, usersData] = await Promise.all([
            StorageService.getStudents(church.id),
            StorageService.getTeachers(church.id),
            StorageService.getClasses(church.id),
            StorageService.getAttendance(church.id),
            StorageService.getSettings(church.id),
            StorageService.getAllUsers()
          ]);

          setStudents(studentsData);
          setTeachers(teachersData);
          setClasses(classesData);
          setAttendance(attendanceData);
          setSettings(settingsData);
          setAllUsers(usersData);

          const hasSeenWelcome = localStorage.getItem(`ebd_welcome_${sessionUser.id}`);
          if (!hasSeenWelcome) {
            setShowWelcome(true);
          }
        } else {
          const usersData = await StorageService.getAllUsers();
          setAllUsers(usersData);
        }
      }
    } catch (e) {
      console.error("Erro ao carregar dados", e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleQuickCreateChurch = async () => {
    if (!quickChurchName.trim() || !user) return;
    setIsCreatingChurch(true);
    try {
      const churchId = 'church_' + Math.random().toString(36).substr(2, 9);
      const newChurch: Church = {
        id: churchId,
        name: quickChurchName.trim(),
        city: '', state: '',
        createdAt: new Date().toISOString(),
        subscriptionStatus: 'trial',
        isActive: true
      };
      await StorageService.saveChurch(newChurch);
      await StorageService.saveSettings({
        churchId, churchName: newChurch.name, address: '', absenceThreshold: 4,
        leadership: { pastorPresidente: '', dirigentes: '', superintendentes: '', secretarios: '', tesoureiro: '' }
      });
      
      // Atualizar o usuário logado para pertencer a esta igreja se ele não tiver uma
      if (!user.churchId) {
        const updatedUser = { ...user, churchId };
        await StorageService.saveUser(updatedUser);
        StorageService.setCurrentUser(updatedUser);
        setUser(updatedUser);
      }

      localStorage.setItem('active_church_context', churchId);
      setQuickChurchName('');
      await refreshData();
    } catch (e) {
      alert("Erro ao criar igreja.");
    } finally {
      setIsCreatingChurch(false);
    }
  };

  const handleLogin = (authenticatedUser: AppUser) => {
    setUser(authenticatedUser);
    refreshData();
  };

  const handleLogout = () => {
    StorageService.setCurrentUser(null);
    setUser(null);
    setCurrentChurch(null);
    setShowWelcome(false);
    setCurrentTab('dashboard');
  };

  const closeWelcome = () => {
    if (user) {
      localStorage.setItem(`ebd_welcome_${user.id}`, 'true');
    }
    setShowWelcome(false);
  };

  const handleSwitchChurch = (id: string) => {
    localStorage.setItem('active_church_context', id);
    setCurrentTab('dashboard');
    refreshData();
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
        <p className="uppercase tracking-[0.2em] text-[10px]">Sincronizando com Supabase...</p>
      </div>
    );
  }

  if (!SUPABASE_CONFIGURED) {
    return (
      <div className="h-screen bg-slate-100 flex flex-col items-center justify-center p-8 text-center">
        <div className="bg-white p-12 rounded-[3rem] shadow-2xl max-w-md space-y-6 border border-rose-100">
           <div className="w-20 h-20 bg-rose-50 text-rose-500 rounded-3xl flex items-center justify-center mx-auto">
             <AlertTriangle size={48} />
           </div>
           <h2 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Configuração Necessária</h2>
           <p className="text-slate-500 font-medium">As chaves do Supabase não foram detectadas.</p>
           <p className="text-[10px] font-bold text-slate-400 uppercase">Verifique o arquivo .env ou a configuração da plataforma.</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  const trial = getTrialStatus();

  const renderContent = () => {
    if (currentTab === 'master') {
      return <MasterAdmin onSwitchChurch={handleSwitchChurch} currentChurchId={currentChurch?.id} userEmail={user.email} />;
    }

    if (!currentChurch) {
      return (
        <div className="py-20 flex flex-col items-center justify-center text-center space-y-8 animate-fade-in max-w-md mx-auto">
           <div className="w-24 h-24 bg-blue-50 text-blue-600 rounded-[2.5rem] flex items-center justify-center shadow-inner">
             <Building2 size={48} />
           </div>
           <div className="space-y-2">
             <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tight leading-none">Crie sua Primeira Igreja</h3>
             <p className="text-slate-500 font-medium">Digite o nome da sua congregação para começar agora mesmo.</p>
           </div>
           <div className="w-full space-y-4">
              <input 
                type="text" 
                value={quickChurchName}
                onChange={e => setQuickChurchName(e.target.value)}
                placeholder="Ex: Assembleia de Deus - Centro"
                className="w-full bg-white border border-slate-200 rounded-2xl p-5 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-600 shadow-sm"
              />
              <button 
                onClick={handleQuickCreateChurch}
                disabled={!quickChurchName.trim() || isCreatingChurch}
                className="w-full bg-slate-900 hover:bg-black text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest flex items-center justify-center gap-3 shadow-xl active:scale-95 transition-all disabled:opacity-50"
              >
                {isCreatingChurch ? <Loader2 className="animate-spin" /> : <><Plus size={20} /> Iniciar Gestão</>}
              </button>
              {user.role === 'master_admin' && (
                <button onClick={() => setCurrentTab('master')} className="text-[10px] font-black uppercase text-slate-400 tracking-widest hover:text-slate-600 transition-colors">
                  Acessar Painel Global de Gestão
                </button>
              )}
           </div>
        </div>
      );
    }

    switch (currentTab) {
      case 'dashboard':
        return <Dashboard students={students} attendance={attendance} classes={classes} trialDays={trial.daysLeft} isTrial={currentChurch.subscriptionStatus === 'trial'} role={user.role} userName={user.name} />;
      case 'registry':
        return <Registry students={students} teachers={teachers} classes={classes} allUsers={allUsers} onUpdate={refreshData} churchId={currentChurch.id} />;
      case 'attendance':
        return <Attendance students={students} classes={classes} teachers={teachers} attendance={attendance} onUpdate={refreshData} churchId={currentChurch.id} />;
      case 'reports':
        return <Reports classes={classes} attendance={attendance} students={students} settings={settings} teachers={teachers} churchId={currentChurch.id} />;
      case 'community':
        return <Community students={students} churchId={currentChurch.id} />;
      case 'certificates':
        return <Certificates students={students} churchId={currentChurch.id} settings={settings} classes={classes} />;
      case 'ai-planner':
        return <AILessonPlanner />;
      case 'subscription':
        return <Subscription churchId={currentChurch.id} subscriptionStatus={currentChurch.subscriptionStatus} onUpdate={refreshData} />;
      case 'settings':
        return <Settings churchId={currentChurch.id} onUpdate={refreshData} user={user} settings={settings} />;
      default:
        return <Dashboard students={students} attendance={attendance} classes={classes} role={user.role} userName={user.name} />;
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
        userEmail={user.email}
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
            ) : currentChurch ? (
              <div className="bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-full border border-emerald-200 text-[10px] font-black uppercase flex items-center gap-1">
                <Zap size={14} /> Versão PLUS
              </div>
            ) : (
              <div className="bg-slate-100 text-slate-400 px-3 py-1.5 rounded-full border border-slate-200 text-[10px] font-black uppercase flex items-center gap-1">
                Sem Igreja Ativa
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
          <div className="max-w-[1600px] mx-auto">
            {renderContent()}
          </div>
        </main>
      </div>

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
              <div className="relative mx-auto w-full aspect-square max-w-[280px]">
                <div className="absolute inset-0 bg-blue-600 rounded-[3rem] rotate-3 shadow-2xl shadow-blue-500/40"></div>
                <div className="absolute inset-0 bg-white rounded-[3rem] -rotate-2 border-8 border-slate-50 overflow-hidden flex flex-col items-center justify-center">
                  <PlayCircle size={64} className="text-blue-600 animate-pulse" />
                  <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/60 to-transparent p-4 flex items-center justify-between text-white">
                    <span className="text-lg font-black tracking-tighter">EBD</span>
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
              </div>

              <button 
                onClick={closeWelcome}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white py-6 rounded-2xl font-black uppercase text-sm tracking-tighter shadow-xl shadow-blue-200 transition-all active:scale-95 flex items-center justify-center gap-3 group"
              >
                Começar Minha Gestão
                <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
