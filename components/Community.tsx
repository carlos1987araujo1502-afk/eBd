
import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, MessageCircle, Cake, Send, Trash2, Calendar, 
  FileText, Bell, Star, Edit2, X, Share2, Image as ImageIcon, Plus, Loader2
} from 'lucide-react';
import { Student, QuarterlyLesson, WallPost } from '../types';
import { StorageService } from '../services/storage';

interface CommunityProps {
  students: Student[];
  churchId: string;
}

const Community: React.FC<CommunityProps> = ({ students, churchId }) => {
  const [activeTab, setActiveTab] = useState<'lessons' | 'wall'>('lessons');
  const [lessons, setLessons] = useState<QuarterlyLesson[]>([]);
  const [posts, setPosts] = useState<WallPost[]>([]);
  const [loading, setLoading] = useState(false);
  
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [newLesson, setNewLesson] = useState<Partial<QuarterlyLesson>>({ category: 'Adultos' });
  
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [newPost, setNewPost] = useState<Partial<WallPost>>({ type: 'notice' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const currentMonth = new Date().getMonth();
  const birthdayStudents = students.filter(s => {
    if (!s.active || !s.birthDate) return false;
    const month = parseInt(s.birthDate.split('-')[1]) - 1; 
    return month === currentMonth;
  }).sort((a, b) => {
    const dayA = parseInt(a.birthDate.split('-')[2]);
    const dayB = parseInt(b.birthDate.split('-')[2]);
    return dayA - dayB;
  });

  const monthNames = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
    "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"
  ];

  useEffect(() => {
    loadData();
  }, [churchId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [lessonsData, postsData] = await Promise.all([
        StorageService.getLessons(churchId),
        StorageService.getPosts(churchId)
      ]);
      setLessons(lessonsData);
      setPosts(postsData);
    } catch (error) {
      console.error("Erro ao carregar mural/lições:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveLesson = async () => {
    if (!newLesson.title || !newLesson.goldenText) return;
    const id = editingLessonId || 'less_' + Math.random().toString(36).substr(2, 9);
    
    const lesson: QuarterlyLesson = {
      id,
      churchId,
      title: newLesson.title,
      category: newLesson.category || 'Adultos',
      goldenText: newLesson.goldenText,
      dailyReading: newLesson.dailyReading || '',
      dateAdded: editingLessonId ? (newLesson.dateAdded || new Date().toISOString()) : new Date().toISOString(),
      pdfUrl: newLesson.pdfUrl
    };

    await StorageService.saveLesson(lesson);
    setShowLessonForm(false);
    loadData();
  };

  const handleSavePost = async () => {
    if (!newPost.content) return;
    const id = editingPostId || 'post_' + Math.random().toString(36).substr(2, 9);

    const post: WallPost = {
      id,
      churchId,
      title: newPost.title || 'Aviso',
      content: newPost.content,
      type: (newPost.type as 'update' | 'notice') || 'notice',
      date: editingPostId ? (newPost.date || new Date().toISOString()) : new Date().toISOString(),
      imageUrl: newPost.imageUrl
    };

    await StorageService.savePost(post);
    setEditingPostId(null);
    setNewPost({ type: 'notice' });
    loadData();
  };

  const handleDeleteLesson = async (id: string) => {
    if(window.confirm('Excluir esta lição permanentemente?')) {
        await StorageService.deleteLesson(id, churchId);
        loadData();
    }
  };

  const handleDeletePost = async (id: string) => {
    if(window.confirm('Excluir esta postagem?')) {
        await StorageService.deletePost(id, churchId);
        loadData();
    }
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="bg-gradient-to-r from-pink-500 to-orange-400 p-8 rounded-[2.5rem] shadow-lg text-white relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-3xl font-black flex items-center gap-3 tracking-tighter">
            <Star className="text-yellow-300 fill-yellow-300" />
            Mural da EBD
          </h2>
          <p className="opacity-90 mt-1 font-medium">Comunicação e aprendizado para toda a igreja.</p>
        </div>
        <div className="absolute top-0 right-0 p-4 opacity-10">
          <MessageCircle size={120} />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100">
            <button 
              onClick={() => setActiveTab('lessons')}
              className={`flex-1 py-3 px-4 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${activeTab === 'lessons' ? 'bg-orange-500 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}
            >
              <BookOpen size={18} /> Lições
            </button>
            <button 
              onClick={() => setActiveTab('wall')}
              className={`flex-1 py-3 px-4 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all ${activeTab === 'wall' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:bg-slate-50'}`}
            >
              <MessageCircle size={18} /> Mural
            </button>
          </div>

          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center text-slate-400 gap-4">
              <Loader2 className="animate-spin" size={32} />
              <p className="text-[10px] font-black uppercase tracking-widest">Sincronizando com Supabase...</p>
            </div>
          ) : activeTab === 'lessons' ? (
            <div className="space-y-4">
              <div className="flex justify-between items-center mb-2">
                <h3 className="text-xl font-black text-slate-800 tracking-tight">Estudos da Semana</h3>
                <button onClick={() => setShowLessonForm(true)} className="bg-slate-900 text-white px-5 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest flex items-center gap-2 hover:bg-black transition-all active:scale-95 shadow-lg">
                  <Plus size={16} /> Nova Lição
                </button>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {lessons.map(lesson => (
                  <div key={lesson.id} className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm hover:shadow-md transition-all group">
                    <div className="flex justify-between items-start mb-4">
                      <span className="text-[9px] font-black uppercase tracking-widest text-orange-600 bg-orange-50 px-3 py-1 rounded-full">{lesson.category}</span>
                      <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => handleDeleteLesson(lesson.id)} className="text-rose-400 hover:text-rose-600 p-1"><Trash2 size={16}/></button>
                      </div>
                    </div>
                    <h4 className="font-black text-slate-800 text-lg mb-2 uppercase tracking-tight leading-tight">{lesson.title}</h4>
                    <p className="text-xs text-slate-500 italic mb-4 line-clamp-3">"{lesson.goldenText}"</p>
                    {lesson.pdfUrl && (
                      <a href={lesson.pdfUrl} target="_blank" rel="noreferrer" className="text-blue-600 font-black uppercase text-[10px] tracking-widest flex items-center gap-2 hover:underline">
                        <FileText size={14} /> Acessar Conteúdo
                      </a>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="bg-white p-8 rounded-[2.5rem] shadow-sm border border-slate-100 space-y-4">
                <div className="flex gap-4">
                   <div className="w-12 h-12 bg-blue-100 text-blue-600 rounded-2xl flex items-center justify-center font-black text-xl shrink-0">P</div>
                   <textarea 
                    placeholder="O que você quer comunicar para a EBD hoje?"
                    value={newPost.content || ''}
                    onChange={e => setNewPost({...newPost, content: e.target.value})}
                    className="w-full bg-slate-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 outline-none resize-none font-medium text-slate-700 min-h-[120px] shadow-inner"
                  />
                </div>
                <div className="flex items-center justify-between pt-2">
                  <select 
                    value={newPost.type}
                    onChange={e => setNewPost({...newPost, type: e.target.value as any})}
                    className="bg-transparent text-[10px] font-black text-slate-400 uppercase tracking-widest outline-none cursor-pointer"
                  >
                    <option value="notice">Aviso Geral</option>
                    <option value="update">Novidade</option>
                  </select>
                  <button onClick={handleSavePost} className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-2xl font-black uppercase text-[10px] tracking-widest flex items-center gap-2 shadow-xl shadow-blue-100 transition-all active:scale-95">
                    <Send size={16} /> Publicar no Mural
                  </button>
                </div>
              </div>

              <div className="space-y-4">
                {posts.map(post => (
                  <div key={post.id} className="bg-white p-8 rounded-[2.5rem] border border-slate-50 shadow-sm relative group">
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-400 font-black text-xl">A</div>
                        <div>
                          <h4 className="font-black text-slate-800 text-sm uppercase tracking-tight">{post.title || 'Aviso'}</h4>
                          <span className="text-[9px] text-slate-400 font-bold uppercase">{new Date(post.date).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <button onClick={() => handleDeletePost(post.id)} className="text-slate-200 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"><Trash2 size={18} /></button>
                    </div>
                    <p className="text-slate-600 text-sm leading-relaxed font-medium">{post.content}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-[2.5rem] shadow-sm border border-slate-100 overflow-hidden">
            <div className="bg-pink-500 p-6 text-white">
              <h3 className="text-lg font-black uppercase tracking-tighter flex items-center gap-3">
                <Cake size={22} /> Aniversariantes
              </h3>
              <p className="text-[10px] font-black uppercase tracking-widest opacity-80 mt-1">{monthNames[currentMonth]} {new Date().getFullYear()}</p>
            </div>
            <div className="p-4 space-y-2">
              {birthdayStudents.map(student => (
                <div key={student.id} className="flex items-center justify-between p-4 rounded-2xl hover:bg-pink-50 transition-colors border border-transparent hover:border-pink-100">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-pink-100 text-pink-600 rounded-xl flex items-center justify-center font-black text-sm uppercase">{student.name.charAt(0)}</div>
                    <div>
                      <p className="text-xs font-black text-slate-800 uppercase tracking-tight">{student.name}</p>
                      <p className="text-[10px] text-slate-400 font-bold">Dia {student.birthDate.split('-')[2]}</p>
                    </div>
                  </div>
                  <Cake size={16} className="text-pink-300" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {showLessonForm && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-lg p-10 border border-slate-100">
            <div className="flex justify-between items-center mb-8">
              <h3 className="text-2xl font-black text-slate-800 tracking-tighter uppercase">Nova Lição</h3>
              <button onClick={() => setShowLessonForm(false)} className="text-slate-400 hover:text-slate-600"><X size={28} /></button>
            </div>
            <div className="space-y-5">
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Título</label>
                <input value={newLesson.title || ''} onChange={e => setNewLesson({...newLesson, title: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none shadow-inner" placeholder="Ex: Lição 01 - A Fé" />
              </div>
              <div className="space-y-1.5">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Versículo Áureo</label>
                <textarea value={newLesson.goldenText || ''} onChange={e => setNewLesson({...newLesson, goldenText: e.target.value})} className="w-full bg-slate-50 border border-slate-200 rounded-2xl p-4 text-sm font-bold outline-none shadow-inner" rows={3} placeholder="Texto principal da lição..." />
              </div>
              <button onClick={handleSaveLesson} className="w-full bg-slate-900 text-white py-5 rounded-2xl font-black uppercase text-xs tracking-widest shadow-xl active:scale-95 transition-all">Salvar Lição</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Community;
