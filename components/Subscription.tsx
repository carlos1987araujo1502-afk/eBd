
import React, { useState, useEffect } from 'react';
import { Gem, CheckCircle2, CreditCard, Key, ArrowRight, ShieldCheck, Zap, CalendarDays, TicketPercent, Users2 } from 'lucide-react';
import { StorageService } from '../services/storage';

interface SubscriptionProps {
  churchId: string;
  subscriptionStatus: string;
  onUpdate: () => void;
}

const Subscription: React.FC<SubscriptionProps> = ({ churchId, subscriptionStatus, onUpdate }) => {
  const [key, setKey] = useState('');
  const [isActivating, setIsActivating] = useState(false);
  const [remainingSpots, setRemainingSpots] = useState<number>(30);
  const isPlus = subscriptionStatus === 'active';

  useEffect(() => {
    // Fix: Fetch remaining spots asynchronously in useEffect instead of synchronous useMemo.
    const loadSpots = async () => {
      const spots = await StorageService.getRemainingPromoSpots();
      setRemainingSpots(spots);
    };
    loadSpots();
  }, []);

  const handleActivate = async () => {
    if (!key.trim()) return;
    setIsActivating(true);
    
    // Simulate some network delay for better UX
    try {
      const success = await StorageService.useAccessKey(key, churchId);
      if (success) {
        alert('Glória a Deus! Sua Versão PLUS foi ativada com sucesso.');
        setKey('');
        onUpdate();
      } else {
        alert('Chave inválida ou já utilizada. Por favor, verifique os dados.');
      }
    } catch (e) {
        alert('Ocorreu um erro ao validar a chave.');
    } finally {
      setIsActivating(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in pb-20">
      <div className="text-center space-y-4">
        <div className="inline-flex items-center gap-2 bg-blue-100 text-blue-700 px-4 py-2 rounded-full text-xs font-black uppercase tracking-widest shadow-sm">
          <Zap size={14} /> Planos e Assinaturas
        </div>
        <h2 className="text-4xl font-black text-slate-800 tracking-tighter">
          Eleve sua EBD para a <span className="text-blue-600">Versão PLUS</span>
        </h2>
        <p className="text-slate-500 max-w-xl mx-auto font-medium">
          Tenha acesso a recursos exclusivos de Inteligência Artificial, Relatórios Avançados e Gestão Profissional.
        </p>
      </div>

      {/* Promo Banner - Dinâmico */}
      <div className={`bg-gradient-to-r ${remainingSpots > 5 ? 'from-amber-500 to-orange-600' : 'from-rose-600 to-red-700'} rounded-[2rem] p-6 text-white shadow-xl flex flex-col md:flex-row items-center justify-between gap-6 border-b-4 ${remainingSpots > 5 ? 'border-orange-800' : 'border-red-900'} transition-all`}>
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
            <TicketPercent size={32} />
          </div>
          <div>
            <h4 className="text-xl font-black uppercase tracking-tighter">Oferta de Lançamento</h4>
            <p className="text-sm font-bold opacity-90">Válido apenas para os <span className="underline decoration-white underline-offset-4">30 primeiros usuários</span> até 28/02/2026.</p>
          </div>
        </div>
        <div className={`flex items-center gap-2 px-4 py-2 rounded-xl border border-white/20 ${remainingSpots <= 5 && remainingSpots > 0 ? 'bg-white text-red-600 animate-pulse' : 'bg-white/10'}`}>
          <Users2 size={18} />
          <span className="text-xs font-black uppercase tracking-widest">
            {remainingSpots > 0 ? `Restam ${remainingSpots} Vagas` : 'Promoção Encerrada'}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Pricing Card */}
        <div className={`relative bg-white rounded-[3rem] p-10 border-4 transition-all ${isPlus ? 'border-emerald-500 shadow-emerald-100' : 'border-blue-600 shadow-blue-100'} shadow-2xl`}>
          {isPlus && (
            <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-emerald-500 text-white px-6 py-2 rounded-full text-xs font-black uppercase tracking-widest flex items-center gap-2">
              <ShieldCheck size={16} /> Sua Assinatura está Ativa
            </div>
          )}
          
          <div className="flex justify-between items-start mb-8">
            <div>
              <h3 className="text-2xl font-black text-slate-800 uppercase tracking-tighter">Promoção VIP</h3>
              <p className="text-slate-400 text-[10px] font-bold uppercase tracking-widest">Licença Anual Ilimitada</p>
            </div>
            <div className="w-16 h-16 bg-blue-50 text-blue-600 rounded-3xl flex items-center justify-center">
              <Gem size={32} />
            </div>
          </div>

          <div className="mb-10">
            <div className="flex items-baseline gap-1">
              <span className="text-4xl font-black text-slate-900">R$ 69,90</span>
              <span className="text-slate-400 font-bold uppercase text-[10px]">/ 365 Dias</span>
            </div>
            <div className="mt-3 flex items-center gap-2 text-blue-600 bg-blue-50 px-3 py-1 rounded-full w-fit">
              <CalendarDays size={14} />
              <p className="text-[10px] font-black uppercase tracking-tighter">Válido até 31 de Dezembro de 2026</p>
            </div>
            
            {/* Post-promo info */}
            <div className="mt-6 p-4 bg-slate-50 rounded-2xl border border-slate-100">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Valor Pós-Promoção</p>
                <p className="text-sm font-bold text-slate-600">Após o período promocional ou limite de 30 usuários, o valor será de <span className="text-slate-900">R$ 19,90 mensais</span>.</p>
            </div>
          </div>

          <ul className="space-y-4 mb-10">
            {[
              'Planejador de Aulas com IA (Gemini)',
              'Emissão de Certificados PRO em PDF',
              'Relatórios de Ranking de Frequência',
              'Suporte Prioritário via WhatsApp',
              'Gestão de Múltiplas Classes',
              'Exportação de Dados (CSV/PDF)'
            ].map((benefit, i) => (
              <li key={i} className="flex items-center gap-3 text-sm font-medium text-slate-600">
                <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
                {benefit}
              </li>
            ))}
          </ul>

          {!isPlus && (
            <a 
              href="https://mpago.la/2NkhJU8" 
              target="_blank" 
              rel="noreferrer"
              className={`w-full py-5 rounded-2xl font-black uppercase text-sm tracking-tighter flex items-center justify-center gap-3 shadow-xl transition-all active:scale-95 group ${remainingSpots > 0 ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-200' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}
            >
              <CreditCard size={20} />
              {remainingSpots > 0 ? 'Garantir Minha Vaga' : 'Vagas Esgotadas'}
              {remainingSpots > 0 && <ArrowRight size={20} className="group-hover:translate-x-1 transition-transform" />}
            </a>
          )}
        </div>

        {/* Activation Section */}
        <div className="bg-slate-900 rounded-[3rem] p-10 text-white shadow-2xl flex flex-col justify-center border-t-8 border-blue-600">
          <div className="mb-8">
            <div className="w-14 h-14 bg-slate-800 text-blue-400 rounded-2xl flex items-center justify-center mb-6">
              <Key size={28} />
            </div>
            <h3 className="text-2xl font-black tracking-tight">Já possui uma chave?</h3>
            <p className="text-slate-400 text-sm mt-2">
              Se você já realizou o pagamento, insira o código de ativação enviado para o seu e-mail abaixo.
            </p>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-500 uppercase tracking-widest ml-1">Chave de Acesso</label>
              <input 
                type="text"
                placeholder="Ex: ABCD-1234-EFGH"
                value={key}
                onChange={(e) => setKey(e.target.value.toUpperCase())}
                disabled={isPlus || isActivating}
                className="w-full bg-white border-2 border-white rounded-2xl py-5 px-6 outline-none focus:border-blue-500 font-mono tracking-widest font-black text-xl text-black transition-all placeholder:text-slate-400 shadow-inner"
              />
            </div>

            <button 
              onClick={handleActivate}
              disabled={isPlus || isActivating || !key.trim()}
              className={`w-full py-5 rounded-2xl font-black uppercase text-sm tracking-tighter transition-all flex items-center justify-center gap-3 ${
                isPlus 
                  ? 'bg-emerald-500/20 text-emerald-400 cursor-default' 
                  : isActivating || !key.trim()
                    ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    : 'bg-white text-slate-900 hover:bg-blue-50 active:scale-95 shadow-lg'
              }`}
            >
              {isPlus ? (
                <>
                  <ShieldCheck size={20} /> Licença Ativa
                </>
              ) : (
                <>
                  {isActivating ? 'Validando...' : 'Ativar Versão Plus'}
                  {!isActivating && <ArrowRight size={20} />}
                </>
              )}
            </button>
          </div>

          <div className="mt-8 pt-8 border-t border-slate-800">
             <div className="flex items-center gap-3 text-slate-500">
                <ShieldCheck size={20} className="text-blue-500" />
                <p className="text-[10px] font-bold uppercase tracking-widest leading-relaxed">
                  Pagamento 100% Seguro & <br/>Ativação Instantânea
                </p>
             </div>
          </div>
        </div>
      </div>

      <div className="text-center py-12 opacity-40">
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest leading-relaxed">
          Dúvidas sobre assinaturas? Entre em contato com nosso suporte técnico.<br/>
          Créditos: Carlos Alves de Araujo | EBD Gestor Pro
        </p>
      </div>
    </div>
  );
};

export default Subscription;
