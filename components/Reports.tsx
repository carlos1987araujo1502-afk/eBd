
import React, { useState, useMemo } from 'react';
import { 
  Download, Calendar, Search, 
  Trophy, Sun, Cloud, CloudRain, ChevronDown, 
  FileSpreadsheet, PieChart, LayoutList,
  ChevronLeft, ChevronRight
} from 'lucide-react';
import { ClassRoom, AttendanceRecord, Student, Teacher, ChurchSettings } from '../types';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';

interface ReportsProps {
  classes: ClassRoom[];
  attendance: AttendanceRecord[];
  students: Student[];
  settings: ChurchSettings | null;
  teachers: Teacher[];
  churchId: string;
}

type ReportTab = 'general' | 'ranking';
type WeatherType = 'sunny' | 'cloudy' | 'rainy';
type PeriodType = 'Dia' | 'Mês' | 'Trimestre' | 'Ano';

const Reports: React.FC<ReportsProps> = ({ classes, attendance, students, settings, teachers, churchId }) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('general');
  const [weather, setWeather] = useState<WeatherType>('sunny');
  const [rankingSearch, setRankingSearch] = useState('');
  const [selectedClassFilter, setSelectedClassFilter] = useState('all');

  // Dashboard-style filter states
  const [activePeriod, setActivePeriod] = useState<PeriodType>('Dia');
  const [currentDate, setCurrentDate] = useState(new Date());

  // Period label logic identical to Dashboard
  const periodLabel = useMemo(() => {
    const months = [
      "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
      "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
    ];
    if (activePeriod === 'Dia') return currentDate.toLocaleDateString('pt-BR');
    if (activePeriod === 'Mês') return `${months[currentDate.getMonth()]} ${currentDate.getFullYear()}`;
    if (activePeriod === 'Trimestre') {
      const quarter = Math.floor(currentDate.getMonth() / 3) + 1;
      return `${quarter}º Trimestre ${currentDate.getFullYear()}`;
    }
    return `${currentDate.getFullYear()}`;
  }, [activePeriod, currentDate]);

  const handlePrev = () => {
    const nextDate = new Date(currentDate);
    if (activePeriod === 'Dia') nextDate.setDate(nextDate.getDate() - 1);
    else if (activePeriod === 'Mês') nextDate.setMonth(nextDate.getMonth() - 1);
    else if (activePeriod === 'Trimestre') nextDate.setMonth(nextDate.getMonth() - 3);
    else nextDate.setFullYear(nextDate.getFullYear() - 1);
    setCurrentDate(nextDate);
  };

  const handleNext = () => {
    const nextDate = new Date(currentDate);
    if (activePeriod === 'Dia') nextDate.setDate(nextDate.getDate() + 1);
    else if (activePeriod === 'Mês') nextDate.setMonth(nextDate.getMonth() + 1);
    else if (activePeriod === 'Trimestre') nextDate.setMonth(nextDate.getMonth() + 3);
    else nextDate.setFullYear(nextDate.getFullYear() + 1);
    setCurrentDate(nextDate);
  };

  // Lógica de Ranking
  const rankingData = useMemo(() => {
    const selectedYear = currentDate.getFullYear().toString();
    return students
      .filter(s => s.active)
      .filter(s => selectedClassFilter === 'all' || s.classId === selectedClassFilter)
      .filter(s => s.name.toLowerCase().includes(rankingSearch.toLowerCase()))
      .map(student => {
        const studentAttendance = attendance.filter(a => {
          const aDate = new Date(a.date);
          return a.presentStudentIds.includes(student.id) && aDate.getFullYear().toString() === selectedYear;
        });
        const classAttendance = attendance.filter(a => {
            const aDate = new Date(a.date);
            return a.classId === student.classId && aDate.getFullYear().toString() === selectedYear;
        });
        const totalLessons = Array.from(new Set(classAttendance.map(a => a.date))).length;
        const presences = studentAttendance.length;
        const percent = totalLessons > 0 ? (presences / totalLessons) * 100 : 0;
        
        return {
          id: student.id,
          name: student.name,
          className: classes.find(c => c.id === student.classId)?.name || 'N/A',
          presences,
          totalLessons,
          percent: percent.toFixed(1) + '%'
        };
      })
      .sort((a, b) => b.presences - a.presences);
  }, [students, attendance, classes, rankingSearch, selectedClassFilter, currentDate]);

  // Lógica de Relatório Geral
  const generalReportData = useMemo(() => {
    const selectedDateStr = currentDate.toISOString().split('T')[0];
    const records = attendance.filter(a => a.date === selectedDateStr);
    const rows = classes.map(cls => {
      const clsRecords = records.filter(r => r.classId === cls.id);
      const enrolled = students.filter(s => s.classId === cls.id && s.active).length;
      const presences = clsRecords.reduce((acc, r) => acc + r.presentStudentIds.length, 0);
      const visitors = clsRecords.reduce((acc, r) => acc + r.visitorsCount, 0);
      const bibles = clsRecords.reduce((acc, r) => acc + r.biblesCount, 0);
      const magazines = clsRecords.reduce((acc, r) => acc + r.magazinesCount, 0);
      const offerings = clsRecords.reduce((acc, r) => acc + r.offeringValue, 0);
      const teacher = teachers.find(t => t.id === cls.mainTeacherId)?.name || 'Não especificado';
      
      return {
        name: cls.name,
        teacher,
        matr: enrolled,
        pres: presences,
        aus: Math.max(0, enrolled - presences),
        vis: visitors,
        pv: presences + visitors,
        bib: bibles,
        rev: magazines,
        offerings: `R$ ${offerings.toFixed(2)}`,
        percent: enrolled > 0 ? Math.round((presences / enrolled) * 100) + '%' : '0%'
      };
    });

    const totals = {
      name: 'TOTAL GERAL',
      matr: rows.reduce((acc, r) => acc + r.matr, 0),
      pres: rows.reduce((acc, r) => acc + r.pres, 0),
      aus: rows.reduce((acc, r) => acc + r.aus, 0),
      vis: rows.reduce((acc, r) => acc + r.vis, 0),
      pv: rows.reduce((acc, r) => acc + r.pv, 0),
      bib: rows.reduce((acc, r) => acc + r.bib, 0),
      rev: rows.reduce((acc, r) => acc + r.rev, 0),
      offerings: `R$ ${rows.reduce((acc, r) => acc + parseFloat(r.offerings.replace('R$ ', '')), 0).toFixed(2)}`,
      percent: rows.reduce((acc, r) => acc + r.matr, 0) > 0 ? Math.round((rows.reduce((acc, r) => acc + r.pres, 0) / rows.reduce((acc, r) => acc + r.matr, 0)) * 100) + '%' : '0%'
    };

    return { rows, totals };
  }, [classes, attendance, students, currentDate, teachers]);

  const exportRankingPDF = () => {
    if (!settings) return;
    const doc = new jsPDF();
    const width = doc.internal.pageSize.getWidth();
    
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('ESCOLA BÍBLICA DOMINICAL', width / 2, 15, { align: 'center' });
    doc.setFontSize(10);
    // Fix: Access churchName from settings prop correctly.
    doc.text(settings.churchName.toUpperCase(), width / 2, 21, { align: 'center' });
    doc.setFontSize(12);
    doc.text('RANKING DE FREQUÊNCIA DE ALUNOS', width / 2, 28, { align: 'center' });
    
    autoTable(doc, {
      startY: 35,
      head: [['Pos.', 'Nome do Aluno', 'Classe', 'Presenças', 'Aulas Totais', '% Freq.']],
      body: rankingData.map((item, idx) => [idx + 1, item.name.toUpperCase(), item.className, item.presences, item.totalLessons, item.percent]),
      headStyles: { fillColor: [243, 156, 18], textColor: 255 },
      styles: { fontSize: 8, cellPadding: 4 }
    });
    
    doc.save(`Ranking_EBD_${currentDate.getFullYear()}.pdf`);
  };

  const exportRankingCSV = () => {
    const BOM = "\ufeff";
    let csv = "Pos,Nome,Classe,Presencas,Total Aulas,Percentual\n";
    rankingData.forEach((item, idx) => {
      csv += `${idx + 1},${item.name},${item.className},${item.presences},${item.totalLessons},${item.percent}\n`;
    });
    const blob = new Blob([BOM + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `Ranking_EBD_${currentDate.getFullYear()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const exportGeneralPDF = () => {
    if (!settings) return;
    const doc = new jsPDF({ orientation: 'landscape' });
    const width = doc.internal.pageSize.getWidth();
    
    doc.setFontSize(18);
    doc.setFont('helvetica', 'bold');
    doc.text('ESCOLA BÍBLICA DOMINICAL', width / 2, 15, { align: 'center' });
    doc.setFontSize(10);
    // Fix: Access churchName from settings prop correctly.
    doc.text(settings.churchName.toUpperCase(), width / 2, 21, { align: 'center' });
    doc.setFontSize(14);
    doc.text('RELATÓRIO GERAL DAS CLASSES', width / 2, 30, { align: 'center' });
    
    const weatherLabel = weather === 'sunny' ? 'Bom [X]' : weather === 'cloudy' ? 'Ameaçador [X]' : 'Chuvoso [X]';
    doc.setFontSize(10);
    doc.text(`Data: ${currentDate.toLocaleDateString()} | Tempo: ${weatherLabel}`, width / 2, 38, { align: 'center' });

    autoTable(doc, {
      startY: 45,
      head: [['Classe', 'Professor', 'Matr.', 'Pres.', 'Aus.', 'Vis.', 'P+V', 'Bíb.', 'Rev.', 'Ofertas', '%']],
      body: [
        ...generalReportData.rows.map(r => [r.name, r.teacher, r.matr, r.pres, r.aus, r.vis, r.pv, r.bib, r.rev, r.offerings, r.percent]),
        [generalReportData.totals.name, '', generalReportData.totals.matr, generalReportData.totals.pres, generalReportData.totals.aus, generalReportData.totals.vis, generalReportData.totals.pv, generalReportData.totals.bib, generalReportData.totals.rev, generalReportData.totals.offerings, generalReportData.totals.percent]
      ],
      headStyles: { fillColor: [30, 41, 59], textColor: 255 },
      styles: { fontSize: 8 },
      didParseCell: (data) => {
        if (data.row.index === generalReportData.rows.length) {
          data.cell.styles.fontStyle = 'bold';
        }
      }
    });

    doc.save(`Relatorio_Geral_EBD_${currentDate.toISOString().split('T')[0]}.pdf`);
  };

  return (
    <div className="space-y-6 pb-20 w-full mx-auto animate-fade-in px-2 lg:px-0">
      <div className="flex items-center gap-3">
        <PieChart className="text-blue-600" size={32} />
        <h2 className="text-3xl font-black text-slate-800 tracking-tight">Relatórios e Estatísticas</h2>
      </div>

      {/* Period Filter UI - Identical to Dashboard expanded */}
      <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-50 flex flex-col md:flex-row items-center justify-between gap-6">
        <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100 w-full md:w-auto md:min-w-[400px]">
          {(['Dia', 'Mês', 'Trimestre', 'Ano'] as PeriodType[]).map(p => (
            <button
              key={p}
              onClick={() => setActivePeriod(p)}
              className={`flex-1 py-2.5 text-[10px] lg:text-xs font-black uppercase tracking-tight rounded-lg transition-all ${
                activePeriod === p ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {p}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-center gap-4 w-full md:w-auto">
          <button 
            onClick={handlePrev}
            className="p-2 text-slate-400 hover:text-slate-800 transition-colors"
          >
            <ChevronLeft size={28} strokeWidth={3} />
          </button>
          
          <div className="bg-white border border-slate-200 rounded-2xl px-8 py-3.5 flex items-center gap-3 shadow-sm min-w-[240px] justify-center">
            <Calendar className="text-blue-500" size={20} />
            <span className="text-sm lg:text-base font-black text-slate-700">{periodLabel}</span>
          </div>

          <button 
            onClick={handleNext}
            className="p-2 text-slate-400 hover:text-slate-800 transition-colors"
          >
            <ChevronRight size={28} strokeWidth={3} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Selection & Weather */}
        <div className="lg:col-span-4 space-y-6">
          <div className="flex gap-2 p-1 bg-white rounded-3xl shadow-sm border border-slate-50">
            <button 
              onClick={() => setActiveTab('general')} 
              className={`flex-1 flex flex-col items-center justify-center gap-2 py-6 rounded-[1.5rem] font-black uppercase text-[10px] tracking-widest transition-all ${activeTab === 'general' ? 'bg-blue-600 text-white shadow-xl shadow-blue-100' : 'text-slate-400 hover:bg-slate-50'}`}
            >
              <LayoutList size={24} /> Relatório Geral
            </button>
            <button 
              onClick={() => setActiveTab('ranking')} 
              className={`flex-1 flex flex-col items-center justify-center gap-2 py-6 rounded-[1.5rem] font-black uppercase text-[10px] tracking-widest transition-all ${activeTab === 'ranking' ? 'bg-orange-500 text-white shadow-xl shadow-orange-100' : 'text-slate-400 hover:bg-slate-50'}`}
            >
              <Trophy size={24} /> Ranking Alunos
            </button>
          </div>

          <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-50 space-y-4">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Clima do Dia</label>
            <div className="flex bg-slate-50 p-1.5 rounded-2xl border border-slate-100 gap-1">
              <button onClick={() => setWeather('sunny')} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs transition-all ${weather === 'sunny' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-100'}`}>
                <Sun size={18} /> Bom
              </button>
              <button onClick={() => setWeather('cloudy')} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs transition-all ${weather === 'cloudy' ? 'bg-white text-slate-600 shadow-md border border-slate-100' : 'text-slate-400'}`}>
                <Cloud size={18} /> Ameaçador
              </button>
              <button onClick={() => setWeather('rainy')} className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl font-bold text-xs transition-all ${weather === 'rainy' ? 'bg-slate-200 text-slate-600' : 'text-slate-400'}`}>
                <CloudRain size={18} /> Chuvoso
              </button>
            </div>
          </div>
          
          {activeTab === 'ranking' && (
            <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4 animate-fade-in">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Configurações do Ranking</p>
              <div className="relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input 
                    type="text" 
                    placeholder="Filtrar por nome..." 
                    value={rankingSearch}
                    onChange={e => setRankingSearch(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-orange-500 text-sm font-bold shadow-inner"
                  />
              </div>
              <div className="relative">
                  <select 
                    value={selectedClassFilter}
                    onChange={e => setSelectedClassFilter(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-4 font-bold text-slate-800 outline-none appearance-none pr-10"
                  >
                    <option value="all">Todas as Classes</option>
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                  <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
             <button 
               onClick={exportRankingCSV}
               className="bg-emerald-600 hover:bg-emerald-700 text-white py-5 rounded-[1.8rem] font-black uppercase text-xs tracking-widest flex items-center justify-center gap-2 shadow-xl shadow-emerald-100 transition-all active:scale-95"
             >
               <FileSpreadsheet size={18} /> Excel
             </button>
             <button 
               onClick={activeTab === 'general' ? exportGeneralPDF : exportRankingPDF}
               className="bg-slate-900 hover:bg-black text-white py-5 rounded-[1.8rem] font-black uppercase text-xs tracking-widest flex items-center justify-center gap-2 shadow-xl transition-all active:scale-95"
             >
               <Download size={18} /> PDF
             </button>
          </div>
        </div>

        {/* Right Column: Report View */}
        <div className="lg:col-span-8">
          {activeTab === 'general' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-white p-10 rounded-[2.5rem] shadow-sm border border-slate-50 text-center space-y-6">
                <p className="text-[10px] font-black text-blue-600 uppercase tracking-widest">Escola Bíblica Dominical</p>
                <h3 className="text-2xl font-black text-slate-800 leading-tight uppercase px-4">
                  {/* Fix: Access churchName from settings prop correctly. */}
                  {settings?.churchName || 'Assembleia de Deus Local'}
                </h3>
                
                <div className="flex items-center justify-center gap-4 mt-4">
                   <span className="bg-blue-50 text-blue-600 px-4 py-2 rounded-full text-[10px] font-black uppercase border border-blue-100">Relatório de Classe</span>
                   <div className="flex items-center gap-2 text-slate-400 text-xs font-bold">
                     <Calendar size={16} /> DATA: {currentDate.toLocaleDateString()}
                   </div>
                </div>

                <div className="flex items-center justify-center gap-8 py-4 border-t border-slate-50 mt-4">
                   <div className="flex items-center gap-2">
                     <span className="text-[10px] font-black text-slate-800 uppercase">Tempo Bom</span>
                     <div className={`w-5 h-5 border-2 rounded flex items-center justify-center ${weather === 'sunny' ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-200'}`}>
                       {weather === 'sunny' && <LayoutList size={12} />}
                     </div>
                   </div>
                   <div className="flex items-center gap-2">
                     <span className="text-[10px] font-black text-slate-800 uppercase">Ameaçador</span>
                     <div className={`w-5 h-5 border-2 rounded flex items-center justify-center ${weather === 'cloudy' ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-200'}`}>
                       {weather === 'cloudy' && <LayoutList size={12} />}
                     </div>
                   </div>
                   <div className="flex items-center gap-2">
                     <span className="text-[10px] font-black text-slate-800 uppercase">Chuvoso</span>
                     <div className={`w-5 h-5 border-2 rounded flex items-center justify-center ${weather === 'rainy' ? 'bg-blue-600 border-blue-600 text-white' : 'border-slate-200'}`}>
                       {weather === 'rainy' && <LayoutList size={12} />}
                     </div>
                   </div>
                </div>
              </div>

              <div className="bg-white rounded-[2rem] shadow-sm border border-slate-50 overflow-hidden overflow-x-auto">
                <table className="w-full text-left min-w-[600px]">
                  <thead className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
                    <tr>
                      <th className="px-6 py-4">Classe</th>
                      <th className="px-6 py-4">Professor</th>
                      <th className="px-6 py-4 text-center">Matr..</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {generalReportData.rows.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/50 transition-all">
                        <td className="px-6 py-5 font-black text-slate-800 text-xs uppercase">{row.name}</td>
                        <td className="px-6 py-5 italic text-slate-400 text-xs">{row.teacher}</td>
                        <td className="px-6 py-5 text-center font-black text-slate-800 text-sm">{row.matr}</td>
                      </tr>
                    ))}
                    <tr className="bg-slate-900 text-white font-black">
                      <td colSpan={2} className="px-6 py-6 font-black text-xs lg:text-sm uppercase tracking-widest">Total Geral da Escola</td>
                      <td className="px-6 py-6 text-center font-black text-xl">{generalReportData.totals.matr}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'ranking' && (
            <div className="space-y-6 animate-fade-in">
              <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-50 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 text-slate-400 text-[10px] font-black uppercase tracking-widest border-b border-slate-100">
                      <tr>
                        <th className="px-6 py-5 w-16">Pos.</th>
                        <th className="px-6 py-5">Aluno</th>
                        <th className="px-6 py-5 text-right">Classe</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {rankingData.map((item, idx) => (
                        <tr key={item.id} className="hover:bg-slate-50/50 transition-all group">
                          <td className="px-6 py-6 text-center">
                             {idx === 0 ? <Trophy size={24} className="text-yellow-500 mx-auto" /> : 
                              idx === 1 ? <Trophy size={22} className="text-slate-300 mx-auto" /> : 
                              idx === 2 ? <Trophy size={22} className="text-orange-400 mx-auto" /> : 
                              <span className="text-slate-400 font-black text-sm">{idx + 1}</span>}
                          </td>
                          <td className="px-6 py-6">
                            <span className="font-black text-slate-800 uppercase text-xs lg:text-sm tracking-tight leading-tight block">{item.name}</span>
                            <span className="text-[10px] lg:text-[11px] font-bold text-blue-600">{item.presences} presenças • {item.percent}</span>
                          </td>
                          <td className="px-6 py-6 text-right">
                            <span className="text-[10px] font-bold text-slate-400 uppercase bg-slate-100 px-3 py-1.5 rounded-lg">{item.className}</span>
                          </td>
                        </tr>
                      ))}
                      {rankingData.length === 0 && (
                        <tr><td colSpan={3} className="px-6 py-20 text-center text-slate-300 font-black uppercase text-xs">Nenhum dado de ranking disponível</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="text-right pt-8 opacity-40">
        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em] leading-relaxed">
          Créditos: Carlos Alves de Araujo<br/>
          Diácono e Secretário da EBD ADBrasil<br/>
          ADMSJP
        </p>
      </div>
    </div>
  );
};

export default Reports;
