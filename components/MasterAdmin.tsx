
import React, { useState, useMemo } from 'react';
import { StorageService } from '../services/storage';
import { Church, AccessKey, AppUser } from '../types';
import { 
  Building2, Key, Plus, ShieldCheck, 
  Search, Hash, User,
  CheckCircle2, Clock, Trash2, Power, PowerOff,
  Users, Lock, Mail, X, ChevronDown
} from 'lucide-react';

interface MasterAdminProps {
  onSwitchChurch: (id: string) => void;
  currentChurchId?: string;
}

type MasterTab = 'churches' | 'keys' | 'users';

const MasterAdmin: React.FC<MasterAdminProps> = ({ onSwitchChurch, currentChurchId }) => {
  const [activeTab, setActiveTab] = useState<MasterTab>('churches');
  const [churches, setChurches] = useState<Church[]>(StorageService.getChurches());
  const [keys, setKeys] = useState<AccessKey[]>(StorageService.getAccessKeys());
  const [users, setUsers] = useState<AppUser[]>(StorageService.getAllUsers());
  const [newChurchName, setNewChurchName] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showUserModal, setShowUserModal] = useState(false);
  
  const [userFormData, setUserFormData] = useState<Partial<AppUser>>({
    role: 'church_admin',
    churchId: ''
  });

  const refresh = () => {
    setChurches(StorageService.getChurches());
    setKeys(StorageService.getAccessKeys());
    setUsers(StorageService.getAllUsers());
  };

  const handleCreateUser = () => {
    if (!userFormData.name || !userFormData.email || !userFormData.password) {
      alert("Preencha todos os campos obrigatórios.");
      return;
    }

    const newUser: AppUser = {
      id: 'user_' + Math.random().toString(36).substr(2, 9),
      name: userFormData.name,
      email: userFormData.email,
      password: userFormData.password,
      role: userFormData.role as any,
      churchId: userFormData.churchId
    };

    StorageService.saveUser(newUser);
    setShowUserModal(false);
    setUserFormData({ role: 'church_admin', churchId: '' });
    refresh();
    alert("Usuário cadastrado com sucesso!");
  };

  const generateKey = () => {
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
    
    const newKey: AccessKey = {
      key,
      generatedAt: new Date().toISOString()
    };
    
    StorageService.saveAccessKey(newKey);
    refresh();
  };

  const createChurch = () => {
    if (!newChurchName.trim()) return;
    const churchId = 'church_' + Math.random().toString(36).substr(2, 9);
    
    const church: Church = {
      id: churchId,
      name: newChurchName.trim(),
      city: '',
      state: '',
      createdAt: new Date().toISOString(),
      subscriptionStatus: 'trial',
      isActive: true
    };

    StorageService.saveChurch(church);

    StorageService.saveSettings({
      churchId,
      churchName: church.name,
      address: '',
      absenceThreshold: 4,
      leadership: {
        pastorPresidente: '',
        dirigentes: '',
        superintendentes: '',
        secretarios: '',
        tesoureiro: ''
      }
    });

    setNewChurchName('');
    refresh();
    alert(`Igreja "${church.name}" criada com sucesso!`);
  };

  const deleteChurch = (id: string) => {
    if (id === 'church_main') {
        alert("A igreja principal não pode ser excluída.");
        return;
    }
    if (!window.confirm("ATENÇÃO: Isso excluirá a igreja e todos os seus dados. Continuar?")) return;
    StorageService.deleteChurch(id);
    refresh();
  };

  const toggleChurchActive = (church: Church) => {
    const newState = church.isActive === undefined ? false : !church.isActive;
    const updatedChurch = { ...church, isActive: newState };
    StorageService.saveChurch(updatedChurch);
    refresh();
    const action = newState ? 'ativada' : 'desativada';
    alert(`Igreja "${church.name}" foi ${action} com sucesso.`);
  };

  const filteredChurches = churches.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredUsers = users.filter(u => 
    u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.email.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-extrabold text-slate-900 tracking-tight">Painel Master Admin</h2>
          <p className="text-slate-500 mt-1">Gestão global do SaaS EBD Gestor Pro.</p>
        </div>
        <div className="flex gap-2 bg-white p-1 rounded-2xl border border-slate-100 shadow-sm">
          <button onClick={() => setActiveTab('churches')} className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-tight transition-all ${activeTab === 'churches' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>Igrejas</button>
          <button onClick={() => setActiveTab('keys')} className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-tight transition-all ${activeTab === 'keys' ? 'bg-indigo-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>Chaves</button>
          <button onClick={() => setActiveTab('users')} className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-tight transition-all ${activeTab === 'users' ? 'bg-orange-600 text-white shadow-md' : 'text-slate-400 hover:bg-slate-50'}`}>Usuários</button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
             <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center"><Building2 size={24}/></div>
             <div><p className="text-[10px] font-black text-slate-400 uppercase">Igrejas</p><h4 className="text-xl font-black text-slate-800">{churches.length}</h4></div>
          </div>
          <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
             <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center"><Key size={24}/></div>
             <div><p className="text-[10px] font-black text-slate-400 uppercase">Chaves Ativas</p><h4 className="text-xl font-black text-slate-800">{keys.filter(k => !k.usedAt).length}</h4></div>
          </div>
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
                <div className="flex gap-2 w-full sm:w-auto">
                  <input type="text" placeholder="Nova Igreja" value={newChurchName} onChange={e => setNewChurchName(e.target.value)} className="flex-1 sm:w-48 border border-slate-200 rounded-xl px-4 py-2 outline-none text-sm font-medium"/>
                  <button onClick={createChurch} className="bg-blue-600 text-white p-2.5 rounded-xl hover:bg-blue-700 transition-all shadow-md active:scale-95"><Plus size={20} /></button>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {filteredChurches.map(church => (
                  <div key={church.id} className={`p-6 flex items-center justify-between hover:bg-slate-50 transition-colors ${currentChurchId === church.id ? 'bg-blue-50/30' : ''}`}>
                    <div className="flex items-center gap-4">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${church.isActive === false ? 'bg-red-50 text-red-300' : 'bg-slate-100 text-slate-400'}`}><Building2 size={24} /></div>
                      <div>
                        <h4 className={`font-black uppercase text-sm tracking-tight ${church.isActive === false ? 'text-slate-400' : 'text-slate-800'}`}>{church.name}</h4>
                        <div className="flex items-center gap-3 mt-1">
                          <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-md ${church.isActive === false ? 'bg-red-100 text-red-600' : church.subscriptionStatus === 'active' ? 'bg-emerald-100 text-emerald-600' : 'bg-blue-100 text-blue-600'}`}>
                            {church.isActive === false ? 'Bloqueada' : church.subscriptionStatus === 'active' ? 'Versão Plus' : 'Trial'}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button onClick={() => toggleChurchActive(church)} className={`p-2 rounded-xl transition-all border ${church.isActive === false ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-red-50 border-red-100 text-red-600'}`}><Power size={18} /></button>
                      <button onClick={() => onSwitchChurch(church.id)} className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase transition-all ${currentChurchId === church.id ? 'bg-blue-600 text-white' : 'bg-white border border-slate-200 text-slate-500'}`}>{currentChurchId === church.id ? 'Ativa' : 'Gerenciar'}</button>
                      <button onClick={() => deleteChurch(church.id)} className="p-2 text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={18} /></button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'keys' && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden animate-fade-in">
              <div className="p-8 bg-indigo-600 text-white flex items-center justify-between">
                <div>
                  <h3 className="text-xl font-black uppercase tracking-tight">Gerador de Licenças</h3>
                  <p className="text-indigo-100 text-xs font-medium">Crie chaves para ativar igrejas na Versão PLUS.</p>
                </div>
                <button onClick={generateKey} className="bg-white text-indigo-600 font-black px-6 py-3 rounded-2xl shadow-xl hover:bg-indigo-50 transition-all active:scale-95 flex items-center gap-2 text-sm"><Plus size={18} /> Gerar Chave</button>
              </div>
              <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto">
                {keys.length === 0 ? (
                  <div className="col-span-2 text-center py-12 text-slate-300 font-black uppercase text-xs tracking-widest">Nenhuma chave gerada</div>
                ) : (
                  [...keys].reverse().map(key => (
                    <div key={key.key} className="bg-slate-50 border border-slate-100 p-4 rounded-2xl flex items-center justify-between group">
                      <div>
                        <div className="flex items-center gap-2">
                          <Hash size={12} className="text-slate-400" />
                          <span className="font-mono font-black text-slate-700 tracking-wider text-base">{key.key}</span>
                        </div>
                        <p className="text-[9px] text-slate-400 font-bold uppercase mt-1">{new Date(key.generatedAt).toLocaleString()}</p>
                      </div>
                      {key.usedAt ? (
                        <div className="text-right">
                          <span className="bg-emerald-100 text-emerald-600 text-[8px] font-black uppercase px-2 py-1 rounded-md flex items-center gap-1"><CheckCircle2 size={10} /> Usada</span>
                          <p className="text-[8px] text-slate-400 mt-1 font-bold">Por: {churches.find(c => c.id === key.usedByChurchId)?.name || 'Desconhecida'}</p>
                        </div>
                      ) : (
                        <span className="bg-amber-100 text-amber-600 text-[8px] font-black uppercase px-2 py-1 rounded-md flex items-center gap-1"><Clock size={10} /> Disponível</span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {activeTab === 'users' && (
            <div className="bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden animate-fade-in">
              <div className="p-6 border-b border-slate-100 flex items-center justify-between bg-slate-50/50 flex-wrap gap-4">
                 <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                    <input type="text" placeholder="Buscar por nome ou e-mail..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-orange-500 text-sm font-medium"/>
                 </div>
                 <button 
                  onClick={() => setShowUserModal(true)}
                  className="bg-orange-600 hover:bg-orange-700 text-white px-6 py-2.5 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-lg shadow-orange-100 flex items-center gap-2 transition-all active:scale-95"
                 >
                   <Plus size={18} /> Novo Usuário
                 </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead className="bg-slate-50/50 border-b border-slate-100 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <tr>
                      <th className="px-6 py-4">Usuário</th>
                      <th className="px-6 py-4">Login (E-mail)</th>
                      <th className="px-6 py-4">Senha</th>
                      <th className="px-6 py-4">Igreja Contexto</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredUsers.length === 0 ? (
                      <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-300 font-black uppercase text-xs tracking-widest">Nenhum usuário cadastrado</td></tr>
                    ) : (
                      filteredUsers.map(u => (
                        <tr key={u.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 bg-orange-100 text-orange-600 rounded-xl flex items-center justify-center font-black text-sm uppercase">{u.name.charAt(0)}</div>
                              <div>
                                <p className="font-black text-slate-800 text-xs uppercase tracking-tight">{u.name}</p>
                                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{u.role}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-6 py-5 text-xs font-bold text-slate-600"><div className="flex items-center gap-2"><Mail size={14} className="text-slate-300"/>{u.email}</div></td>
                          <td className="px-6 py-5 text-xs font-mono font-black text-blue-600"><div className="flex items-center gap-2"><Lock size={14} className="text-slate-300"/>{u.password || 'Sem Senha'}</div></td>
                          <td className="px-6 py-5">
                             <span className="text-[10px] font-black uppercase text-slate-500 bg-slate-100 px-2 py-1 rounded-md">
                               {churches.find(c => c.id === u.churchId)?.name || 'Admin Master'}
                             </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {showUserModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-fade-in">
           <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-md w-full p-8 border border-slate-100">
              <div className="flex justify-between items-center mb-6">
                 <h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">Novo Acesso</h3>
                 <button onClick={() => setShowUserModal(false)} className="text-slate-400 hover:text-slate-600"><X size={24}/></button>
              </div>

              <div className="space-y-4">
                 <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome Completo</label>
                    <input 
                      type="text" 
                      value={userFormData.name || ''} 
                      onChange={e => setUserFormData({...userFormData, name: e.target.value})}
                      placeholder="Ex: João da Silva"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm font-bold outline-none focus:ring-2 focus:ring-orange-500"
                    />
                 </div>

                 <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-mail (Login)</label>
                    <input 
                      type="email" 
                      value={userFormData.email || ''} 
                      onChange={e => setUserFormData({...userFormData, email: e.target.value})}
                      placeholder="email@exemplo.com"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm font-bold outline-none focus:ring-2 focus:ring-orange-500"
                    />
                 </div>

                 <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Senha de Acesso</label>
                    <input 
                      type="text" 
                      value={userFormData.password || ''} 
                      onChange={e => setUserFormData({...userFormData, password: e.target.value})}
                      placeholder="Defina uma senha"
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm font-bold outline-none focus:ring-2 focus:ring-orange-500"
                    />
                 </div>

                 <div className="space-y-1">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Contexto da Igreja</label>
                    <div className="relative">
                       <select 
                         value={userFormData.churchId || ''} 
                         onChange={e => setUserFormData({...userFormData, churchId: e.target.value, role: e.target.value ? 'church_admin' : 'master_admin'})}
                         className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm font-bold outline-none appearance-none pr-10"
                       >
                         <option value="">Admin Master (Global)</option>
                         {churches.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                       </select>
                       <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18}/>
                    </div>
                 </div>

                 <button 
                  onClick={handleCreateUser}
                  className="w-full bg-orange-600 hover:bg-orange-700 text-white py-4 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl shadow-orange-100 transition-all active:scale-95 mt-4"
                 >
                   Criar Cadastro de Acesso
                 </button>
              </div>
           </div>
        </div>
      )}

      <div className="text-right pt-8 opacity-40">
        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em] leading-relaxed">
          EBD GESTOR PRO - GESTÃO GLOBAL<br/>
          Créditos: Carlos Alves de Araujo | ADMSJP
        </p>
      </div>
    </div>
  );
};

export default MasterAdmin;
