
import React, { useState, useMemo } from 'react';
import { 
  Users, Calendar, DollarSign, TrendingUp, BookOpen, 
  ChevronLeft, ChevronRight, BarChart3, LineChart as LineChartIcon
} from 'lucide-react';
import { Student, AttendanceRecord, ClassRoom, UserRole } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, Cell 
} from 'recharts';

// Define the PeriodType used for dashboard filtering
type PeriodType = 'Dia' | 'Mês' | 'Trimestre' | 'Ano';

interface DashboardProps {
  students: Student[];
  attendance: AttendanceRecord[];
  classes: ClassRoom[];
  trialDays?: number;
  isTrial?: boolean;
  role?: UserRole;
  userName?: string;
}

const StatCard: React.FC<{ 
  title: string; 
  value: string | number; 
  subtitle: string; 
  icon: React.ReactNode; 
  color: string; 
}> = ({ title, value, subtitle, icon, color }) => (
  <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex items-center gap-6 transition-all hover:shadow-md h-full">
    <div className={`w-16 h-16 rounded-full ${color} flex items-center justify-center shrink-0 shadow-inner`}>
      {icon}
    </div>
    <div className="flex flex-col">
      <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">{title}</p>
      <h3 className="text-3xl font-black text-slate-800 leading-none">{value}</h3>
      <p className="text-[10px] text-slate-400 mt-2 font-medium">{subtitle}</p>
    </div>
  </div>
);

const Dashboard: React.FC<DashboardProps> = ({ students, attendance, classes, trialDays, isTrial, role, userName }) => {
  const [activePeriod, setActivePeriod] = useState<PeriodType>('Mês');
  const [currentDate, setCurrentDate] = useState(new Date());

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

  const dashboardData = useMemo(() => {
    const start = new Date(currentDate);
    const end = new Date(currentDate);

    if (activePeriod === 'Dia') {
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
    } else if (activePeriod === 'Mês') {
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(end.getMonth() + 1, 0);
      end.setHours(23, 59, 59, 999);
    } else if (activePeriod === 'Trimestre') {
      const quarter = Math.floor(start.getMonth() / 3);
      start.setMonth(quarter * 3, 1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(start.getMonth() + 3, 0);
      end.setHours(23, 59, 59, 999);
    } else {
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      end.setMonth(11, 31);
      end.setHours(23, 59, 59, 999);
    }

    const records = attendance.filter(r => {
      const d = new Date(r.date);
      return d >= start && d <= end;
    });

    const totalStudents = students.filter(s => s.active).length;
    const totalOfferings = records.reduce((acc, r) => acc + r.offeringValue, 0);
    const totalVisitors = records.reduce((acc, r) => acc + r.visitorsCount, 0);
    const totalPresence = records.reduce((acc, r) => acc + r.presentStudentIds.length, 0);

    // Data for Bar Chart: Presence % per class
    const barData = classes.map(cls => {
      const clsRecords = records.filter(r => r.classId === cls.id);
      const enrolled = students.filter(s => s.classId === cls.id && s.active).length;
      const present = clsRecords.reduce((acc, r) => acc + r.presentStudentIds.length, 0);
      const possible = clsRecords.length * enrolled;
      const percentage = possible > 0 ? Math.round((present / possible) * 100) : 0;
      return { name: cls.name, percentage };
    }).filter(d => d.percentage > 0 || classes.length <= 5);

    // Data for Line Chart: Total Presence over time (Grouped by date)
    const presenceByDate: Record<string, number> = {};
    records.forEach(r => {
      presenceByDate[r.date] = (presenceByDate[r.date] || 0) + r.presentStudentIds.length;
    });
    const lineData = Object.entries(presenceByDate)
      .map(([date, value]) => ({ 
        date: new Date(date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }), 
        value 
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    return { 
      totalStudents, 
      totalOfferings, 
      totalVisitors, 
      totalPresence,
      reportsCount: records.length,
      barData,
      lineData
    };
  }, [activePeriod, currentDate, attendance, students, classes]);

  return (
    <div className="space-y-6 animate-fade-in w-full mx-auto pb-20 px-2 lg:px-0">
      
      {/* Welcome Heading */}
      <div className="mb-10">
        <h1 className="text-4xl font-black text-slate-800 tracking-tighter">Painel Geral</h1>
        <p className="text-xl font-bold text-slate-500 mt-1">Olá, {userName?.split(' ')[0] || 'Usuário'} 👋</p>
      </div>

      {/* Period Filter UI - Expands horizontally on Desktop */}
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

      {/* KPI Cards - Grid 4 cols on Desktop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Total Alunos (Ativos)" 
          value={dashboardData.totalStudents} 
          subtitle="Base de cadastros" 
          icon={<Users size={28} className="text-white" />} 
          color="bg-blue-500" 
        />
        
        <StatCard 
          title="Ofertas no Período" 
          value={`R$ ${dashboardData.totalOfferings.toFixed(2)}`} 
          subtitle={`${dashboardData.reportsCount} relatórios somados`} 
          icon={<DollarSign size={28} className="text-white" />} 
          color="bg-emerald-500" 
        />

        <StatCard 
          title="Total Visitantes" 
          value={dashboardData.totalVisitors} 
          subtitle="No período selecionado" 
          icon={<TrendingUp size={28} className="text-white" />} 
          color="bg-indigo-500" 
        />

        <StatCard 
          title="Presenças Totais" 
          value={dashboardData.totalPresence} 
          subtitle="Contagem única (Dia/Aluno)" 
          icon={<BookOpen size={28} className="text-white" />} 
          color="bg-orange-500" 
        />
      </div>

      {/* Charts Section - Side by side on large screens */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bar Chart: Frequency by Class */}
        <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <BarChart3 className="text-blue-600" size={20} />
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Frequência por Classe (%)</h3>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={dashboardData.barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 'bold', fill: '#94a3b8' }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 'bold', fill: '#94a3b8' }}
                  domain={[0, 100]}
                />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: 'bold' }}
                />
                <Bar dataKey="percentage" radius={[8, 8, 0, 0]}>
                  {dashboardData.barData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index % 2 === 0 ? '#2563eb' : '#4f46e5'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Line Chart: Evolution */}
        <div className="bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <LineChartIcon className="text-orange-600" size={20} />
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-widest">Evolução das Frequências</h3>
          </div>
          <div className="h-80 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dashboardData.lineData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="date" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 'bold', fill: '#94a3b8' }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 'bold', fill: '#94a3b8' }}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)', fontSize: '12px', fontWeight: 'bold' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#f97316" 
                  strokeWidth={4} 
                  dot={{ r: 6, fill: '#f97316', strokeWidth: 2, stroke: '#fff' }}
                  activeDot={{ r: 8 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Subscription Indicator (Small footer style) */}
      {isTrial && (
        <div className="bg-amber-50 border border-amber-100 rounded-2xl p-4 text-center">
          <p className="text-[10px] font-black text-amber-800 uppercase tracking-widest">
            Trial Ativo: {trialDays} dias restantes
          </p>
        </div>
      )}

      {/* Bottom Branding Credits */}
      <div className="text-center py-4 opacity-40">
        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-[0.1em] leading-relaxed">
          Créditos: Carlos Alves de Araujo<br/>
          Diácono e Secretário da EBD ADBrasil<br/>
          ADMSJP
        </p>
      </div>
    </div>
  );
};

export default Dashboard;
