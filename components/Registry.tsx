
import React, { useState, useMemo, useRef } from 'react';
import { 
  Plus, Trash2, Edit2, Search, 
  FileDown, FileUp, X, 
  Monitor, GraduationCap, Users, ShieldCheck, Mail, Lock,
  PlusCircle, ArrowRight, Loader2, CheckCircle2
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

const Registry: React.FC<RegistryProps> = ({ students, teachers, classes, allUsers, churchId, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<TabType>('classes');
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState<any>({});
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleOpenModal = (tab: TabType, data?: any) => {
    setActiveTab(tab);
    if (data) {
      setFormData({ ...data });
    } else {
      setFormData({ 
        active: true, 
        role: 'user',
        classId: classes[0]?.id || '', 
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
        if (!formData.classId && classes.length > 0) formData.classId = classes[0].id;
        if (!formData.classId) return alert("Crie uma classe antes de cadastrar alunos.");
        await StorageService.saveStudent({
          id, churchId, name: formData.name, birthDate: formData.birthDate || '',
          classId: formData.classId, phone: formData.phone || '',
          active: formData.active !== undefined ? formData.active : true
        });
      } else if (activeTab === 'users') {
        if (!formData.email) return alert("E-mail é obrigatório.");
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
    if (!window.confirm("Confirmar exclusão permanente?")) return;
    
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

  const downloadTemplate = () => {
    let headers = "";
    let fileName = "";
    
    if (activeTab === 'students') {
      headers = "Nome,Data Nascimento (AAAA-MM-DD),Telefone,Nome da Classe\nExemplo Aluno,2015-05-20,11999999999,Classe Primarios";
      fileName = "modelo_importacao_alunos.csv";
    } else if (activeTab === 'teachers') {
      headers = "Nome,Telefone,Email\nExemplo Professor,11888888888,professor@ebd.com";
      fileName = "modelo_importacao_professores.csv";
    } else if (activeTab === 'classes') {
      headers = "Nome,Faixa Etaria,Sala\nClasse Adolescentes,13 a 17 anos,Sala 04";
      fileName = "modelo_importacao_classes.csv";
    } else if (activeTab === 'users') {
      headers = "Nome,Email,Senha,Cargo\nExemplo Admin,admin@ebd.com,123456,church_admin";
      fileName = "modelo_importacao_usuarios.csv";
    }
    
    const blob = new Blob(["\ufeff" + headers], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const content = event.target?.result as string;
      const lines = content.split('\n');
      const dataLines = lines.slice(1).filter(line => line.trim() !== "");
      
      setIsImporting(true);
      try {
        for (const line of dataLines) {
          const columns = line.split(',').map(c => c.trim());
          const id = 'imp_' + Math.random().toString(36).substr(2, 9);

          if (activeTab === 'classes' && columns[0]) {
            await StorageService.addClass({ id, churchId, name: columns[0], ageRange: columns[1] || '', room: columns[2] || '' });
          } else if (activeTab === 'teachers' && columns[0]) {
            await StorageService.saveTeacher({ id, churchId, name: columns[0], phone: columns[1] || '', email: columns[2] || '', classIds: [] });
          } else if (activeTab === 'students' && columns[0]) {
            let classId = classes.find(c => c.name.toLowerCase() === (columns[3] || '').toLowerCase())?.id || classes[0]?.id;
            if (classId) {
              await StorageService.saveStudent({ id, churchId, name: columns[0], birthDate: columns[1] || '', classId, phone: columns[2] || '', active: true });
            }
          } else if (activeTab === 'users' && columns[0] && columns[1]) {
            await StorageService.saveUser({ id, name: columns[0], email: columns[1], password: columns[2] || '123456', role: (columns[3] as any) || 'user', churchId });
          }
        }
        alert("Importação concluída!");
        onUpdate();
      } catch (err) {
        alert("Erro na importação. Verifique o formato do arquivo.");
      } finally {
        setIsImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const filteredData = useMemo(() => {
    let baseData: any[] = [];
    if (activeTab === 'students') baseData = students;
    else if (activeTab === 'teachers') baseData = teachers;
    else if (activeTab === 'classes') baseData = classes;
    else if (activeTab === 'users') baseData = allUsers.filter(u => u.churchId === churchId);

    return baseData
      .filter(item => (item.name || '').toLowerCase().includes(searchTerm.toLowerCase()))
      .sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [activeTab, students, teachers, classes, allUsers, searchTerm, churchId]);

  return (
    <div className="space-y-10 animate-fade-in pb-20">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <button 
          onClick={() => handleOpenModal('classes')}
          className={`p-8 rounded-[2rem] shadow-sm border-2 transition-all flex flex-col items-center gap-4 group ${activeTab === 'classes' ? 'bg-blue-100 border-blue-400 scale-105 shadow-blue-100' : 'bg-white border-transparent hover:border-slate-200'}`}
        >
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${activeTab === 'classes' ? 'bg-blue-600 text-white' : 'bg-blue-50 text-blue-400'}`}>
            <Monitor size={32} />
          </div>
          <span className="font-black uppercase tracking-widest text-xs text-slate-800">Classes</span>
          <span className="text-[9px] font-bold text-blue-500 uppercase opacity-0 group-hover:opacity-100 transition-opacity">Novo Cadastro</span>
        </button>

        <button 
          onClick={() => handleOpenModal('teachers')}
          className={`p-8 rounded-[2rem] shadow-sm border-2 transition-all flex flex-col items-center gap-4 group ${activeTab === 'teachers' ? 'bg-emerald-100 border-emerald-400 scale-105 shadow-emerald-100' : 'bg-white border-transparent hover:border-slate-200'}`}
        >
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${activeTab === 'teachers' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-400'}`}>
            <GraduationCap size={32} />
          </div>
          <span className="font-black uppercase tracking-widest text-xs text-slate-800">Professores</span>
          <span className="text-[9px] font-bold text-emerald-600 uppercase opacity-0 group-hover:opacity-100 transition-opacity">Novo Cadastro</span>
        </button>

        <button 
          onClick={() => handleOpenModal('students')}
          className={`p-8 rounded-[2rem] shadow-sm border-2 transition-all flex flex-col items-center gap-4 group ${activeTab === 'students' ? 'bg-amber-100 border-amber-400 scale-105 shadow-amber-100' : 'bg-white border-transparent hover:border-slate-200'}`}
        >
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${activeTab === 'students' ? 'bg-amber-500 text-white' : 'bg-amber-50 text-amber-400'}`}>
            <Users size={32} />
          </div>
          <span className="font-black uppercase tracking-widest text-xs text-slate-800">Alunos</span>
          <span className="text-[9px] font-bold text-amber-600 uppercase opacity-0 group-hover:opacity-100 transition-opacity">Novo Cadastro</span>
        </button>

        <button 
          onClick={() => handleOpenModal('users')}
          className={`p-8 rounded-[2rem] shadow-sm border-2 transition-all flex flex-col items-center gap-4 group ${activeTab === 'users' ? 'bg-purple-100 border-purple-400 scale-105 shadow-purple-100' : 'bg-white border-transparent hover:border-slate-200'}`}
        >
          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${activeTab === 'users' ? 'bg-purple-600 text-white' : 'bg-purple-50 text-purple-400'}`}>
            <ShieldCheck size={32} />
          </div>
          <span className="font-black uppercase tracking-widest text-xs text-slate-800">Acessos</span>
          <span className="text-[9px] font-bold text-purple-600 uppercase opacity-0 group-hover:opacity-100 transition-opacity">Novo Cadastro</span>
        </button>
      </div>

      <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col md:flex-row items-center gap-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-300" size={20} />
          <input 
            type="text" 
            placeholder="Pesquisar registro..." 
            value={searchTerm} 
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-14 pr-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 font-bold shadow-inner"
          />
        </div>
        
        <div className="flex items-center gap-2 w-full md:w-auto">
          <button onClick={downloadTemplate} title="Download Modelo" className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-4 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all">
            <FileDown size={18} /> Modelo
          </button>
          <button onClick={() => fileInputRef.current?.click()} disabled={isImporting} className="flex-1 md:flex-none flex items-center justify-center gap-2 px-6 py-4 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all border border-blue-200">
            {isImporting ? <Loader2 className="animate-spin" size={18} /> : <FileUp size={18} />}
            {isImporting ? 'Lendo...' : 'Importar'}
          </button>
          <input type="file" ref={fileInputRef} className="hidden" accept=".csv" onChange={handleFileUpload} />
          <button onClick={() => handleOpenModal(activeTab)} className="flex-1 md:flex-none flex items-center justify-center gap-2 px-8 py-4 bg-slate-900 hover:bg-black text-white rounded-2xl font-black uppercase text-[10px] tracking-widest transition-all shadow-xl active:scale-95">
            <PlusCircle size={18} /> Novo Cadastro
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
              <tr>
                <th className="px-8 py-6">Identificação</th>
                <th className="px-8 py-6">Vínculo / Info</th>
                <th className="px-8 py-6 text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filteredData.map(item => (
                <tr key={item.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-slate-100 text-slate-400 rounded-2xl flex items-center justify-center font-black text-sm uppercase group-hover:bg-slate-800 group-hover:text-white transition-all">
                        {item.name?.charAt(0)}
                      </div>
                      <div>
                        <p className="font-black text-slate-800 text-xs uppercase tracking-tight">{item.name}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase">{item.email || item.phone || 'ID: ' + item.id.substr(-6)}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-8 py-6">
                    <span className="text-[9px] font-black uppercase px-3 py-1.5 bg-slate-100 text-slate-500 rounded-lg">
                      {activeTab === 'students' ? (classes.find(c => c.id === item.classId)?.name || 'Sem Classe') : 
                       activeTab === 'teachers' ? 'Professor' : 
                       activeTab === 'classes' ? (item.ageRange || 'Geral') : (item.role || 'Acesso')}
                    </span>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => handleOpenModal(activeTab, item)} className="p-2.5 text-blue-500 hover:bg-blue-50 rounded-xl transition-all border border-transparent hover:border-blue-100"><Edit2 size={18}/></button>
                      <button onClick={() => handleDelete(item.id)} className="p-2.5 text-rose-500 hover:bg-rose-50 rounded-xl transition-all border border-transparent hover:border-rose-100"><Trash2 size={18}/></button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredData.length === 0 && (
                <tr><td colSpan={3} className="px-8 py-32 text-center text-slate-300 opacity-30"><p className="font-black uppercase tracking-widest text-xs">Nenhum registro encontrado</p></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-[100] animate-fade-in">
          <div className="bg-white rounded-[2.5rem] shadow-2xl max-w-md w-full p-10 border border-slate-100 relative">
            <div className="flex justify-between items-center mb-8">
              <div><h3 className="text-xl font-black text-slate-800 uppercase tracking-tight">{formData.id ? 'Editar' : 'Novo'} Registro</h3><p className="text-[10px] font-black text-blue-600 uppercase tracking-widest mt-1">Sessão: {activeTab}</p></div>
              <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 transition-colors"><X size={24}/></button>
            </div>
            <div className="space-y-5">
              <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome Completo</label><input type="text" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Digite aqui..." className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none focus:ring-2 focus:ring-blue-500 shadow-inner"/></div>
              {activeTab === 'classes' && (
                <>
                  <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Faixa Etária</label><input type="text" value={formData.ageRange || ''} onChange={e => setFormData({...formData, ageRange: e.target.value})} placeholder="Ex: 5 a 10 anos" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none shadow-inner" /></div>
                  <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Sala</label><input type="text" value={formData.room || ''} onChange={e => setFormData({...formData, room: e.target.value})} placeholder="Sala ou Local" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none shadow-inner" /></div>
                </>
              )}
              {(activeTab === 'teachers' || activeTab === 'students') && (
                <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">WhatsApp</label><input type="text" value={formData.phone || ''} onChange={e => setFormData({...formData, phone: e.target.value})} placeholder="(00) 00000-0000" className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none shadow-inner" /></div>
              )}
              {activeTab === 'students' && (
                <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Classe</label><select value={formData.classId || ''} onChange={e => setFormData({...formData, classId: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none shadow-inner">{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
              )}
              {activeTab === 'users' && (
                <>
                  <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">E-mail (Login)</label><input type="email" value={formData.email || ''} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none shadow-inner" /></div>
                  <div className="space-y-1.5"><label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Senha</label><input type="text" value={formData.password || ''} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none shadow-inner" /></div>
                </>
              )}
              <button onClick={handleSave} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl mt-4 active:scale-95 transition-all flex items-center justify-center gap-2"><CheckCircle2 size={18} /> Salvar Registro</button>
            </div>
          </div>
        </div>
      )}
      <div className="text-center py-8 opacity-40"><p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em]">EBD GESTOR PRO - CADASTROS</p></div>
    </div>
  );
};

export default Registry;
