
import React, { useState, useRef, useMemo } from 'react';
import { 
  Award, FileBadge, Save, Download, 
  Camera, Settings as SettingsIcon, X, 
  Calendar, ChevronDown, Layout
} from 'lucide-react';
import { StorageService } from '../services/storage';
import { Student, ChurchSettings, CertificateTemplate, ClassRoom } from '../types';
import { jsPDF } from 'jspdf';

interface CertificatesProps {
  students: Student[];
  churchId: string;
  settings: ChurchSettings | null;
  classes: ClassRoom[];
}

const Certificates: React.FC<CertificatesProps> = ({ students, churchId, settings, classes }) => {
  const [isPersonalizing, setIsPersonalizing] = useState(false);
  // Fix: Use settings from props instead of async storage call.
  const [logoUrl, setLogoUrl] = useState(settings?.logoUrl || '');
  
  // States for issuance
  const [selectedTrimestre, setSelectedTrimestre] = useState('4º Trimestre');
  const [selectedYear, setSelectedYear] = useState('2026');
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState('batch'); // 'batch' for all in class

  // Fix: Use settings from props instead of async storage call.
  const [template, setTemplate] = useState<CertificateTemplate>(settings?.certificateTemplate || {
    title: 'Certificado',
    participationText: 'CERTIFICAMOS SUA BRILHANTE PARTICIPAÇÃO',
    mainTitle: 'ESCOLA BÍBLICA DOMINICAL',
    quarterText: 'ENCERRANDO O 4º TRIMESTRE DE 2026 COM ASSIDUIDADE',
    signatures: {
      pastorLabel: 'Pastor Presidente', pastorName: 'Pr. Ival Teodoro da Silva',
      superintendentLabel: 'Dirigente', superintendentName: 'Pr. Habib Assunção Dias',
      teacherLabel: 'Professor(a)', teacherName: '',
      studentLabel: 'Aluno(a)'
    }
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setLogoUrl(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleSaveSettings = async () => {
    // Fix: Properly spread settings from prop and handle potential null.
    if (!settings) return;
    const updatedSettings: ChurchSettings = { ...settings, logoUrl, certificateTemplate: template };
    await StorageService.saveSettings(updatedSettings);
    alert('Modelo de certificado salvo com sucesso!');
    setIsPersonalizing(false);
  };

  const generatePDF = (student: Student) => {
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const width = doc.internal.pageSize.getWidth();
    const height = doc.internal.pageSize.getHeight();
    // Fix: Use classes from props instead of async storage call.
    const studentClass = classes.find(c => c.id === student.classId)?.name || 'N/A';

    // Decorative Borders
    doc.setDrawColor(40, 55, 80); 
    doc.setLineWidth(1.5);
    doc.rect(10, 10, width - 20, height - 20); 
    doc.setDrawColor(180, 160, 100); 
    doc.setLineWidth(0.5);
    doc.rect(12, 12, width - 24, height - 24); 

    if (logoUrl) {
      try { doc.addImage(logoUrl, 'PNG', (width / 2) - 15, 18, 30, 30); } catch (e) {}
    }

    doc.setFont('times', 'italic');
    doc.setFontSize(38);
    doc.setTextColor(20, 30, 50);
    doc.text(template.title, width / 2, 65, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(14);
    doc.setTextColor(50, 50, 50);
    doc.text(template.participationText, width / 2, 85, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(32);
    doc.text(student.name.toUpperCase(), width / 2, 105, { align: 'center' });
    
    doc.setDrawColor(180, 160, 100);
    doc.setLineWidth(0.8);
    doc.line((width / 2) - 70, 108, (width / 2) + 70, 108);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(13);
    doc.text(`CONCLUIU COM ÊXITO OS ESTUDOS NA CLASSE ${studentClass.toUpperCase()}`, width / 2, 118, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(16);
    doc.text(template.quarterText.toUpperCase(), width / 2, 128, { align: 'center' });

    doc.setFont('times', 'bold');
    doc.setFontSize(22);
    doc.text(template.mainTitle, width / 2, 145, { align: 'center' });

    // Signatures
    const sigY = 180;
    const sigWidth = 60;
    doc.setDrawColor(100, 100, 100);
    doc.setLineWidth(0.3);

    const drawSig = (x: number, name: string, label: string) => {
      doc.line(x - (sigWidth/2), sigY, x + (sigWidth/2), sigY);
      doc.setFontSize(10);
      doc.text(name.toUpperCase(), x, sigY - 4, { align: 'center' });
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(label, x, sigY + 5, { align: 'center' });
    };

    drawSig(width * 0.2, template.signatures.pastorName, template.signatures.pastorLabel);
    drawSig(width * 0.5, template.signatures.superintendentName, template.signatures.superintendentLabel);
    drawSig(width * 0.8, template.signatures.teacherName || 'PROFESSOR(A)', template.signatures.teacherLabel);

    doc.save(`Certificado_${student.name.replace(/\s+/g, '_')}.pdf`);
  };

  const handleBatchDownload = () => {
    if (!selectedClassId) {
      alert("Por favor, selecione uma classe primeiro.");
      return;
    }

    const studentsToPrint = selectedStudentId === 'batch' 
      ? students.filter(s => s.classId === selectedClassId && s.active)
      : students.filter(s => s.id === selectedStudentId);

    if (studentsToPrint.length === 0) {
      alert("Nenhum aluno encontrado para emissão.");
      return;
    }

    studentsToPrint.forEach((s, index) => {
      setTimeout(() => generatePDF(s), index * 1000);
    });
  };

  const filteredStudents = useMemo(() => {
    return students.filter(s => s.classId === selectedClassId && s.active).sort((a,b) => a.name.localeCompare(b.name));
  }, [students, selectedClassId]);

  return (
    <div className="max-w-xl mx-auto space-y-6 pb-20 animate-fade-in">
      <div className="flex items-center gap-4">
        <div className="w-12 h-12 bg-amber-100 text-amber-600 rounded-2xl flex items-center justify-center shadow-sm">
          <Award size={28} />
        </div>
        <div>
          <h2 className="text-2xl font-black text-slate-800 tracking-tight">Emissão de Certificados</h2>
          <p className="text-slate-500 text-xs font-medium">Filtro trimestral integrado para encerramento automático.</p>
        </div>
      </div>

      <button 
        onClick={() => setIsPersonalizing(!isPersonalizing)}
        className="w-full bg-white border border-slate-200 py-4 rounded-3xl font-black uppercase text-xs tracking-widest text-slate-600 flex items-center justify-center gap-2 hover:bg-slate-50 transition-all shadow-sm active:scale-95"
      >
        {isPersonalizing ? <X size={18} /> : <SettingsIcon size={18} />}
        {isPersonalizing ? 'Fechar Painel' : 'Personalizar Certificado'}
      </button>

      {isPersonalizing ? (
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-8 animate-fade-in">
          <div className="flex items-center gap-2 border-b border-slate-50 pb-4">
             <Layout size={18} className="text-blue-600" />
             <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Layout e Textos</h3>
          </div>

          <div className="bg-blue-50/50 p-6 rounded-3xl space-y-4">
            <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest flex items-center gap-2">
              <Calendar size={12} /> Período de Encerramento
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Trimestre</label>
                <select 
                  value={selectedTrimestre}
                  onChange={e => setSelectedTrimestre(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-3 font-bold text-sm outline-none"
                >
                  <option>1º Trimestre</option>
                  <option>2º Trimestre</option>
                  <option>3º Trimestre</option>
                  <option>4º Trimestre</option>
                </select>
              </div>
              <div className="space-y-1">
                <label className="text-[9px] font-black text-slate-400 uppercase ml-1">Ano</label>
                <select 
                  value={selectedYear}
                  onChange={e => setSelectedYear(e.target.value)}
                  className="w-full bg-white border border-slate-200 rounded-xl p-3 font-bold text-sm outline-none"
                >
                  <option>2024</option>
                  <option>2025</option>
                  <option>2026</option>
                  <option>2027</option>
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Título do Documento</label>
              <input 
                value={template.title}
                onChange={e => setTemplate({...template, title: e.target.value})}
                className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Texto Introdutório</label>
              <input 
                value={template.participationText}
                onChange={e => setTemplate({...template, participationText: e.target.value})}
                className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Nome da Escola</label>
              <input 
                value={template.mainTitle}
                onChange={e => setTemplate({...template, mainTitle: e.target.value})}
                className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Informações de Encerramento (Customizado)</label>
              <textarea 
                value={template.quarterText}
                onChange={e => setTemplate({...template, quarterText: e.target.value})}
                className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 text-sm"
                rows={2}
              />
            </div>

            <div className="space-y-4 pt-4">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Assinaturas do Certificado</p>
              <input 
                value={template.signatures.pastorName}
                onChange={e => setTemplate({...template, signatures: {...template.signatures, pastorName: e.target.value}})}
                placeholder="Nome do Pastor"
                className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input 
                value={template.signatures.superintendentName}
                onChange={e => setTemplate({...template, signatures: {...template.signatures, superintendentName: e.target.value}})}
                placeholder="Nome do Dirigente / Sup."
                className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
              />
              <input 
                value={template.signatures.teacherName}
                onChange={e => setTemplate({...template, signatures: {...template.signatures, teacherName: e.target.value}})}
                placeholder="Professor(a)"
                className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <button 
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-4 bg-blue-50 text-blue-600 border border-blue-100 rounded-2xl font-black uppercase text-xs flex items-center justify-center gap-2"
            >
              <Camera size={18} /> Alterar Logotipo Principal
            </button>
            <input type="file" ref={fileInputRef} onChange={handleLogoUpload} accept="image/*" className="hidden" />

            <button 
              onClick={handleSaveSettings}
              className="w-full bg-slate-900 text-white py-5 rounded-3xl font-black uppercase text-xs tracking-widest shadow-xl flex items-center justify-center gap-2 active:scale-95 transition-all"
            >
              <Save size={18} /> Salvar Configurações de Layout
            </button>
          </div>
        </div>
      ) : (
        <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-8 animate-fade-in">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Trimestre</label>
              <div className="relative">
                <select 
                  value={selectedTrimestre}
                  onChange={e => setSelectedTrimestre(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-black text-slate-800 outline-none appearance-none"
                >
                  <option>1º Trimestre</option>
                  <option>2º Trimestre</option>
                  <option>3º Trimestre</option>
                  <option>4º Trimestre</option>
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
              </div>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Ano</label>
              <div className="relative">
                <select 
                  value={selectedYear}
                  onChange={e => setSelectedYear(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 font-black text-slate-800 outline-none appearance-none"
                >
                  <option>2024</option>
                  <option>2025</option>
                  <option>2026</option>
                  <option>2027</option>
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Classe Destino</label>
            <div className="relative">
              <select 
                value={selectedClassId}
                onChange={e => { setSelectedClassId(e.target.value); setSelectedStudentId('batch'); }}
                className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-black text-slate-800 outline-none appearance-none shadow-inner"
              >
                <option value="">-- Selecione uma classe --</option>
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Filtrar por Aluno</label>
            <div className="relative">
              <select 
                value={selectedStudentId}
                onChange={e => setSelectedStudentId(e.target.value)}
                disabled={!selectedClassId}
                className="w-full bg-white border border-slate-200 rounded-2xl p-4 font-black text-slate-800 outline-none appearance-none shadow-inner disabled:opacity-50"
              >
                <option value="batch">Todos da Classe (Em Lote)</option>
                {filteredStudents.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={18} />
            </div>
          </div>

          <button 
            onClick={handleBatchDownload}
            disabled={!selectedClassId}
            className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-300 text-white py-5 rounded-3xl font-black uppercase text-sm tracking-tighter flex items-center justify-center gap-3 shadow-xl shadow-indigo-200 transition-all active:scale-95 mt-4"
          >
            <Download size={22} /> Baixar PDF
          </button>
        </div>
      )}

      <div className="text-center py-10 opacity-30">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] leading-relaxed">
          Créditos: Carlos Alves de Araujo<br/>
          Diácono e Secretário da EBD ADBrasil | ADMSJP
        </p>
      </div>
    </div>
  );
};

export default Certificates;
