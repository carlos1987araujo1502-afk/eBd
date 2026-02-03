
import React, { useState, useEffect, useMemo } from 'react';
import { 
  Calendar, UserCheck, Save, Search, 
  ChevronDown, User, Users, BookOpen, 
  MessageSquare, UserPlus 
} from 'lucide-react';
import { Student, ClassRoom, AttendanceRecord, Teacher } from '../types';
import { StorageService } from '../services/storage';

interface AttendanceProps {
  students: Student[];
  classes: ClassRoom[];
  teachers: Teacher[];
  attendance: AttendanceRecord[];
  churchId: string;
  onUpdate: () => void;
}

const Attendance: React.FC<AttendanceProps> = ({ students, classes, teachers, attendance, churchId, onUpdate }) => {
  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [searchTerm, setSearchTerm] = useState('');
  
  const [presentIds, setPresentIds] = useState<Set<string>>(new Set());
  const [visitors, setVisitors] = useState<string>('');
  const [bibles, setBibles] = useState<string>('');
  const [magazines, setMagazines] = useState<string>('');
  const [offering, setOffering] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (classes.length > 0 && !selectedClassId) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  useEffect(() => {
    // Fix: Use attendance records from props instead of async storage call.
    if (selectedClassId && attendance) {
      const existing = attendance.find(r => r.classId === selectedClassId && r.date === date);
      
      if (existing) {
        setPresentIds(new Set(existing.presentStudentIds));
        setVisitors(existing.visitorsCount > 0 ? existing.visitorsCount.toString() : '');
        setBibles(existing.biblesCount > 0 ? existing.biblesCount.toString() : '');
        setMagazines(existing.magazinesCount > 0 ? existing.magazinesCount.toString() : '');
        setOffering(existing.offeringValue > 0 ? existing.offeringValue.toString() : '');
        setNotes(existing.notes || '');
        setSelectedTeacherId(existing.teacherId || '');
      } else {
        setPresentIds(new Set());
        setVisitors('');
        setBibles('');
        setMagazines('');
        setOffering('');
        setNotes('');
        setSelectedTeacherId('');
      }
    }
  }, [selectedClassId, date, attendance]);

  // Hierarchical Sort Helper
  const getRolePriority = (name: string): number => {
    const n = name.trim().toUpperCase();
    if (n.startsWith('PR.') || n.startsWith('PR ') || n.startsWith('PR-')) return 1;
    if (n.startsWith('EV.') || n.startsWith('EV ') || n.startsWith('EV-')) return 2;
    if (n.startsWith('PB.') || n.startsWith('PB ') || n.startsWith('PB-')) return 3;
    if (n.startsWith('DC.') || n.startsWith('DC ') || n.startsWith('DC-')) return 4;
    if (n.startsWith('COOP') || n.startsWith('CP.') || n.startsWith('CP ')) return 5;
    return 100;
  };

  const hierarchicalSort = (a: Student, b: Student) => {
    const priorityA = getRolePriority(a.name);
    const priorityB = getRolePriority(b.name);
    
    if (priorityA !== priorityB) {
      return priorityA - priorityB;
    }
    return a.name.localeCompare(b.name);
  };

  const classStudents = useMemo(() => {
    return students
      .filter(s => s.classId === selectedClassId && s.active)
      .filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()))
      .sort(hierarchicalSort);
  }, [students, selectedClassId, searchTerm]);

  const togglePresence = (studentId: string) => {
    const newSet = new Set(presentIds);
    if (newSet.has(studentId)) {
      newSet.delete(studentId);
    } else {
      newSet.add(studentId);
    }
    setPresentIds(newSet);
  };

  const handleSave = async () => {
    if (!selectedClassId) return;

    const record: AttendanceRecord = {
      id: `${date}-${selectedClassId}`,
      churchId,
      date,
      classId: selectedClassId,
      teacherId: selectedTeacherId,
      presentStudentIds: Array.from(presentIds),
      visitorsCount: parseInt(visitors) || 0,
      biblesCount: parseInt(bibles) || 0,
      magazinesCount: parseInt(magazines) || 0,
      offeringValue: parseFloat(offering) || 0,
      notes
    };

    await StorageService.saveAttendance(record);
    onUpdate();
    setSuccessMsg('Relatório salvo com sucesso!');
    setTimeout(() => setSuccessMsg(''), 3000);
  };

  return (
    <div className="w-full mx-auto space-y-4 pb-20 animate-fade-in">
      <div className="flex items-center gap-4 mb-2">
        <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg">
          <UserCheck size={24} />
        </div>
        <div>
          <h2 className="text-3xl font-black text-slate-800 tracking-tight">Registro de Frequência</h2>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Selectors & Additional Data */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-5 relative group">
            <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center shrink-0">
              <Calendar size={24} />
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Data da Aula</p>
              <div className="relative">
                <input 
                  type="date" 
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full text-lg font-black text-slate-800 outline-none bg-transparent cursor-pointer appearance-none"
                />
                <ChevronDown size={18} className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-5 relative">
            <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
              <Users size={24} />
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Classe</p>
              <div className="relative">
                <select
                  value={selectedClassId}
                  onChange={(e) => setSelectedClassId(e.target.value)}
                  className="w-full text-lg font-black text-slate-800 outline-none bg-transparent cursor-pointer appearance-none pr-8"
                >
                  {classes.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
                <ChevronDown size={18} className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center gap-5 relative">
            <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center shrink-0">
              <User size={24} />
            </div>
            <div className="flex-1">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Professor (Opcional)</p>
              <div className="relative">
                <select
                  value={selectedTeacherId}
                  onChange={(e) => setSelectedTeacherId(e.target.value)}
                  className="w-full text-lg font-black text-slate-800 outline-none bg-transparent cursor-pointer appearance-none pr-8"
                >
                  <option value="">Não especificado</option>
                  {teachers.map(t => (
                    <option key={t.id} value={t.id}>{t.name}</option>
                  ))}
                </select>
                <ChevronDown size={18} className="absolute right-0 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
              </div>
            </div>
          </div>

          <div className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 space-y-6">
            <h3 className="font-black text-slate-800 uppercase text-xs tracking-widest border-b border-slate-50 pb-3 flex items-center gap-2">
                <BookOpen size={16} className="text-indigo-600" /> Relatório Complementar
            </h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">Visitantes</label>
                <input 
                  type="number"
                  value={visitors}
                  onChange={(e) => setVisitors(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-black text-black outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner"
                  placeholder="0"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">Bíblias</label>
                <input 
                  type="number"
                  value={bibles}
                  onChange={(e) => setBibles(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-black text-black outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner"
                  placeholder="0"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">Revistas</label>
                <input 
                  type="number"
                  value={magazines}
                  onChange={(e) => setMagazines(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-black text-black outline-none focus:ring-2 focus:ring-indigo-500 shadow-inner"
                  placeholder="0"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">Ofertas (R$)</label>
                <input 
                  type="number" step="0.01"
                  value={offering}
                  onChange={(e) => setOffering(e.target.value)}
                  className="w-full bg-emerald-50 border border-emerald-100 rounded-2xl p-4 font-black text-emerald-700 outline-none focus:ring-2 focus:ring-emerald-500 shadow-inner"
                  placeholder="0.00"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-1">Observações</label>
              <textarea 
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-medium text-black outline-none focus:ring-2 focus:ring-indigo-500 text-sm shadow-inner"
                placeholder="Alguma observação importante?"
              />
            </div>

            <button 
              onClick={handleSave}
              className="w-full bg-slate-900 hover:bg-black text-white font-black py-5 rounded-3xl transition-all shadow-xl active:scale-95 flex items-center justify-center gap-3 uppercase tracking-tighter"
            >
              <Save size={20} />
              Salvar Chamada
            </button>
            
            {successMsg && (
              <div className="text-center text-xs font-black text-emerald-600 bg-emerald-50 p-4 rounded-2xl animate-pulse">
                {successMsg}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Student List */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="relative flex-1 w-full">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              <input 
                type="text" 
                placeholder="Pesquisar aluno na lista..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-5 pl-14 pr-5 outline-none focus:ring-2 focus:ring-indigo-500 text-black font-medium shadow-inner"
              />
            </div>
            <div className="flex items-center gap-4 bg-indigo-50 px-6 py-4 rounded-2xl border border-indigo-100 shrink-0">
               <span className="text-[10px] font-black uppercase text-indigo-400 tracking-widest">Total Presentes</span>
               <span className="bg-indigo-600 text-white font-black px-4 py-1.5 rounded-full shadow-lg shadow-indigo-200">
                {presentIds.size}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
            {classStudents.map(student => {
              const isPresent = presentIds.has(student.id);
              return (
                <div 
                  key={student.id} 
                  className={`bg-white p-5 rounded-[2rem] border transition-all duration-300 flex items-center justify-between shadow-sm hover:shadow-md ${isPresent ? 'border-indigo-100 bg-indigo-50/20' : 'border-slate-50'}`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-14 h-14 rounded-2xl flex items-center justify-center font-black text-xl transition-colors ${isPresent ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-100 text-slate-400'}`}>
                      {student.name.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-black text-slate-800 uppercase text-sm tracking-tight">{student.name}</h4>
                      <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${isPresent ? 'text-emerald-600 bg-emerald-100' : 'text-rose-600 bg-rose-100'}`}>
                        {isPresent ? 'Presente' : 'Falta'}
                      </span>
                    </div>
                  </div>
                  <button 
                    onClick={() => togglePresence(student.id)}
                    className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all active:scale-90 ${isPresent ? 'bg-indigo-100 text-indigo-600' : 'bg-slate-50 text-slate-300 hover:bg-slate-100'}`}
                  >
                    <UserPlus size={22} className={isPresent ? 'fill-indigo-600' : ''} />
                  </button>
                </div>
              );
            })}
            {classStudents.length === 0 && (
              <div className="col-span-full py-20 text-center bg-white rounded-[2.5rem] border border-slate-50">
                <p className="text-slate-300 font-black uppercase tracking-widest text-sm">Nenhum aluno encontrado nesta classe</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Attendance;
