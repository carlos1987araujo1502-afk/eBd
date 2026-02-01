
import { Student, Teacher, ClassRoom, AttendanceRecord, ChurchSettings, QuarterlyLesson, WallPost, Church, AppUser, AccessKey, CertificateTemplate } from '../types';

const STORAGE_KEYS = {
  CHURCHES: 'ebd_saas_churches',
  USERS: 'ebd_saas_users',
  KEYS: 'ebd_saas_keys',
  CURRENT_USER: 'ebd_saas_session_user',
  STUDENTS: 'ebd_data_students_',
  TEACHERS: 'ebd_data_teachers_',
  CLASSES: 'ebd_data_classes_',
  ATTENDANCE: 'ebd_data_attendance_',
  SETTINGS: 'ebd_data_settings_',
  LESSONS: 'ebd_data_lessons_',
  POSTS: 'ebd_data_posts_',
  PROMO_SPOTS: 'ebd_promo_remaining_v30'
};

const initSaaS = () => {
  if (!localStorage.getItem(STORAGE_KEYS.CHURCHES)) {
    const defaultChurchId = 'church_main';
    const initialChurch: Church = {
      id: defaultChurchId,
      name: 'Igreja Central de Teste',
      city: 'São José dos Pinhais',
      state: 'PR',
      createdAt: new Date().toISOString(),
      subscriptionStatus: 'trial',
      isActive: true
    };
    
    const masterUser: AppUser = {
      id: 'admin_master',
      name: 'Administrador Master',
      email: 'Admin@ebd.com',
      password: 'admin123',
      role: 'master_admin'
    };

    localStorage.setItem(STORAGE_KEYS.CHURCHES, JSON.stringify([initialChurch]));
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([masterUser]));
    
    if (!localStorage.getItem(STORAGE_KEYS.PROMO_SPOTS)) {
      localStorage.setItem(STORAGE_KEYS.PROMO_SPOTS, '30');
    }
  }
};

initSaaS();

export const StorageService = {
  getChurches: (): Church[] => JSON.parse(localStorage.getItem(STORAGE_KEYS.CHURCHES) || '[]'),
  saveChurch: (church: Church) => {
    const data = StorageService.getChurches();
    const idx = data.findIndex(c => c.id === church.id);
    if (idx >= 0) data[idx] = church; else data.push(church);
    localStorage.setItem(STORAGE_KEYS.CHURCHES, JSON.stringify(data));
  },
  deleteChurch: (id: string) => {
    const data = StorageService.getChurches().filter(c => c.id !== id);
    localStorage.setItem(STORAGE_KEYS.CHURCHES, JSON.stringify(data));
  },
  
  getRemainingPromoSpots: (): number => {
    const spots = localStorage.getItem(STORAGE_KEYS.PROMO_SPOTS);
    return spots ? parseInt(spots) : 30;
  },

  getAccessKeys: (): AccessKey[] => JSON.parse(localStorage.getItem(STORAGE_KEYS.KEYS) || '[]'),
  saveAccessKey: (key: AccessKey) => {
    const data = StorageService.getAccessKeys();
    data.push(key);
    localStorage.setItem(STORAGE_KEYS.KEYS, JSON.stringify(data));
  },
  
  useAccessKey: (keyStr: string, churchId: string): boolean => {
    const currentUser = StorageService.getCurrentUser();
    if (!currentUser) return false;

    const keys = StorageService.getAccessKeys();
    // SEGURANÇA MÁXIMA: Verifica se a chave existe e se usedAt está vazio (null ou undefined)
    const keyIndex = keys.findIndex(k => k.key.trim().toUpperCase() === keyStr.trim().toUpperCase() && !k.usedAt);
    
    if (keyIndex === -1) return false; // Chave inexistente ou JÁ UTILIZADA
    
    const key = keys[keyIndex];
    key.usedAt = new Date().toISOString();
    key.usedByChurchId = churchId;
    
    localStorage.setItem(STORAGE_KEYS.KEYS, JSON.stringify(keys));
    
    const churches = StorageService.getChurches();
    const church = churches.find(c => c.id === churchId);
    if (church) {
      const wasActive = church.subscriptionStatus === 'active';
      church.subscriptionStatus = 'active';
      church.activatedAt = key.usedAt;
      church.isActive = true; 
      StorageService.saveChurch(church);

      if (!wasActive) {
        const remaining = StorageService.getRemainingPromoSpots();
        localStorage.setItem(STORAGE_KEYS.PROMO_SPOTS, Math.max(0, remaining - 1).toString());
      }
    }
    return true;
  },

  getAllUsers: (): AppUser[] => JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || '[]'),
  saveUser: (user: AppUser) => {
    const users = StorageService.getAllUsers();
    users.push(user);
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  },
  getCurrentUser: (): AppUser | null => JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER) || 'null'),
  setCurrentUser: (user: AppUser | null) => localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user)),

  getScopedKey: (base: string, churchId: string) => base + churchId,

  getStudents: (churchId: string): Student[] => 
    JSON.parse(localStorage.getItem(StorageService.getScopedKey(STORAGE_KEYS.STUDENTS, churchId)) || '[]'),
  saveStudent: (student: Student) => {
    const data = StorageService.getStudents(student.churchId);
    const idx = data.findIndex(s => s.id === student.id);
    if (idx >= 0) data[idx] = student; else data.push(student);
    localStorage.setItem(StorageService.getScopedKey(STORAGE_KEYS.STUDENTS, student.churchId), JSON.stringify(data));
  },
  deleteStudent: (id: string, churchId: string) => {
    const data = StorageService.getStudents(churchId).filter(s => s.id !== id);
    localStorage.setItem(StorageService.getScopedKey(STORAGE_KEYS.STUDENTS, churchId), JSON.stringify(data));
  },

  getTeachers: (churchId: string): Teacher[] => 
    JSON.parse(localStorage.getItem(StorageService.getScopedKey(STORAGE_KEYS.TEACHERS, churchId)) || '[]'),
  addTeacher: (teacher: Teacher) => {
    const data = StorageService.getTeachers(teacher.churchId);
    const idx = data.findIndex(t => t.id === teacher.id);
    if (idx >= 0) data[idx] = teacher; else data.push(teacher);
    localStorage.setItem(StorageService.getScopedKey(STORAGE_KEYS.TEACHERS, teacher.churchId), JSON.stringify(data));
  },
  deleteTeacher: (id: string, churchId: string) => {
    const data = StorageService.getTeachers(churchId).filter(t => t.id !== id);
    localStorage.setItem(StorageService.getScopedKey(STORAGE_KEYS.TEACHERS, churchId), JSON.stringify(data));
  },

  getClasses: (churchId: string): ClassRoom[] => 
    JSON.parse(localStorage.getItem(StorageService.getScopedKey(STORAGE_KEYS.CLASSES, churchId)) || '[]'),
  addClass: (cls: ClassRoom) => {
    const data = StorageService.getClasses(cls.churchId);
    const idx = data.findIndex(c => c.id === cls.id);
    if (idx >= 0) data[idx] = cls; else data.push(cls);
    localStorage.setItem(StorageService.getScopedKey(STORAGE_KEYS.CLASSES, cls.churchId), JSON.stringify(data));
  },
  deleteClass: (id: string, churchId: string) => {
    const data = StorageService.getClasses(churchId).filter(c => c.id !== id);
    localStorage.setItem(StorageService.getScopedKey(STORAGE_KEYS.CLASSES, churchId), JSON.stringify(data));
  },

  getAttendance: (churchId: string): AttendanceRecord[] => 
    JSON.parse(localStorage.getItem(StorageService.getScopedKey(STORAGE_KEYS.ATTENDANCE, churchId)) || '[]'),
  saveAttendance: (record: AttendanceRecord) => {
    const data = StorageService.getAttendance(record.churchId);
    const idx = data.findIndex(r => r.date === record.date && r.classId === record.classId);
    if (idx >= 0) data[idx] = record; else data.push(record);
    localStorage.setItem(StorageService.getScopedKey(STORAGE_KEYS.ATTENDANCE, record.churchId), JSON.stringify(data));
  },

  getSettings: (churchId: string): ChurchSettings => {
    const data = localStorage.getItem(StorageService.getScopedKey(STORAGE_KEYS.SETTINGS, churchId));
    
    const defaultTemplate: CertificateTemplate = {
      title: 'Certificado de Assiduidade',
      participationText: 'Pela graça de Deus, certificamos que o(a) aluno(a)',
      mainTitle: 'ESCOLA BÍBLICA DOMINICAL',
      quarterText: 'concluiu com êxito e excelente frequência o período de estudos na classe',
      signatures: {
        pastorLabel: 'Pastor Presidente',
        pastorName: '',
        superintendentLabel: 'Superintendente',
        superintendentName: '',
        teacherLabel: 'Professor(a)',
        teacherName: '',
        studentLabel: 'Aluno(a)'
      }
    };

    const defaultSettings: ChurchSettings = { 
      churchId, 
      churchName: 'Sua Igreja Aqui', 
      address: '', 
      absenceThreshold: 4, 
      leadership: { pastorPresidente: '', dirigentes: '', superintendentes: '', secretarios: '', tesoureiro: '' },
      certificateTemplate: defaultTemplate
    };
    return data ? JSON.parse(data) : defaultSettings;
  },
  saveSettings: (settings: ChurchSettings) => {
    localStorage.setItem(StorageService.getScopedKey(STORAGE_KEYS.SETTINGS, settings.churchId), JSON.stringify(settings));
  },

  getPosts: (churchId: string): WallPost[] => 
    JSON.parse(localStorage.getItem(StorageService.getScopedKey(STORAGE_KEYS.POSTS, churchId)) || '[]'),
  savePost: (post: WallPost) => {
    const data = StorageService.getPosts(post.churchId);
    const idx = data.findIndex(p => p.id === post.id);
    if (idx >= 0) data[idx] = post; else data.unshift(post);
    localStorage.setItem(StorageService.getScopedKey(STORAGE_KEYS.POSTS, post.churchId), JSON.stringify(data));
  },
  deletePost: (id: string, churchId: string) => {
    const data = StorageService.getPosts(churchId).filter(p => p.id !== id);
    localStorage.setItem(StorageService.getScopedKey(STORAGE_KEYS.POSTS, churchId), JSON.stringify(data));
  },
  
  getLessons: (churchId: string): QuarterlyLesson[] => 
    JSON.parse(localStorage.getItem(StorageService.getScopedKey(STORAGE_KEYS.LESSONS, churchId)) || '[]'),
  saveLesson: (lesson: QuarterlyLesson) => {
    const data = StorageService.getLessons(lesson.churchId);
    const idx = data.findIndex(l => l.id === lesson.id);
    if (idx >= 0) data[idx] = lesson; else data.push(lesson);
    localStorage.setItem(StorageService.getScopedKey(STORAGE_KEYS.LESSONS, lesson.churchId), JSON.stringify(data));
  },
  deleteLesson: (id: string, churchId: string) => {
    const data = StorageService.getLessons(churchId).filter(l => l.id !== id);
    localStorage.setItem(StorageService.getScopedKey(STORAGE_KEYS.LESSONS, churchId), JSON.stringify(data));
  }
};
