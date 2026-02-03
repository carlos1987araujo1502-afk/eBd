
import React, { useState, useMemo, useRef } from 'react';
import { 
  Plus, Trash2, Edit2, Search, 
  FileDown, FileUp, X, 
  CheckCircle2, UserMinus, ChevronDown, 
  Monitor, GraduationCap, Users, ShieldCheck, Mail, Lock
} from 'lucide-react';
import { Student, Teacher, ClassRoom, AppUser } from '../types';
import { StorageService } from '../services/storage';

interface RegistryProps {
  students: Student[];
  teachers: Teacher[];
  classes: ClassRoom[];
  allUsers: AppUser[];
  churchId: string;
  onUpdate: () => void;
}

type TabType = 'students' | 'teachers' | 'classes' | 'users';
type StudentFilter = 'all' | 'low_freq' | 'absent';

const Registry: React.FC<RegistryProps> = ({ students, teachers, classes, allUsers, churchId, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<TabType>('classes');
  const [studentFilter, setStudentFilter] = useState<StudentFilter>('all');
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState<any>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const getRolePriority = (name: string): number => {
    const n = name.trim().toUpperCase();
    if (n.startsWith('PR.') || n.startsWith('PR ') || n.startsWith('PR-')) return 1;
    if (n.startsWith('EV.') || n.startsWith('EV ') || n.startsWith('EV-')) return 2;
    if (n.startsWith('PB.') || n.startsWith('PB ') || n.startsWith('PB-')) return 3;
    if (n.startsWith('DC.') || n.startsWith('DC ') || n.startsWith('DC-')) return 4;
    if (n.startsWith('COOP') || n.startsWith('CP.') || n.startsWith('CP ')) return 5;
    return 100;
  };

  const hierarchicalSort = (a: any, b: any) => {
    const priorityA = getRolePriority(a.name);
    const priorityB = getRolePriority(b.name);
    if (priorityA !== priorityB) return priorityA - priorityB;
    return a.name.localeCompare(b.name);
  };

  const handleOpenModal = (tab: TabType, data?: any) => {
    setActiveTab(tab);
    if (data) {
      setFormData({ ...data });
    } else {
      setFormData({ 
        active: true, 
        role: 'user',
        classId: '', 
        birthDate: '', 
        phone: '', 
        name: '',
        email: '',
        password: '',
        ageRange: '',
        room: ''
      }); 
    }
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.name) return alert("O campo Nome é obrigatório.");
    const id = formData.id || 'reg_' + Math.random().toString(36).substr(2, 9);
    
    try {
      if (activeTab === 'classes') {
        await StorageService.addClass({
          id, churchId, name: formData.name, ageRange: formData.ageRange || '',
          room: formData.room || '', mainTeacherId: formData.mainTeacherId
        });
      } else if (activeTab === 'teachers') {
        await StorageService.saveTeacher({
          id, churchId, name: formData.name, phone: formData.phone || '',
          email: formData.email || '', classIds: formData.classId ? [formData.classId] : [] 
        });
      } else if (activeTab === 'students') {
        if (!formData.classId) return alert("Selecione uma classe para o aluno.");
        await StorageService.saveStudent({
          id, churchId, name: formData.name, birthDate: formData.birthDate || '',
          classId: formData.classId, phone: formData.phone || '',
          active: formData.active !== undefined ? formData.active : true
        });
      } else if (activeTab === 'users') {
        if (!formData.email) return alert("E-mail é obrigatório para usuários.");
        await StorageService.saveUser({
          id, name: formData.name, email: formData.email, password: formData.password,
          role: formData.role || 'user', churchId: churchId
        });
      }
      setShowModal(false);
      onUpdate();
    } catch (e: any) {
      alert("Erro ao salvar: " + e.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (activeTab === 'users' && id === 'admin_master') return alert("O Administrador Master não pode ser excluído.");
    if (!window.confirm("Confirmar exclusão permanente deste registro?")) return;
    
    try {
      if (activeTab === 'students') await StorageService.deleteStudent(id);
      else if (activeTab === 'teachers') await StorageService.deleteTeacher(id);
      else if (activeTab === 'classes') await StorageService.deleteClass(id);
      else if (activeTab === 'users') await StorageService.deleteUser(id);
      onUpdate();
    } catch (e: any) {
      alert("Erro ao excluir: " + e.message);
    }
  };

  const handleDownloadTemplate = () => {
    let headers = "";
    let fileName = "";
    if (activeTab === 'students') {
      headers = "Nome,Data Nascimento (AAAA-MM-DD),WhatsApp\nJoão da Silva,2010-05-20,11999999999";
      fileName = "modelo_alunos.csv";
    } else if (activeTab === 'teachers') {
      headers = "Nome,WhatsApp,Email\nProfessor Exemplo,11988888888,professor@exemplo.com";
      fileName = "modelo_professores.csv";
    } else if (activeTab === 'classes') {
      headers = "Nome,Faixa Etaria,Sala\nClasse Exemplo,7 a 10 anos,Sala 02";
      fileName = "modelo_classes.csv";
    } else {
      return alert("Importação não disponível para esta aba.");
    }
    const BOM = "\ufeff";
    const blob = new Blob([BOM + headers], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      const text = event.target?.result as string;
      const rows = text.split('\n').filter(row => row.trim() !== '');
      const dataRows = rows.slice(1);
      let count = 0;
      for (const row of dataRows) {
        const columns = row.split(',').map(c => c.trim());
        if (columns.length < 1 || !columns[0]) continue;
        const id = 'import_' + Math.random().toString(36).substr(2, 9);
        if (activeTab === 'students') {
          await StorageService.saveStudent({ 
            id, churchId, name: columns[0], birthDate: columns[1] || '', 
            classId: '', phone: columns[2] || '', active: true 
          });
        } else if (activeTab === 'teachers') {
          await StorageService.saveTeacher({ 
            id, churchId, name: columns[0], phone: columns[1] || '', 
            email: columns[2] || '', classIds: [] 
          });
        } else if (activeTab === 'classes') {
          await StorageService.addClass({ 
            id, churchId, name: columns[0], ageRange: columns[1] || '', room: columns[2] || '' 
          });
        }
        count++;
      }
      alert(`Sucesso! ${count} registros importados.`);
      onUpdate();
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const filteredItems = useMemo(() => {
    let list: any[] = [];
    if (activeTab === 'students') list = students;
    else if (activeTab === 'teachers') list = teachers;
    else if (activeTab === 'classes') list = classes;
    else list = allUsers.filter(u => u.churchId === churchId);

    const filtered = list.filter((item: any) => 
      item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (item.email && item.email.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    if (activeTab === 'students' || activeTab === 'teachers') {
      return [...filtered].sort(hierarchicalSort);
    }
    return [...filtered].sort((a, b) => a.name.localeCompare(b.name));
  }, [activeTab, students, teachers, classes, allUsers, searchTerm, studentFilter, churchId]);

  const TabButton = ({ id, label, icon: Icon, color }: { id: TabType, label: string, icon: any, color: string }) => {
    const isActive = activeTab === id;
    const colorSchemes = {
      blue: { bg: 'bg-sky-100', activeBg: 'bg-sky-200', text: 'text-sky-800', border: 'border-sky-400' },
      green: { bg: 'bg-emerald-100', activeBg: 'bg-emerald-200', text: 'text-emerald-800', border: 'border-emerald-400' },
      yellow: { bg: 'bg-amber-100', activeBg: 'bg-amber-200', text: 'text-amber-800', border: 'border-amber-400' },
      slate: { bg: 'bg-slate-100', activeBg: 'bg-slate-200', text: 'text-slate-800', border: 'border-slate-400' }
    };
    const scheme = colorSchemes[color as keyof typeof colorSchemes];

    return (
      <button
        onClick={() => { setActiveTab(id); setSearchTerm(''); }}
        className={`flex flex-col items-center justify-center gap-3 px-10 py-8 rounded-[2rem] transition-all duration-300 min-w-[180px] border-2 active:scale-95 ${
          isActive 
            ? `${scheme.activeBg} ${scheme.border} shadow-xl shadow-black/5 scale-105 z-10` 
            : `${scheme.bg} border-transparent hover:scale-102 opacity-80 hover:opacity-100`
        }`}
      >
        <div className={`${scheme.text}`}>
          <Icon size={32} strokeWidth={1.5} />
        </div>
        <span className={`text-xs font-black uppercase tracking-widest ${scheme.text}`}>
          {label}
        </span>
      </button>
    );
  };

  return (
    <div className="space-y-12 pb-20 w-full mx-auto animate-fade-in px-2 lg:px-0">
      <div className="flex flex-col items-center justify-center gap-8">
        <div className="text-center space-y-2">
          <h2 className="text-4xl font-black text-slate-800 tracking-tighter">Painel de Cadastros</h2>
          <p className="text-slate-400 font-medium">Clique nas categorias para cadastrar, editar ou excluir registros.</p>
        </div>
        
        <div className="flex flex-wrap items-center justify-center gap-6">
          <TabButton id="classes" label="Classes" icon={Monitor} color="blue" />
          <TabButton id="teachers" label="Professores" icon={GraduationCap} color="green" />
          <TabButton id="students" label="Alunos" icon={Users} color="yellow" />
          <div className="w-px h-12 bg-slate-200 mx-2 hidden lg:block"></div>
          <TabButton id="users" label="Usuários" icon={ShieldCheck} color="slate" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-8 rounded-[3rem] shadow-sm border border-slate-100 space-y-8">
            <div className="relative">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="text" 
                placeholder={`Buscar no cadastro atual...`} 
                value={searchTerm} 
                onChange={e => setSearchTerm(e.target.value)} 
                className="w-full pl-14 pr-4 py-5 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium shadow-inner" 
              />
            </div>

            {activeTab !== 'users' && (
              <div className="flex gap-2">
                <button onClick={handleDownloadTemplate} className="flex-1 py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl hover:bg-slate-50 transition-all shadow-sm flex items-center justify-center gap-2">
                  <FileDown size={20} /> <span className="text-[10px] font-black uppercase">Modelo</span>
                </button>
                <button onClick={() => fileInputRef.current?.click()} className="flex-1 py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl hover:bg-slate-50 transition-all shadow-sm flex items-center justify-center gap-2">
                  <FileUp size={20} /> <span className="text-[10px] font-black uppercase">Importar</span>
                </button>
                <input type="file" ref={fileInputRef} onChange={handleImportCSV} accept=".csv" className="hidden" />
              </div>
            )}

            <button 
              onClick={() => handleOpenModal(activeTab)}
              className="w-full bg-slate-900 text-white py-5 rounded-[2rem] font-black uppercase text-xs tracking-widest shadow-xl flex items-center justify-center gap-3 active:scale-95 transition-all"
            >
              <Plus size={20} /> Novo Cadastro
            </button>
          </div>
        </div>

        <div className="lg:col-span-8">
          <div className="bg-white rounded-[3rem] shadow-sm border border-slate-50 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50/80 text-slate-400 uppercase text-[10px] font-black tracking-widest border-b border-slate-100">
                  <tr>
                    <th className="px-10 py-6">Nome / Identificação</th>
                    <th className="px-10 py-6">Vínculo / Cargo</th>
                    <th className="px-10 py-6 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredItems.length === 0 ? (
                    <tr><td colSpan={3} className="px-6 py-24 text-center text-slate-300 uppercase text-[10px] font-black tracking-widest">Nenhum registro encontrado</td></tr>
                  ) : (
                    filteredItems.map((item: any) => (
                      <tr key={item.id} className="group hover:bg-slate-50/80 transition-all">
                        <td className="px-10 py-8">
                          <div className="flex items-center gap-5">
                            <div className={`w-14 h-14 rounded-[1.2rem] flex items-center justify-center font-black text-lg transition-all ${
                               activeTab === 'classes' ? 'bg-sky-100 text-sky-600' : 
                               activeTab === 'teachers' ? 'bg-emerald-100 text-emerald-600' : 
                               activeTab === 'students' ? 'bg-amber-100 text-amber-600' : 'bg-slate-100 text-slate-400'
                            }`}>
                              {item.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <span className="font-black text-slate-800 uppercase text-sm tracking-tight block">{item.name}</span>
                              <span className="text-[10px] text-slate-400 font-bold uppercase">{item.email || item.phone || item.id}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-10 py-8">
                          <span className="text-xs font-bold text-slate-500 bg-slate-50 px-4 py-2 rounded-xl border border-slate-100">
                            {activeTab === 'students' ? (classes.find(c => c.id === item.classId)?.name || 'Sem Classe') : 
                             activeTab === 'teachers' ? (classes.find(c => c.mainTeacherId === item.id)?.name || 'Prof. Auxiliar') : 
                             activeTab === 'classes' ? (item.ageRange || 'Geral') : (item.role || 'Usuário')}
                          </span>
                        </td>
                        <td className="px-10 py-8 text-right">
                          <div className="flex justify-end gap-3">
                            <button onClick={() => handleOpenModal(activeTab, item)} className="text-blue-500 hover:bg-blue-50 p-3 rounded-2xl transition-all border border-transparent hover:border-blue-100">
                              <Edit2 size={20}/>
                            </button>
                            <button onClick={() => handleDelete(item.id)} className="text-rose-500 hover:bg-rose-50 p-3 rounded-2xl transition-all border border-transparent hover:border-rose-100">
                              <Trash2 size={20}/>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-md w-full p-10 border border-slate-100 animate-fade-in relative">
            <div className="flex justify-between items-center mb-10">
               <h3 className="text-2xl font-black text-slate-800 tracking-tighter">{formData.id ? 'Editar Registro' : 'Novo Registro'}</h3>
               <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 p-1"><X size={28} /></button>
            </div>
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome Completo</label>
                <input 
                  autoFocus 
                  className="w-full border border-slate-200 rounded-2xl p-5 text-sm font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 shadow-inner" 
                  value={formData.name || ''} 
                  onChange={e => setFormData({...formData, name: e.target.value})} 
                  placeholder="Nome do registro..."
                />
              </div>

              {activeTab === 'users' && (
                <>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-mail (Login)</label>
                    <div className="relative">
                      <Mail className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" size={18}/>
                      <input className="w-full border border-slate-200 rounded-2xl p-5 pl-12 text-sm font-bold text-slate-800 outline-none shadow-inner" placeholder="exemplo@igreja.com" value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Senha Provisória</label>
                    <div className="relative">
                      <Lock className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" size={18}/>
                      <input className="w-full border border-slate-200 rounded-2xl p-5 pl-12 text-sm font-bold text-slate-800 outline-none shadow-inner" placeholder="Mudar se necessário..." value={formData.password || ''} onChange={e => setFormData({...formData, password: e.target.value})} />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tipo de Acesso</label>
                    <select className="w-full border border-slate-200 rounded-2xl p-5 text-sm font-bold text-slate-800 outline-none shadow-inner" value={formData.role || 'user'} onChange={e => setFormData({...formData, role: e.target.value})}>
                      <option value="user">Professor / Usuário</option>
                      <option value="church_admin">Secretário / Admin Local</option>
                      <option value="master_admin">Supervisor Regional</option>
                    </select>
                  </div>
                </>
              )}
              
              {activeTab === 'classes' && (
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Faixa Etária</label>
                  <input className="w-full border border-slate-200 rounded-2xl p-5 text-sm font-bold shadow-inner" placeholder="Ex: 7 a 9 anos" value={formData.ageRange || ''} onChange={e => setFormData({...formData, ageRange: e.target.value})} />
                </div>
              )}

              {(activeTab === 'students' || activeTab === 'teachers') && (
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Vincular Classe</label>
                  <select className="w-full border border-slate-200 rounded-2xl p-5 text-sm font-bold shadow-inner" value={formData.classId || ''} onChange={e => setFormData({...formData, classId: e.target.value})}>
                    <option value="">Selecione...</option>
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
              )}
              
              {activeTab === 'students' && (
                <>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Data Nascimento</label>
                    <input type="date" className="w-full border border-slate-200 rounded-2xl p-5 text-sm font-bold shadow-inner" value={formData.birthDate || ''} onChange={e => setFormData({...formData, birthDate: e.target.value})} />
                  </div>
                  <div className="flex items-center gap-3 pt-2">
                    <input type="checkbox" id="active-check" checked={formData.active !== false} onChange={e => setFormData({...formData, active: e.target.checked})} className="w-6 h-6 rounded-lg border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
                    <label htmlFor="active-check" className="text-xs font-black text-slate-700 uppercase cursor-pointer">Aluno Ativo</label>
                  </div>
                </>
              )}
              
              {(activeTab === 'teachers' || activeTab === 'students') && (
                <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">WhatsApp</label>
                  <input className="w-full border border-slate-200 rounded-2xl p-5 text-sm font-bold shadow-inner" placeholder="(00) 00000-0000" value={formData.phone || ''} onChange={e => setFormData({...formData, phone: e.target.value})} />
                </div>
              )}

              <div className="flex gap-4 pt-8">
                <button onClick={() => setShowModal(false)} className="flex-1 py-5 border border-slate-200 rounded-2xl font-black uppercase text-xs text-slate-500 hover:bg-slate-50 transition-all">Cancelar</button>
                <button onClick={handleSave} className="flex-1 py-5 bg-slate-900 text-white rounded-2xl font-black uppercase text-xs shadow-xl active:scale-95 transition-all">Confirmar</button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="text-center pt-8 opacity-40">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.1em] leading-relaxed">Créditos: Carlos Alves de Araujo | EBD ADBrasil</p>
      </div>
    </div>
  );
};

export default Registry;
