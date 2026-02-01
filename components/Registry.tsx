
import React, { useState, useMemo, useRef } from 'react';
import { 
  Plus, Trash2, Edit2, Search, 
  FileDown, FileUp, X, 
  CheckCircle2, UserMinus, AlertCircle, ChevronDown
} from 'lucide-react';
import { Student, Teacher, ClassRoom } from '../types';
import { StorageService } from '../services/storage';

interface RegistryProps {
  students: Student[];
  teachers: Teacher[];
  classes: ClassRoom[];
  churchId: string;
  onUpdate: () => void;
}

type TabType = 'students' | 'teachers' | 'classes' | 'users';
type StudentFilter = 'all' | 'low_freq' | 'absent';

const Registry: React.FC<RegistryProps> = ({ students, teachers, classes, churchId, onUpdate }) => {
  const [activeTab, setActiveTab] = useState<TabType>('students');
  const [studentFilter, setStudentFilter] = useState<StudentFilter>('all');
  const [showModal, setShowModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState<any>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleOpenModal = (tab: TabType, data?: any) => {
    setActiveTab(tab);
    if (data) {
      setFormData({ ...data });
    } else {
      setFormData({ 
        active: true, 
        classId: '', 
        birthDate: '', 
        phone: '', 
        name: '',
        email: ''
      }); 
    }
    setShowModal(true);
  };

  const handleSave = () => {
    if (!formData.name) return alert("O campo Nome é obrigatório.");
    
    const id = formData.id || Math.random().toString(36).substr(2, 9);
    
    if (activeTab === 'classes') {
      StorageService.addClass({
        id, churchId, name: formData.name, ageRange: formData.ageRange || '',
        room: formData.room || '', mainTeacherId: formData.mainTeacherId
      });
    } else if (activeTab === 'teachers') {
      StorageService.addTeacher({
        id, churchId, name: formData.name, phone: formData.phone || '',
        email: formData.email || '', classIds: formData.classId ? [formData.classId] : [] 
      });
    } else if (activeTab === 'students') {
      if (!formData.classId) return alert("Selecione uma classe para o aluno.");
      StorageService.saveStudent({
        id, churchId, name: formData.name, birthDate: formData.birthDate || '',
        classId: formData.classId, phone: formData.phone || '',
        active: formData.active !== undefined ? formData.active : true
      });
    }
    
    setShowModal(false);
    onUpdate();
  };

  const handleDelete = (id: string) => {
    if (!window.confirm("Confirmar exclusão permanente?")) return;
    if (activeTab === 'students') StorageService.deleteStudent(id, churchId);
    if (activeTab === 'teachers') StorageService.deleteTeacher(id, churchId);
    if (activeTab === 'classes') StorageService.deleteClass(id, churchId);
    onUpdate();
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
    reader.onload = (event) => {
      const text = event.target?.result as string;
      const rows = text.split('\n').filter(row => row.trim() !== '');
      const dataRows = rows.slice(1);
      let count = 0;

      dataRows.forEach(row => {
        const columns = row.split(',').map(c => c.trim());
        if (columns.length < 1 || !columns[0]) return;
        const id = Math.random().toString(36).substr(2, 9);
        
        if (activeTab === 'students') {
          StorageService.saveStudent({ 
            id, churchId, name: columns[0], birthDate: columns[1] || '', 
            classId: '', 
            phone: columns[2] || '', active: true 
          });
        } else if (activeTab === 'teachers') {
          StorageService.addTeacher({ 
            id, churchId, name: columns[0], phone: columns[1] || '', 
            email: columns[2] || '', classIds: [] 
          });
        } else if (activeTab === 'classes') {
          StorageService.addClass({ 
            id, churchId, name: columns[0], ageRange: columns[1] || '', 
            room: columns[2] || '' 
          });
        }
        count++;
      });

      alert(`Sucesso! ${count} registros importados.`);
      onUpdate();
      if (fileInputRef.current) fileInputRef.current.value = '';
    };
    reader.readAsText(file);
  };

  const filteredItems = useMemo(() => {
    let list: any[] = [];
    if (activeTab === 'students') {
      list = students;
      if (studentFilter === 'low_freq') list = list.filter(s => s.active); 
      else if (studentFilter === 'absent') list = list.filter(s => s.active);
    } else if (activeTab === 'teachers') list = teachers;
    else if (activeTab === 'classes') list = classes;
    else list = StorageService.getAllUsers().filter(u => u.churchId === churchId);

    return list.filter((item: any) => 
      item.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [activeTab, students, teachers, classes, searchTerm, studentFilter, churchId]);

  return (
    <div className="space-y-6 pb-20 max-w-2xl mx-auto animate-fade-in">
      <h2 className="text-3xl font-black text-slate-800 tracking-tight">Cadastros</h2>

      <div className="bg-white p-2 rounded-[1.5rem] shadow-sm border border-slate-100 flex flex-wrap gap-1">
        {(['students', 'teachers', 'classes', 'users'] as TabType[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-6 py-2.5 rounded-xl font-bold text-sm transition-all ${
              activeTab === tab ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:bg-slate-100'
            }`}
          >
            {tab === 'students' ? 'Alunos' : tab === 'teachers' ? 'Professores' : tab === 'classes' ? 'Classes' : 'Usuários'}
          </button>
        ))}
      </div>

      {activeTab === 'students' && (
        <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-100 flex items-center justify-between">
          <button onClick={() => setStudentFilter('all')} className={`flex-1 flex items-center justify-center gap-2 p-3 rounded-2xl transition-all ${studentFilter === 'all' ? 'bg-blue-50 text-blue-600 ring-1 ring-blue-100' : 'text-slate-400'}`}>
            <CheckCircle2 size={18} />
            <span className="text-xs font-black uppercase tracking-tight">Matriculados</span>
          </button>
          <div className="w-px h-8 bg-slate-100 mx-2" />
          <button onClick={() => setStudentFilter('low_freq')} className={`flex-1 flex flex-col items-center gap-1 p-2 rounded-2xl transition-all ${studentFilter === 'low_freq' ? 'bg-amber-50 text-amber-600 ring-1 ring-amber-100' : 'text-slate-400'}`}>
            <span className="flex items-center gap-2"><UserMinus size={16} /><span className="text-[10px] font-bold uppercase leading-tight text-center">Baixa<br/>Frequência</span></span>
          </button>
          <div className="w-px h-8 bg-slate-100 mx-2" />
          <button onClick={() => setStudentFilter('absent')} className={`flex-1 flex flex-col items-center gap-1 p-2 rounded-2xl transition-all ${studentFilter === 'absent' ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-100' : 'text-slate-400'}`}>
            <span className="flex items-center gap-2"><AlertCircle size={16} /><span className="text-[10px] font-bold uppercase leading-tight text-center">Verificar<br/>Faltas (4+)</span></span>
          </button>
        </div>
      )}

      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input type="text" placeholder={`Buscar ${activeTab === 'students' ? 'alunos' : activeTab}...`} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="w-full pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 text-sm font-medium shadow-inner" />
        </div>

        <div className="flex gap-3">
          <button onClick={handleDownloadTemplate} title="Baixar Modelo CSV" className="p-4 bg-white border border-slate-200 text-slate-600 rounded-2xl hover:bg-slate-50 transition-all shadow-sm">
            <FileDown size={20} />
          </button>
          <button onClick={() => fileInputRef.current?.click()} title="Importar CSV" className="p-4 bg-white border border-slate-200 text-slate-600 rounded-2xl hover:bg-slate-50 transition-all shadow-sm">
            <FileUp size={20} />
          </button>
          <input type="file" ref={fileInputRef} onChange={handleImportCSV} accept=".csv" className="hidden" />
          <button onClick={() => handleOpenModal(activeTab)} className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white font-black py-4 rounded-2xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-100 transition-all active:scale-95">
            <Plus size={24} /> Novo
          </button>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] shadow-sm border border-slate-50 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-slate-50/50 text-slate-400 uppercase text-[10px] font-black tracking-widest border-b border-slate-100">
            <tr><th className="px-6 py-4">NOME</th><th className="px-6 py-4">CLASSE</th><th className="px-6 py-4 text-right">AÇÕES</th></tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {filteredItems.length === 0 ? (
              <tr><td colSpan={3} className="px-6 py-20 text-center text-slate-300 uppercase text-[10px] font-black tracking-widest">Nenhum registro encontrado</td></tr>
            ) : (
              filteredItems.map((item: any) => (
                <tr key={item.id} className="group hover:bg-slate-50/50 transition-all">
                  <td className="px-6 py-6"><span className="font-black text-slate-800 uppercase text-xs tracking-tight block">{item.name}</span>{item.phone && <span className="text-[9px] text-slate-400 font-bold uppercase">{item.phone}</span>}</td>
                  <td className="px-6 py-6"><span className="text-xs font-bold text-slate-500">{activeTab === 'students' ? (classes.find(c => c.id === item.classId)?.name || 'Sem Classe') : activeTab === 'teachers' ? (classes.find(c => c.mainTeacherId === item.id)?.name || 'Avulso') : activeTab === 'classes' ? (item.ageRange || 'Geral') : 'Sistema'}</span></td>
                  <td className="px-6 py-6 text-right"><div className="flex justify-end gap-3"><button onClick={() => handleOpenModal(activeTab, item)} className="text-blue-500 hover:bg-blue-50 p-2 rounded-lg transition-all"><Edit2 size={20}/></button><button onClick={() => handleDelete(item.id)} className="text-rose-500 hover:bg-rose-50 p-2 rounded-lg transition-all"><Trash2 size={20}/></button></div></td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-[2rem] shadow-2xl max-w-sm w-full p-8 border border-slate-100 animate-fade-in relative">
            <div className="flex justify-between items-center mb-6">
               <h3 className="text-xl font-bold text-slate-800">{formData.id ? 'Editar Cadastro' : 'Novo Cadastro'}</h3>
               <button onClick={() => setShowModal(false)} className="text-slate-400 hover:text-slate-600 p-1"><X size={24} /></button>
            </div>
            <div className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-slate-700">Nome</label>
                <input autoFocus className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium text-slate-800 outline-none focus:ring-1 focus:ring-blue-500" value={formData.name || ''} onChange={e => setFormData({...formData, name: e.target.value})} placeholder="Nome completo" />
              </div>
              {(activeTab === 'students' || activeTab === 'teachers') && (
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-slate-700">Classe</label>
                  <div className="relative">
                    <select className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium text-slate-800 outline-none appearance-none" value={formData.classId || ''} onChange={e => setFormData({...formData, classId: e.target.value})}>
                      <option value="">Selecione...</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                    <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
                  </div>
                </div>
              )}
              {activeTab === 'students' && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-sm font-medium text-slate-700">Data Nasc.</label>
                    <input type="date" className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium text-slate-800 outline-none" value={formData.birthDate || ''} onChange={e => setFormData({...formData, birthDate: e.target.value})} />
                  </div>
                  <div className="flex items-center gap-3 pt-2">
                    <input type="checkbox" id="active-check" checked={formData.active !== false} onChange={e => setFormData({...formData, active: e.target.checked})} className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer" />
                    <label htmlFor="active-check" className="text-sm font-medium text-slate-700 cursor-pointer">Aluno Matriculado (Ativo)</label>
                  </div>
                </>
              )}
              {activeTab === 'teachers' && (
                <div className="space-y-1.5"><label className="text-sm font-medium text-slate-700">WhatsApp</label><input className="w-full border border-slate-200 rounded-xl p-3 text-sm font-medium text-slate-800 outline-none focus:ring-1 focus:ring-blue-500" placeholder="(00) 00000-0000" value={formData.phone || ''} onChange={e => setFormData({...formData, phone: e.target.value})} /></div>
              )}
              <div className="flex gap-4 pt-6"><button onClick={() => setShowModal(false)} className="flex-1 py-3.5 border border-slate-200 rounded-xl font-bold text-sm text-slate-500 hover:bg-slate-50 transition-all">Cancelar</button><button onClick={handleSave} className="flex-1 py-3.5 bg-blue-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-blue-100 transition-all active:scale-95">Salvar</button></div>
            </div>
          </div>
        </div>
      )}

      <div className="text-center pt-8 opacity-40">
        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em] leading-relaxed">Créditos: Carlos Alves de Araujo<br/>Diácono e Secretário da EBD ADBrasil | ADMSJP</p>
      </div>
    </div>
  );
};

export default Registry;
