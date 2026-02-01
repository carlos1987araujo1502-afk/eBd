
// Fix: Added churchId prop and fixed storage scoping for Lessons and Posts.
import React, { useState, useEffect, useRef } from 'react';
import { 
  BookOpen, MessageCircle, Cake, Send, Trash2, Calendar, 
  FileText, Bell, Star, Edit2, X, Share2, Image as ImageIcon, Plus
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
  
  // Forms & Edit State
  const [showLessonForm, setShowLessonForm] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState<string | null>(null);
  const [newLesson, setNewLesson] = useState<Partial<QuarterlyLesson>>({ category: 'Adultos' });
  
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [newPost, setNewPost] = useState<Partial<WallPost>>({ type: 'notice' });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Birthday Logic
  const currentMonth = new Date().getMonth(); // 0-11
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
    refreshData();
  }, [churchId]);

  const refreshData = () => {
    // Fix: Pass churchId to getLessons and getPosts.
    setLessons(StorageService.getLessons(churchId));
    setPosts(StorageService.getPosts(churchId));
  };

  // --- Lesson Handlers ---

  const handleCreateNewLesson = () => {
    setEditingLessonId(null);
    setNewLesson({ category: 'Adultos', title: '', goldenText: '', dailyReading: '' });
    setShowLessonForm(true);
  };

  const handleEditLesson = (lesson: QuarterlyLesson) => {
    setEditingLessonId(lesson.id);
    setNewLesson({ ...lesson });
    setShowLessonForm(true);
  };

  const handleSaveLesson = () => {
    if (!newLesson.title || !newLesson.goldenText) return;
    
    // If editing, use existing ID, else create new
    const id = editingLessonId || Math.random().toString(36).substr(2, 9);
    
    // Fix: Added churchId to QuarterlyLesson object.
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

    StorageService.saveLesson(lesson);
    setNewLesson({ category: 'Adultos' });
    setEditingLessonId(null);
    setShowLessonForm(false);
    refreshData();
  };

  const handleDeleteLesson = (id: string) => {
    if(window.confirm('Excluir esta lição permanentemente?')) {
        // Fix: Use deleteLesson with churchId.
        StorageService.deleteLesson(id, churchId);
        refreshData();
    }
  };

  // --- Post Handlers ---

  const handleEditPost = (post: WallPost) => {
    setEditingPostId(post.id);
    setNewPost({ ...post });
    window.scrollTo({ top: 0, behavior: 'smooth' }); // Scroll to form
  };

  const handleCancelEditPost = () => {
    setEditingPostId(null);
    setNewPost({ type: 'notice', title: '', content: '' });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSavePost = () => {
    if (!newPost.content) return;

    const id = editingPostId || Math.random().toString(36).substr(2, 9);

    // Fix: Added churchId to WallPost object.
    const post: WallPost = {
      id,
      churchId,
      title: newPost.title || 'Aviso',
      content: newPost.content,
      type: (newPost.type as 'update' | 'notice') || 'notice',
      date: editingPostId ? (newPost.date || new Date().toISOString()) : new Date().toISOString(),
      imageUrl: newPost.imageUrl
    };

    StorageService.savePost(post);
    setNewPost({ type: 'notice', title: '', content: '' });
    setEditingPostId(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
    refreshData();
  };

  const handleDeletePost = (id: string) => {
    if(window.confirm('Excluir esta postagem?')) {
        // Fix: Use deletePost with churchId.
        StorageService.deletePost(id, churchId);
        refreshData();
    }
  };

  const handleSharePost = async (post: WallPost) => {
    const textToShare = `*${post.title}*\n\n${post.content}\n\n_EBD Gestor Pro - ${new Date(post.date).toLocaleDateString()}_`;
    
    if (navigator.share) {
      try {
        await navigator.share({
          title: post.title,
          text: textToShare,
        });
      } catch (error) {
        console.log('Error sharing:', error);
      }
    } else {
      try {
        await navigator.clipboard.writeText(textToShare);
        alert('Conteúdo copiado para a área de transferência!');
      } catch (err) {
        alert('Não foi possível compartilhar.');
      }
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewPost({ ...newPost, imageUrl: reader.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const triggerFileInput = () => {
    fileInputRef.current?.click();
  };

  const removeImage = () => {
    setNewPost({ ...newPost, imageUrl: undefined });
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="animate-fade-in space-y-6">
      <div className="bg-gradient-to-r from-pink-500 to-orange-400 p-8 rounded-2xl shadow-lg text-white">
        <h2 className="text-3xl font-bold flex items-center gap-3">
          <Star className="text-yellow-300 fill-yellow-300" />
          Mural da EBD
        </h2>
        <p className="opacity-90 mt-2">Um espaço divertido para lições, avisos e celebrar a vida!</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="flex bg-white p-1 rounded-xl shadow-sm border border-gray-100">
            <button 
              type="button"
              onClick={() => setActiveTab('lessons')}
              className={`flex-1 py-3 px-4 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all ${activeTab === 'lessons' ? 'bg-orange-100 text-orange-600' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <BookOpen size={20} />
              Lições do Trimestre
            </button>
            <button 
              type="button"
              onClick={() => setActiveTab('wall')}
              className={`flex-1 py-3 px-4 rounded-lg font-semibold flex items-center justify-center gap-2 transition-all ${activeTab === 'wall' ? 'bg-blue-100 text-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}
            >
              <MessageCircle size={20} />
              Mural de Avisos
            </button>
          </div>

          <div className="space-y-6">
            {activeTab === 'lessons' ? (
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <h3 className="text-xl font-bold text-gray-800">Lições Disponíveis</h3>
                  <button 
                    onClick={handleCreateNewLesson}
                    className="flex items-center gap-2 bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm"
                  >
                    <Plus size={18} /> Nova Lição
                  </button>
                </div>
                
                {lessons.length === 0 ? (
                  <div className="bg-white p-12 text-center rounded-xl border border-gray-100 text-gray-400">
                    <BookOpen size={48} className="mx-auto mb-4 opacity-20" />
                    <p>Nenhuma lição cadastrada para este trimestre.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {lessons.map(lesson => (
                      <div key={lesson.id} className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow relative group">
                        <div className="flex justify-between items-start mb-3">
                          <span className="text-xs font-bold uppercase tracking-wider text-orange-600 bg-orange-50 px-2 py-1 rounded">
                            {lesson.category}
                          </span>
                          <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => handleEditLesson(lesson)} className="p-1.5 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded"><Edit2 size={16}/></button>
                            <button onClick={() => handleDeleteLesson(lesson.id)} className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded"><Trash2 size={16}/></button>
                          </div>
                        </div>
                        <h4 className="font-bold text-gray-800 text-lg mb-2">{lesson.title}</h4>
                        <p className="text-sm text-gray-600 line-clamp-2 italic mb-4">"{lesson.goldenText}"</p>
                        {lesson.pdfUrl && (
                          <a href={lesson.pdfUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm text-blue-600 font-semibold hover:underline">
                            <FileText size={16} /> Ver PDF da Lição
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-6">
                <div className="bg-white p-6 rounded-xl border border-gray-100 shadow-sm">
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-blue-100 text-blue-600 rounded-full flex items-center justify-center font-black">
                      {StorageService.getCurrentUser()?.name.charAt(0)}
                    </div>
                    <input 
                      type="text"
                      placeholder="Título do aviso..."
                      value={newPost.title || ''}
                      onChange={e => setNewPost({...newPost, title: e.target.value})}
                      className="flex-1 bg-gray-50 border-none rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 outline-none font-semibold"
                    />
                  </div>
                  <textarea 
                    placeholder="O que você quer comunicar para a EBD?"
                    value={newPost.content || ''}
                    onChange={e => setNewPost({...newPost, content: e.target.value})}
                    className="w-full bg-gray-50 border-none rounded-lg px-4 py-3 focus:ring-2 focus:ring-blue-500 outline-none resize-none min-h-[100px]"
                  />
                  
                  {newPost.imageUrl && (
                    <div className="mt-4 relative inline-block">
                      <img src={newPost.imageUrl} alt="Upload" className="max-h-48 rounded-lg border border-gray-200" />
                      <button onClick={removeImage} className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600">
                        <X size={14} />
                      </button>
                    </div>
                  )}

                  <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-50">
                    <div className="flex gap-2">
                      <button onClick={triggerFileInput} className="p-2 text-gray-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors flex items-center gap-2 text-sm font-medium">
                        <ImageIcon size={20} />
                        <span className="hidden sm:inline">Imagem</span>
                      </button>
                      <input type="file" ref={fileInputRef} onChange={handleImageUpload} accept="image/*" className="hidden" />
                      
                      <select 
                        value={newPost.type}
                        onChange={e => setNewPost({...newPost, type: e.target.value as any})}
                        className="bg-transparent border-none text-sm text-gray-500 font-medium focus:ring-0 cursor-pointer"
                      >
                        <option value="notice">Aviso Geral</option>
                        <option value="update">Atualização</option>
                      </select>
                    </div>
                    <div className="flex gap-2">
                      {editingPostId && (
                        <button onClick={handleCancelEditPost} className="px-4 py-2 text-gray-500 font-semibold hover:bg-gray-100 rounded-lg">
                          Cancelar
                        </button>
                      )}
                      <button 
                        onClick={handleSavePost}
                        disabled={!newPost.content}
                        className={`flex items-center gap-2 px-6 py-2 rounded-lg font-bold text-white shadow-md transition-all active:scale-95 ${!newPost.content ? 'bg-gray-300' : 'bg-blue-600 hover:bg-blue-700'}`}
                      >
                        <Send size={18} />
                        {editingPostId ? 'Salvar Edição' : 'Postar'}
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  {posts.length === 0 ? (
                    <div className="bg-white p-12 text-center rounded-xl border border-gray-100 text-gray-400">
                      <MessageCircle size={48} className="mx-auto mb-4 opacity-20" />
                      <p>Nenhuma postagem no mural ainda.</p>
                    </div>
                  ) : (
                    posts.map(post => (
                      <div key={post.id} className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden">
                        <div className="p-6">
                          <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 text-white rounded-full flex items-center justify-center font-black shadow-sm">
                                {post.title?.charAt(0) || 'A'}
                              </div>
                              <div>
                                <h4 className="font-bold text-gray-800 leading-none">{post.title}</h4>
                                <div className="flex items-center gap-2 mt-1">
                                  <span className={`text-[10px] font-bold uppercase px-1.5 py-0.5 rounded ${post.type === 'update' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                                    {post.type === 'update' ? 'Novidade' : 'Aviso'}
                                  </span>
                                  <span className="text-[10px] text-gray-400 flex items-center gap-1">
                                    <Calendar size={10} /> {new Date(post.date).toLocaleDateString()}
                                  </span>
                                </div>
                              </div>
                            </div>
                            <div className="flex gap-1">
                              <button onClick={() => handleSharePost(post)} className="p-2 text-gray-400 hover:text-green-600 hover:bg-green-50 rounded-lg transition-colors"><Share2 size={16} /></button>
                              <button onClick={() => handleEditPost(post)} className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"><Edit2 size={16} /></button>
                              <button onClick={() => handleDeletePost(post.id)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={16} /></button>
                            </div>
                          </div>
                          <p className="text-gray-700 whitespace-pre-wrap leading-relaxed">{post.content}</p>
                          {post.imageUrl && (
                            <img src={post.imageUrl} alt="Post content" className="mt-4 rounded-xl border border-gray-100 w-full object-cover max-h-96" />
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="bg-gradient-to-br from-pink-500 to-rose-600 p-6 text-white">
              <div className="flex items-center gap-3 mb-1">
                <Cake size={24} className="text-pink-200" />
                <h3 className="text-lg font-bold">Aniversariantes</h3>
              </div>
              <p className="text-pink-100 text-sm">{monthNames[currentMonth]} de {new Date().getFullYear()}</p>
            </div>
            <div className="p-4">
              {birthdayStudents.length === 0 ? (
                <p className="text-center py-8 text-gray-400 text-sm">Nenhum aniversariante este mês.</p>
              ) : (
                <div className="space-y-3">
                  {birthdayStudents.map(student => (
                    <div key={student.id} className="flex items-center justify-between p-3 rounded-xl hover:bg-pink-50 transition-colors border border-transparent hover:border-pink-100">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-pink-100 text-pink-600 rounded-full flex items-center justify-center font-bold text-sm">
                          {student.name.charAt(0)}
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-800">{student.name}</p>
                          <p className="text-[10px] text-gray-400 font-medium">Dia {student.birthDate.split('-')[2]}</p>
                        </div>
                      </div>
                      <div className="text-pink-400">
                        <Cake size={16} />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
              <Bell size={18} className="text-orange-500" />
              Lembretes Úteis
            </h3>
            <ul className="space-y-4">
              <li className="flex gap-3 text-sm">
                <div className="w-2 h-2 bg-orange-400 rounded-full mt-1.5 shrink-0" />
                <p className="text-gray-600">Prepare o material da lição com antecedência.</p>
              </li>
              <li className="flex gap-3 text-sm">
                <div className="w-2 h-2 bg-blue-400 rounded-full mt-1.5 shrink-0" />
                <p className="text-gray-600">Lembre-se de registrar a frequência logo após a aula.</p>
              </li>
              <li className="flex gap-3 text-sm">
                <div className="w-2 h-2 bg-pink-400 rounded-full mt-1.5 shrink-0" />
                <p className="text-gray-600">Comemore os aniversários e motive seus alunos!</p>
              </li>
            </ul>
          </div>
        </div>
      </div>

      {showLessonForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 animate-fade-in">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg p-8 overflow-hidden">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-2xl font-black text-gray-800 tracking-tight">
                {editingLessonId ? 'Editar Lição' : 'Cadastrar Nova Lição'}
              </h3>
              <button onClick={() => setShowLessonForm(false)} className="text-gray-400 hover:text-gray-600 transition-colors">
                <X size={24} />
              </button>
            </div>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Categoria</label>
                  <select 
                    value={newLesson.category}
                    onChange={e => setNewLesson({...newLesson, category: e.target.value})}
                    className="w-full bg-gray-50 border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 outline-none"
                  >
                    <option>Maternal</option>
                    <option>Jardim</option>
                    <option>Primários</option>
                    <option>Juniores</option>
                    <option>Adolescentes</option>
                    <option>Jovens</option>
                    <option>Adultos</option>
                  </select>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Título da Lição</label>
                  <input 
                    value={newLesson.title || ''}
                    onChange={e => setNewLesson({...newLesson, title: e.target.value})}
                    className="w-full bg-gray-50 border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 outline-none"
                    placeholder="Ex: Lição 01 - ..."
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Texto Áureo</label>
                <textarea 
                  value={newLesson.goldenText || ''}
                  onChange={e => setNewLesson({...newLesson, goldenText: e.target.value})}
                  className="w-full bg-gray-50 border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 outline-none resize-none"
                  rows={2}
                  placeholder="O versículo chave da lição..."
                />
              </div>

              <div>
                <label className="block text-xs font-black text-gray-400 uppercase tracking-widest mb-1">Link do PDF (Opcional)</label>
                <input 
                  value={newLesson.pdfUrl || ''}
                  onChange={e => setNewLesson({...newLesson, pdfUrl: e.target.value})}
                  className="w-full bg-gray-50 border-gray-200 rounded-xl p-3 focus:ring-2 focus:ring-orange-500 outline-none"
                  placeholder="https://link-do-pdf-da-licao.com"
                />
              </div>

              <div className="pt-6 flex gap-3">
                <button 
                  onClick={() => setShowLessonForm(false)}
                  className="flex-1 px-6 py-3 bg-gray-100 text-gray-600 rounded-xl font-bold hover:bg-gray-200 transition-colors"
                >
                  Cancelar
                </button>
                <button 
                  onClick={handleSaveLesson}
                  className="flex-[2] bg-orange-500 text-white px-8 py-3 rounded-xl font-bold shadow-lg hover:bg-orange-600 transition-all active:scale-95"
                >
                  {editingLessonId ? 'Salvar Alterações' : 'Cadastrar Lição'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Community;
