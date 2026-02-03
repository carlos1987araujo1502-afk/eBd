
import React, { useState, useEffect, useMemo } from 'react';
import { StorageService } from '../services/storage';
import { Church, AccessKey, AppUser } from '../types';
import { 
  Building2, Key, Plus, ShieldCheck, 
  Search, Hash, User, Loader2,
  CheckCircle2, Clock, Trash2, Power, Edit2,
  Users, Lock, Mail, X, ChevronDown
} from 'lucide-react';

interface MasterAdminProps {
  onSwitchChurch: (id: string) => void;
  currentChurchId?: string;
  userEmail: string;
}

type MasterTab = 'churches' | 'keys' | 'users';

const MasterAdmin: React.FC<MasterAdminProps> = ({ onSwitchChurch, currentChurchId, userEmail }) => {
  const isSuperAdmin = userEmail.toLowerCase() === 'admin@ebd.com';
  
  const [activeTab, setActiveTab] = useState<MasterTab>('churches');
  const [churches, setChurches] = useState<Church[]>([]);
  const [keys, setKeys] = useState<AccessKey[]>([]);
  const [users, setUsers] = useState<AppUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [showUserModal, setShowUserModal] = useState(false);
  const [showChurchModal, setShowChurchModal] = useState(false);
  
  const [userFormData, setUserFormData] = useState<Partial<AppUser>>({
    role: 'church_admin',
    churchId: ''
  });

  const [churchFormData, setChurchFormData] = useState<Partial<Church>>({
    name: ''
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [churchesData, keysData, usersData] = await Promise.all([
        StorageService.getChurches(),
        StorageService.getAccessKeys(),
        StorageService.getAllUsers()
      ]);
      setChurches(churchesData);
      setKeys(keysData);
      setUsers(usersData);
    } catch (error) {
      console.error("Erro ao carregar dados master:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateUser = async () => {
    if (!userFormData.name || !userFormData.email || !userFormData.password) {
      alert("Preencha todos os campos obrigatórios.");
      return;
    }

    const finalRole = isSuperAdmin ? (userFormData.role as any) : 'church_admin';
    const finalChurchId = isSuperAdmin ? userFormData.churchId : (userFormData.churchId || churches[0]?.id);

    if (!finalChurchId && finalRole !== 'master_admin') {
        alert("Selecione uma igreja para vincular este administrador.");
        return;
    }

    const newUser: AppUser = {
      id: userFormData.id || 'user_' + Math.random().toString(36).substr(2, 9),
      name: userFormData.name,
      email: userFormData.email,
      password: userFormData.password,
      role: finalRole,
      churchId: finalChurchId
    };

    await StorageService.saveUser(newUser);
    setShowUserModal(false);
    setUserFormData({ role: 'church_admin', churchId: '' });
    await loadData();
    alert(userFormData.id ? "Usuário atualizado!" : "Usuário cadastrado!");
  };

  const handleDeleteUser = async (id: string) => {
    if (id === 'admin_master') return alert("O administrador principal não pode ser excluído.");
    if (!window.confirm("Confirmar exclusão permanente deste usuário?")) return;
    await StorageService.deleteUser(id);
    await loadData();
  };

  const handleEditUser = (user: AppUser) => {
    setUserFormData({ ...user });
    setShowUserModal(true);
  };

  const handleSaveChurch = async () => {
    if (!churchFormData.name?.trim()) return;
    const churchId = churchFormData.id || 'church_' + Math.random().toString(36).substr(2, 9);
    
    const church: Church = {
      id: churchId,
      name: churchFormData.name.trim(),
      city: churchFormData.city || '',
      state: churchFormData.state || '',
      createdAt: churchFormData.createdAt || new Date().toISOString(),
      subscriptionStatus: churchFormData.subscriptionStatus || 'trial',
      isActive: churchFormData.isActive !== undefined ? churchFormData.isActive : true
    };

    await StorageService.saveChurch(church);
    
    if (!churchFormData.id) {
      await StorageService.saveSettings({
        churchId, churchName: church.name, address: '', absenceThreshold: 4,
        leadership: { pastorPresidente: '', dirigentes: '', superintendentes: '', secretarios: '', tesoureiro: '' }
      });
    }

    setChurchFormData({ name: '' });
    setShowChurchModal(false);
    await loadData();
  };

  const handleEditChurch = (church: Church) => {
    setChurchFormData({ ...church });
    setShowChurchModal(true);
  };

  const generateKey = async () => {
    if (!isSuperAdmin) return;
    const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    const numbers = '23456789';
    let key = '';
    for (let i = 0; i < 10; i++) {
      if (i % 2 === 0) {
        key += letters.charAt(Math.floor(Math.random() * letters.length));
      } else {
        key += numbers.charAt(Math.floor(Math.random() * numbers.length));
      }
    }
    const newKey: AccessKey = { key, generatedAt: new Date().toISOString() };
    await StorageService.saveAccessKey(newKey);
    await loadData();
  };

  const deleteChurch = async (id: string) => {
    if (id === 'church_main') return alert("A igreja principal não pode ser excluída.");
    if (!isSuperAdmin) return alert("Apenas o Administrador Geral pode excluir igrejas.");
    if (!window.confirm("ATENÇÃO: Isso excluirá a igreja e todos os seus dados. Continuar?")) return;
    await StorageService.deleteChurch(id);
    await loadData();
  };

  const toggleChurchActive = async (church: Church) => {
    const newState = church.isActive === undefined ? false : !church.isActive;
    const updatedChurch = { ...church, isActive: newState };
    await StorageService.saveChurch(updatedChurch);
    await loadData();
  };

  const filteredChurches = churches.filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()));
  const filteredUsers = users.filter(u => u.name.toLowerCase().includes(searchTerm.toLowerCase()) || u.email.toLowerCase().includes(searchTerm.toLowerCase()));

  if (isLoading) {
    return (
      <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-4">
        <Loader2 className="animate-spin" size={48} />
        <p className="font-black uppercase tracking-widest text-[10px]">Carregando Painel Global...</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Painel Master Admin</h2>
          <p className="text-slate-500 mt-1">{isSuperAdmin ? 'Controle Total do Sistema SaaS.' : 'Gestão de Unidades e Acessos.'}</p>
        </div>
        <div className="flex gap-2 bg-white p-1 rounded-2xl border border-slate-100 shadow-sm">
          <button onClick={() => setActiveTab('churches')} className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-tight transition-all ${activeTab === 'churches' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>Igrejas</button>
          {isSuperAdmin && <button onClick={() => setActiveTab('keys')} className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-tight transition-all ${activeTab === 'keys' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>Chaves</button>}
          <button onClick={() => setActiveTab('users')} className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-tight transition-all ${activeTab === 'users' ? 'bg-orange-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>Usuários</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
             <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center"><Building2 size={24}/></div>
             <div><p className="text-[10px] font-black text-slate-400 uppercase">Igrejas</p><h4 className="text-xl font-black text-slate-800">{churches.length}</h4></div>
          </div>
          {isSuperAdmin && (
            <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
               <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center"><Key size={24}/></div>
               <div><p className="text-[10px] font-black text-slate-400 uppercase">Chaves Ativas</p><h4 className="text-xl font-black text-slate-800">{keys.filter(k => !k.usedAt).length}</h4></div>
            </div>
          )}
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
             <div className="w-12 h-12 bg-orange-50 text-orange-600 rounded-2xl flex items-center justify-center"><Users size={24}/></div>
             <div><p className="text-[10px] font-black text-slate-400 uppercase">Usuários</p><h4 className="text-xl font-black text-slate-800">{users.length}</h4></div>
          </div>
        </div>

        <div className="lg:col-span-3">
          {activeTab === 'churches' && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden animate-fade-in">
              <div className="p-6 border-b border-slate-100 flex flex-wrap justify-between items-center gap-4 bg-slate-50/50">
                <div className="relative flex-1 min-w-[200px]">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input type="text" placeholder="Buscar igreja..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium"/>
                </div>
                <button onClick={() => { setChurchFormData({ name: '' }); setShowChurchModal(true); }} className="bg-blue-600 text-white px-6 py-2.5 rounded-xl hover:bg-blue-700 transition-all shadow-md active:scale-95 font-black uppercase text-[10px] flex items-center gap-2"><Plus size={18} /> Nova Igreja</button>
              </div>
              <div className="divide-y divide-slate-100">
                {filteredChurches.map(church => (
                  <div key={church.id} className={`p-6 flex items-center justify-between hover:bg-slate-50 transition-colors ${currentChurchId === church.id ? 'bg-blue-50/30' : ''}`}>
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${church.isActive === false ? 'bg-red-50 text-red-300' : 'bg-slate-100 text-slate-400'}`}><Building2 size={24} /></div>
                      <div>
                        <h4 className={`font-black uppercase text-sm tracking-tight ${church.isActive === false ? 'text-slate-400' : 'text-slate-800'}`}>{church.name}</h4>
                        <div className="flex items-center gap-3 mt-1"><span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md ${church.isActive === false ? 'bg-red-100 text-red-600' : church.subscriptionStatus === 'active' ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'}`}>{church.isActive === false ? 'Bloqueada' : church.subscriptionStatus === 'active' ? 'Versão Plus' : 'Trial'}</span></div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => toggleChurchActive(church)} className={`p-2 rounded-xl transition-all border ${church.isActive === false ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'}`}><Power size={18} /></button>
                      <button onClick={() => handleEditChurch(church)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-xl transition-all"><Edit2 size={18} /></button>
                      <button onClick={() => onSwitchChurch(church.id)} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${currentChurchId === church.id ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-500'}`}>{currentChurchId === church.id ? 'Ativa' : 'Gerenciar'}</button>
                      {isSuperAdmin && <button onClick={() => deleteChurch(church.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>}
                    </div>
                  </div>
                ))}
                {filteredChurches.length === 0 && (
                  <div className="p-20 text-center space-y-4">
                    <Building2 size={48} className="mx-auto text-slate-200" />
                    <p className="text-slate-400 font-black uppercase text-[10px] tracking-widest">Nenhuma igreja cadastrada</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'keys' && isSuperAdmin && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden animate-fade-in">
              <div className="p-8 bg-indigo-600 text-white flex items-center justify-between">
                <div><h3 className="text-xl font-black uppercase tracking-tight">Gerador de Licenças</h3><p className="text-indigo-100 text-xs font-medium">Crie chaves para ativar igrejas na Versão PLUS.</p></div>
                <button onClick={generateKey} className="bg-white text-indigo-600 font-black px-6 py-3 rounded-2xl shadow-xl hover:bg-indigo-50 transition-all active:scale-95 flex items-center gap-2 text-sm"><Plus size={18} /> Gerar Chave</button>
              </div>
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto">
                {keys.length === 0 ? <div className="col-span-2 text-center py-12 text-slate-300 font-black uppercase text-xs tracking-widest">Nenhuma chave gerada</div> : [...keys].reverse().map(key => (
                    <div key={key.key} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex items-center justify-between group">
                      <div><div className="flex items-center gap-2"><Hash size={12} className="text-slate-400" /><span className="font-mono font-black text-slate-700 tracking-wider text-base">{key.key}</span></div><p className="text-[9px] text-slate-400 font-bold uppercase mt-1">{new Date(key.generatedAt).toLocaleString()}</p></div>
                      {key.usedAt ? <div className="text-right"><span className="bg-emerald-100 text-emerald-600 text-[8px] font-black uppercase px-2 py-1 rounded-md flex items-center gap-1"><CheckCircle2 size={10} /> Usada</span><p className="text-[8px] text-slate-400 mt-1 font-bold">Por: {churches.find(c => c.id === key.usedByChurchId)?.name || 'Desconhecida'}</p></div> : <span className="bg-amber-100 text-amber-600 text-[8px] font-black uppercase px-2 py-1 rounded-md flex items-center gap-1"><Clock size={10} /> Disponível</span>}
                    </div>
                  ))
                }
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden animate-fade-in">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 flex-wrap gap-4">
                 <div className="relative flex-1 min-w-[200px]"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} /><input type="text" placeholder="Buscar por nome ou e-mail..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 text-sm font-medium"/></div>
                 <button onClick={() => { setUserFormData({ role: 'church_admin', churchId: '' }); setShowUserModal(true); }} className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2.5 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-lg shadow-orange-100 flex items-center gap-2 transition-all active:scale-95"><Plus size={18} /> Novo Usuário</button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <tr><th className="px-6 py-4">Usuário</th><th className="px-6 py-4">Login (E-mail)</th><th className="px-6 py-4">Igreja Contexto</th><th className="px-6 py-4 text-right">Ações</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.length === 0 ? <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-300 font-black uppercase text-xs tracking-widest">Nenhum usuário cadastrado</td></tr> : filteredUsers.map(u => (
                        <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-5"><div className="flex items-center gap-3"><div className="w-9 h-9 bg-orange-100 text-orange-600 rounded-xl flex items-center justify-center font-black text-sm uppercase">{u.name.charAt(0)}</div><div><p className="font-black text-slate-800 text-xs uppercase tracking-tight">{u.name}</p><p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{u.role}</p></div></div></td>
                          <td className="px-6 py-5 text-xs font-bold text-slate-600"><div className="flex items-center gap-2"><Mail size={14} className="text-slate-300"/>{u.email}</div></td>
                          <td className="px-6 py-5"><span className="text-[10px] font-black uppercase text-slate-500 bg-slate-100 px-2 py-1 rounded-md">{churches.find(c => c.id === u.churchId)?.name || 'Admin Master'}</span></td>
                          <td className="px-6 py-5 text-right"><div className="flex justify-end gap-2"><button onClick={() => handleEditUser(u)} className="p-2 text-blue-500 hover:bg-blue-50 rounded-xl transition-all"><Edit2 size={16}/></button><button onClick={() => handleDeleteUser(u.id)} className="p-2 text-red-400 hover:bg-red-50 rounded-xl transition-all"><Trash2 size={16}/></button></div></td>
                        </tr>
                      ))
                    }
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {showUserModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-fade-in">
           <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-md w-full p-10 border border-slate-100">
              <div className="flex justify-between items-center mb-8"><h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">{userFormData.id ? 'Editar Acesso' : 'Novo Acesso'}</h3><button onClick={() => setShowUserModal(false)} className="text-slate-400 hover:text-slate-600"><X size={24}/></button></div>
              <div className="space-y-5">
                 <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome Completo</label><input type="text" value={userFormData.name || ''} onChange={e => setUserFormData({...userFormData, name: e.target.value})} placeholder="Ex: Pr. João da Silva" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-orange-500 shadow-inner"/></div>
                 <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-mail (Login)</label><input type="email" value={userFormData.email || ''} onChange={e => setUserFormData({...userFormData, email: e.target.value})} placeholder="secretaria@igreja.com.br" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-orange-500 shadow-inner"/></div>
                 <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Senha Provisória</label><input type="text" value={userFormData.password || ''} onChange={e => setUserFormData({...userFormData, password: e.target.value})} placeholder="Defina uma senha provisória" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-orange-500 shadow-inner"/></div>
                 <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Contexto da Igreja</label><div className="relative"><select value={userFormData.churchId || ''} onChange={e => setUserFormData({...userFormData, churchId: e.target.value, role: e.target.value ? 'church_admin' : 'master_admin'})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none appearance-none pr-10 shadow-inner">{isSuperAdmin && <option value="">Admin Master (Global)</option>}{churches.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select><ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18}/></div></div>
                 <button onClick={handleCreateUser} className="w-full bg-slate-900 hover:bg-black text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl mt-4 transition-all">{userFormData.id ? 'Salvar Alterações' : 'Criar Cadastro de Acesso'}</button>
              </div>
           </div>
        </div>
      )}

      {showChurchModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-fade-in">
           <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-md w-full p-10 border border-slate-100">
              <div className="flex justify-between items-center mb-8"><h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">{churchFormData.id ? 'Editar Igreja' : 'Nova Igreja'}</h3><button onClick={() => setShowChurchModal(false)} className="text-slate-400 hover:text-slate-600"><X size={24}/></button></div>
              <div className="space-y-5">
                 <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome da Igreja</label><input type="text" value={churchFormData.name || ''} onChange={e => setChurchFormData({...churchFormData, name: e.target.value})} placeholder="Ex: AD Centro" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500 shadow-inner"/></div>
                 <button onClick={handleSaveChurch} className="w-full bg-slate-900 hover:bg-black text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl active:scale-95 mt-4 transition-all">Confirmar Registro</button>
              </div>
           </div>
        </div>
      )}

      <div className="text-right pt-8 opacity-40"><p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em] leading-relaxed">EBD GESTOR PRO - GESTÃO GLOBAL<br/>Créditos: Carlos Alves de Araujo | ADMSJP</p></div>
    </div>
  );
};

export default MasterAdmin;
