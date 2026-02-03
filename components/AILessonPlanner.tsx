
import React, { useState } from 'react';
import { Sparkles, Loader2, BookOpen, ImageIcon, Download, Share2 } from 'lucide-react';
import { generateLessonPlan, generateVisualAid } from '../services/gemini';
import ReactMarkdown from 'react-markdown';

const AILessonPlanner: React.FC = () => {
  const [topic, setTopic] = useState('');
  const [ageGroup, setAgeGroup] = useState('Adultos');
  const [loading, setLoading] = useState(false);
  const [loadingImage, setLoadingImage] = useState(false);
  const [result, setResult] = useState('');
  const [visualAidUrl, setVisualAidUrl] = useState<string | null>(null);

  const handleGenerate = async () => {
    if (!topic) return;
    setLoading(true);
    setVisualAidUrl(null);
    const plan = await generateLessonPlan(topic, ageGroup);
    setResult(plan);
    setLoading(false);
  };

  const handleGenerateImage = async () => {
    if (!topic) return;
    setLoadingImage(true);
    const imageUrl = await generateVisualAid(topic, ageGroup);
    setVisualAidUrl(imageUrl);
    setLoadingImage(false);
  };

  const downloadImage = () => {
    if (!visualAidUrl) return;
    const link = document.createElement('a');
    link.href = visualAidUrl;
    link.download = `auxilio-visual-${topic.toLowerCase().replace(/\s+/g, '-')}.png`;
    link.click();
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8 pb-10 animate-fade-in">
      <div className="bg-gradient-to-br from-indigo-600 via-blue-700 to-indigo-900 rounded-[2.5rem] p-10 text-white shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 p-8 opacity-10">
          <Sparkles size={120} />
        </div>
        <div className="relative z-10">
          <h2 className="text-4xl font-black mb-3 flex items-center gap-3 tracking-tighter">
            <Sparkles className="text-yellow-300 animate-pulse" size={32} />
            Planejador de Aulas IA
          </h2>
          <p className="text-blue-100 font-medium text-lg max-w-2xl leading-relaxed">
            Potencialize seu ensino com a inteligência artificial do Google Gemini. Gere esboços bíblicos e auxílios visuais personalizados em segundos.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Input Form */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 h-fit space-y-8">
            <h3 className="font-black text-slate-800 uppercase text-xs tracking-widest flex items-center gap-3 border-b border-slate-50 pb-4">
              <BookOpen size={20} className="text-blue-600"/> 
              Configurar Aula
            </h3>
            
            <div className="space-y-6">
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Tema da Aula</label>
                <input 
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Ex: A Parábola do Filho Pródigo"
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-5 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 shadow-inner"
                />
              </div>
              
              <div className="space-y-2">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Faixa Etária</label>
                <select 
                  value={ageGroup}
                  onChange={(e) => setAgeGroup(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-5 font-bold text-slate-800 outline-none focus:ring-2 focus:ring-blue-500 shadow-inner appearance-none"
                >
                  <option>Maternal (2-3 anos)</option>
                  <option>Jardim (4-6 anos)</option>
                  <option>Primários (7-9 anos)</option>
                  <option>Juniores (10-12 anos)</option>
                  <option>Adolescentes (13-17 anos)</option>
                  <option>Jovens (18-25 anos)</option>
                  <option>Adultos</option>
                  <option>Casais</option>
                </select>
              </div>

              <div className="space-y-3 pt-4">
                <button 
                  onClick={handleGenerate}
                  disabled={loading || !topic}
                  className={`w-full py-5 rounded-2xl font-black uppercase text-xs tracking-widest text-white transition-all flex justify-center items-center gap-3 shadow-xl active:scale-95 ${
                    loading || !topic ? 'bg-slate-300 cursor-not-allowed' : 'bg-slate-900 hover:bg-black shadow-slate-200'
                  }`}
                >
                  {loading ? <Loader2 className="animate-spin" size={20} /> : <Sparkles size={20} />}
                  {loading ? 'Gerando Esboço...' : 'Gerar Esboço de Aula'}
                </button>

                {result && !loading && (
                  <button 
                    onClick={handleGenerateImage}
                    disabled={loadingImage}
                    className={`w-full py-5 rounded-2xl font-black uppercase text-xs tracking-widest transition-all flex justify-center items-center gap-3 border-2 active:scale-95 ${
                      loadingImage ? 'bg-slate-50 border-slate-100 text-slate-400' : 'bg-white border-blue-600 text-blue-600 hover:bg-blue-50'
                    }`}
                  >
                    {loadingImage ? <Loader2 className="animate-spin" size={20} /> : <ImageIcon size={20} />}
                    {loadingImage ? 'Criando Imagem...' : 'Gerar Auxílio Visual IA'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {visualAidUrl && (
            <div className="bg-white p-4 rounded-[2.5rem] shadow-sm border border-slate-100 animate-fade-in overflow-hidden">
               <div className="aspect-video rounded-[1.8rem] overflow-hidden mb-4 relative group">
                  <img src={visualAidUrl} alt="Visual Aid" className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                     <button onClick={downloadImage} className="bg-white p-3 rounded-full text-slate-900 shadow-xl hover:scale-110 transition-transform">
                        <Download size={24} />
                     </button>
                  </div>
               </div>
               <div className="px-2 pb-2 flex justify-between items-center">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Auxílio Visual Gerado</span>
                  <button onClick={downloadImage} className="text-blue-600 font-black uppercase text-[10px] tracking-widest hover:underline">Baixar Imagem</button>
               </div>
            </div>
          )}
        </div>

        {/* Output Area */}
        <div className="lg:col-span-8 bg-white p-10 rounded-[3rem] shadow-sm border border-slate-100 min-h-[600px] relative">
          {result ? (
            <article className="prose prose-slate prose-lg max-w-none animate-fade-in">
              <div className="flex justify-between items-start mb-8 border-b border-slate-50 pb-6">
                 <div>
                   <h3 className="text-3xl font-black text-slate-900 m-0 tracking-tight">{topic}</h3>
                   <span className="text-[10px] font-black uppercase tracking-[0.2em] text-blue-600 bg-blue-50 px-3 py-1 rounded-full">{ageGroup}</span>
                 </div>
                 <button className="text-slate-300 hover:text-blue-600 p-2 transition-colors"><Share2 size={24} /></button>
              </div>
              <ReactMarkdown>{result}</ReactMarkdown>
            </article>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-300 space-y-6">
              <div className="w-24 h-24 bg-slate-50 rounded-full flex items-center justify-center border-4 border-slate-100">
                <Sparkles size={48} className="opacity-30" />
              </div>
              <div className="text-center space-y-2">
                <p className="font-black uppercase tracking-widest text-sm">Pronto para Criar?</p>
                <p className="text-slate-400 max-w-xs text-sm font-medium">Preencha os dados ao lado para gerar um conteúdo teológico e pedagógico exclusivo para sua classe.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AILessonPlanner;
