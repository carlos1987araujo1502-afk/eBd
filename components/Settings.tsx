
// Fix: Added missing useMemo import.
import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  Settings as SettingsIcon, Camera, Image as ImageIcon, 
  AlertCircle, Save, Users, UserPlus, Trash2, Edit2,
  Building2, Plus, ChevronDown, X 
} from 'lucide-react';
import { StorageService } from '../services/storage';
import { ChurchSettings, AppUser, Church } from '../types';

interface SettingsProps {
  churchId: string;
  onUpdate: () => void;
  user: AppUser;
  settings: ChurchSettings | null;
}

const Settings: React.FC<SettingsProps> = ({ churchId, onUpdate, user, settings }) => {
  const isSuperAdmin = user.email.toLowerCase() === 'admin@ebd.com';
  const isMasterAdminButNotSuper = user.role === 'master_admin' && !isSuperAdmin;

  // Fix: Initialize form from settings prop instead of async storage call.
  const [settingsForm, setSettingsForm] = useState({
    churchName: '',
    absenceThreshold: 4,
    logoUrl: '',
    loginBackgroundUrl: ''
  });

  const [users, setUsers] = useState<AppUser[]>([]);
  const [churches, setChurches] = useState<Church[]>([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [showChurchModal, setShowChurchModal] = useState(false);
  
  const [userFormData, setUserFormData] = useState<Partial<AppUser>>({
    role: 'church_admin',
    churchId: churchId
  });

  const [churchFormData, setChurchFormData] = useState<Partial<Church>>({
    name: ''
  });

  const logoInputRef = useRef<HTMLInputElement>(null);
  const bgInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (settings) {
      setSettingsForm({
        churchName: settings.churchName || '',
        absenceThreshold: settings.absenceThreshold || 4,
        logoUrl: settings.logoUrl || '',
        loginBackgroundUrl: settings.loginBackgroundUrl || ''
      });
    }
    
    const loadExtraData = async () => {
      const [allUsers, allChurches] = await Promise.all([
        StorageService.getAllUsers(),
        StorageService.getChurches()
      ]);
      setUsers(allUsers);
      setChurches(allChurches);
    };
    loadExtraData();
  }, [settings]);

  const handleSaveSettings = async () => {
    // Fix: Properly spread current settings from prop and handle potential null.
    if (!settings) return;
    const newSettings: ChurchSettings = {
        ...settings,
        churchName: settingsForm.churchName,
        absenceThreshold: settingsForm.absenceThreshold,
        logoUrl: settingsForm.logoUrl,
        loginBackgroundUrl: settingsForm.loginBackgroundUrl
    };
    await StorageService.saveSettings(newSettings);
    alert("Configurações salvas com sucesso!");
    onUpdate();
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'logo' | 'bg') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSettingsForm(prev => ({
          ...prev,
          [type === 'logo' ? 'logoUrl' : 'loginBackgroundUrl']: reader.result as string
        }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateUser = async () => {
    if (!userFormData.name || !userFormData.email || !userFormData.password) {
      alert("Preencha todos os campos obrigatórios.");
      return;
    }

    const newUser: AppUser = {
      id: userFormData.id || 'user_' + Math.random().toString(36).substr(2, 9),
      name: userFormData.name,
      email: userFormData.email,
      password: userFormData.password,
      role: (userFormData.role as any) || 'church_admin',
      churchId: userFormData.churchId || churchId
    };

    await StorageService.saveUser(newUser);
    setShowUserModal(false);
    setUserFormData({ role: 'church_admin', churchId: churchId });
    setUsers(await StorageService.getAllUsers());
    alert(userFormData.id ? "Usuário atualizado!" : "Usuário cadastrado!");
  };

  const handleEditUser = (u: AppUser) => {
    setUserFormData({ ...u });
    setShowUserModal(true);
  };

  const handleDeleteUser = async (id: string) => {
    if (id === 'admin_master') return alert("O administrador principal não pode ser excluído.");
    if (!window.confirm("Confirmar exclusão deste acesso?")) return;
    await StorageService.deleteUser(id);
    setUsers(await StorageService.getAllUsers());
  };

  const handleSaveChurch = async () => {
    if (!churchFormData.name?.trim()) return;
    const newId = churchFormData.id || 'church_' + Math.random().toString(36).substr(2, 9);
    const church: Church = {
      id: newId,
      name: churchFormData.name.trim(),
      city: churchFormData.city || '', 
      state: churchFormData.state || '',
      createdAt: churchFormData.createdAt || new Date().toISOString(),
      subscriptionStatus: churchFormData.subscriptionStatus || 'trial',
      isActive: churchFormData.isActive !== undefined ? churchFormData.isActive : true
    };
    await StorageService.saveChurch(church);
    setChurches(await StorageService.getChurches());
    setShowChurchModal(false);
    setChurchFormData({ name: '' });
    alert(churchFormData.id ? "Congregação atualizada!" : "Congregação criada!");
  };

  const handleEditChurch = (c: Church) => {
    setChurchFormData({ ...c });
    setShowChurchModal(true);
  };

  const handleDeleteChurch = async (id: string) => {
    if (id === 'church_main') return alert("A igreja principal não pode ser excluída.");
    if (!window.confirm("Confirmar exclusão definitiva desta igreja? Todos os dados vinculados serão perdidos.")) return;
    await StorageService.deleteChurch(id);
    setChurches(await StorageService.getChurches());
  };

  const filteredUsers = useMemo(() => {
    if (isSuperAdmin || isMasterAdminButNotSuper) return users;
    return users.filter(u => u.churchId === churchId);
  }, [users, isSuperAdmin, isMasterAdminButNotSuper, churchId]);

  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-fade-in pb-20">
      <div className="flex items-center gap-4 mb-2">
        <div className="w-12 h-12 bg-slate-900 rounded-2xl flex items-center justify-center text-white shadow-lg"><SettingsIcon size={24} /></div>
        <div><h2 className="text-2xl font-black text-slate-800 tracking-tight">Painel de Configurações</h2><p className="text-slate-500 text-sm">Gerencie sua unidade, usuários e identidade visual.</p></div>
      </div>

      <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-200 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tighter flex items-center gap-2"><ImageIcon className="text-blue-600" size={20} />Identidade Visual</h3>
              <div className="space-y-4">
                  <div><label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Nome da Unidade</label><input type="text" value={settingsForm.churchName} onChange={e => setSettingsForm({...settingsForm, churchName: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-xl p-4 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 transition-all" placeholder="Ex: AD Brás - Sede Regional"/></div>
                  <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2"><label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Logo</label><div onClick={() => logoInputRef.current?.click()} className="h-32 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center cursor-pointer overflow-hidden group relative">{settingsForm.logoUrl ? <img src={settingsForm.logoUrl} className="w-full h-full object-contain p-2" alt="Logo" /> : <Camera className="text-slate-300" size={32} />}<div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold uppercase">Trocar Logo</div></div><input type="file" ref={logoInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'logo')} /></div>
                      <div className="space-y-2"><label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">Fundo Login</label><div onClick={() => bgInputRef.current?.click()} className="h-32 bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center cursor-pointer overflow-hidden group relative">{settingsForm.loginBackgroundUrl ? <img src={settingsForm.loginBackgroundUrl} className="w-full h-full object-cover" alt="Background" /> : <ImageIcon className="text-slate-300" size={32} />}<div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold uppercase text-center p-2">Trocar Fundo</div></div><input type="file" ref={bgInputRef} className="hidden" accept="image/*" onChange={(e) => handleImageUpload(e, 'bg')} /></div>
                  </div>
              </div>
          </div>
          <div className="space-y-6">
              <h3 className="text-lg font-black text-slate-800 uppercase tracking-tighter flex items-center gap-2"><AlertCircle className="text-orange-600" size={20} />Regras de Chamada</h3>
              <div className="bg-slate-50 p-6 rounded-2xl border border-slate-100 space-y-4"><div><label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Limite de Faltas Seguidas</label><input type="number" value={settingsForm.absenceThreshold} onChange={e => setSettingsForm({...settingsForm, absenceThreshold: parseInt(e.target.value) || 1})} className="w-24 bg-white border border-slate-200 rounded-xl p-4 font-black text-slate-800 outline-none focus:ring-2 focus:ring-blue-500" /></div></div>
              <button onClick={handleSaveSettings} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl active:scale-95 transition-all flex items-center justify-center gap-3"><Save size={18} /> Salvar Alterações Visuais</button>
          </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
        <div className="p-8 border-b border-slate-100 flex items-center justify-between flex-wrap gap-4 bg-slate-50/50">
          <div><h3 className="text-lg font-black text-slate-800 uppercase tracking-tighter flex items-center gap-2"><Users className="text-purple-600" size={20} />Gestão de Acessos</h3><p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Controle quem pode acessar o sistema nesta unidade.</p></div>
          <button onClick={() => { setUserFormData({ role: 'church_admin', churchId }); setShowUserModal(true); }} className="bg-purple-600 hover:bg-purple-700 text-white px-6 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-lg active:scale-95 flex items-center gap-2 transition-all"><UserPlus size={18} /> Novo Usuário</button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-widest">
              <tr><th className="px-8 py-5">Nome</th><th className="px-8 py-5">Login / E-mail</th><th className="px-8 py-5">Cargo</th><th className="px-8 py-5 text-right">Ações</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredUsers.map(u => (
                <tr key={u.id} className="hover:bg-slate-50 transition-colors">
                  <td className="px-8 py-5 font-black text-slate-800 text-xs uppercase">{u.name}</td>
                  <td className="px-8 py-5 text-xs font-bold text-slate-500">{u.email}</td>
                  <td className="px-8 py-5"><span className="text-[9px] font-black uppercase px-3 py-1 bg-slate-100 rounded-md text-slate-500">{u.role}</span></td>
                  <td className="px-8 py-5 text-right"><div className="flex justify-end gap-2"><button onClick={() => handleEditUser(u)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-xl transition-all"><Edit2 size={16}/></button><button onClick={() => handleDeleteUser(u.id)} className="p-2 text-red-400 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={16}/></button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {isMasterAdminButNotSuper && (
        <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-200 overflow-hidden">
          <div className="p-8 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 flex-wrap gap-4">
             <div><h3 className="text-lg font-black text-slate-800 uppercase tracking-tighter flex items-center gap-2"><Building2 className="text-emerald-600" size={20} />Gestão de Congregações</h3><p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Adicione novas igrejas sob sua supervisão regional.</p></div>
             <button onClick={() => { setChurchFormData({ name: '' }); setShowChurchModal(true); }} className="bg-emerald-600 text-white px-6 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest shadow-lg active:scale-95 flex items-center gap-2 transition-all"><Plus size={18} /> Nova Igreja</button>
          </div>
          <div className="divide-y divide-slate-100">
            {churches.map(c => (
              <div key={c.id} className="px-8 py-5 flex items-center justify-between hover:bg-slate-50 transition-all">
                <span className="font-black text-slate-700 text-xs uppercase">{c.name}</span>
                <div className="flex gap-2"><button onClick={() => handleEditChurch(c)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-xl transition-all"><Edit2 size={16}/></button><button onClick={() => handleDeleteChurch(c.id)} className="p-2 text-red-400 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={16}/></button></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {showUserModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-fade-in">
           <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-md w-full p-10 border border-slate-100">
              <div className="flex justify-between items-center mb-8"><h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">{userFormData.id ? 'Editar Usuário' : 'Novo Usuário'}</h3><button onClick={() => setShowUserModal(false)} className="text-slate-400 hover:text-slate-600"><X size={24}/></button></div>
              <div className="space-y-5">
                 <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome Completo</label><input type="text" value={userFormData.name || ''} onChange={e => setUserFormData({...userFormData, name: e.target.value})} placeholder="Ex: Pr. João da Silva" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-purple-500 shadow-inner" /></div>
                 <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-mail (Login)</label><input type="email" value={userFormData.email || ''} onChange={e => setUserFormData({...userFormData, email: e.target.value})} placeholder="secretaria@igreja.com.br" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-purple-500 shadow-inner" /></div>
                 <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Senha Provisória</label><input type="text" value={userFormData.password || ''} onChange={e => setUserFormData({...userFormData, password: e.target.value})} placeholder="Crie uma senha de acesso" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-purple-500 shadow-inner" /></div>
                 <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tipo de Acesso</label><div className="relative"><select value={userFormData.role || 'church_admin'} onChange={e => setUserFormData({...userFormData, role: e.target.value as any})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none appearance-none shadow-inner"><option value="church_admin">Administrador de Igreja</option><option value="user">Usuário Comum / Professor</option>{isMasterAdminButNotSuper && <option value="master_admin">Administrador Regional</option>}</select><ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={18}/></div></div>
                 <button onClick={handleCreateUser} className="w-full bg-slate-900 hover:bg-black text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl mt-4 transition-all">{userFormData.id ? 'Salvar Alterações' : 'Criar Acesso Completo'}</button>
              </div>
           </div>
        </div>
      )}

      {showChurchModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-fade-in">
           <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-md w-full p-10 border border-slate-100">
              <div className="flex justify-between items-center mb-8"><h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">{churchFormData.id ? 'Editar Congregação' : 'Nova Congregação'}</h3><button onClick={() => setShowChurchModal(false)} className="text-slate-400 hover:text-slate-600"><X size={24}/></button></div>
              <div className="space-y-5">
                 <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome da Congregação</label><input type="text" value={churchFormData.name || ''} onChange={e => setChurchFormData({...churchFormData, name: e.target.value})} placeholder="Ex: AD Centro" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500 shadow-inner"/></div>
                 <button onClick={handleSaveChurch} className="w-full bg-slate-900 hover:bg-black text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl active:scale-95 mt-4 transition-all">Confirmar Registro</button>
              </div>
           </div>
        </div>
      )}

      <div className="text-center py-8 opacity-40"><p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">EBD Gestor PRO - {new Date().getFullYear()}</p><p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em]">Painel de Controle da Unidade Local</p></div>
    </div>
  );
};

export default Settings;
