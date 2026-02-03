
import { Student, Teacher, ClassRoom, AttendanceRecord, ChurchSettings, QuarterlyLesson, WallPost, Church, AppUser, AccessKey } from '../types';
import { supabase, SUPABASE_CONFIGURED } from './supabase';

const SESSION_KEY = 'ebd_saas_session_user';

const checkConfig = () => {
  if (!SUPABASE_CONFIGURED) {
    console.warn("Operação ignorada: Supabase não configurado.");
    return false;
  }
  return true;
};

// Mock data para modo demonstração (offline)
const MOCK_CHURCH: Church = {
  id: 'church_main',
  name: 'Igreja em Modo Demonstração',
  city: 'Local',
  state: 'BR',
  createdAt: new Date().toISOString(),
  subscriptionStatus: 'trial',
  isActive: true
};

const MOCK_ADMIN: AppUser = {
  id: 'admin_master',
  name: 'Administrador Demo',
  email: 'admin@ebd.com',
  password: '123',
  role: 'master_admin'
};

export const StorageService = {
  // --- Auth & Session ---
  getCurrentUser: (): AppUser | null => {
    const data = localStorage.getItem(SESSION_KEY);
    if (!data && !SUPABASE_CONFIGURED) return MOCK_ADMIN;
    return data ? JSON.parse(data) : null;
  },
  setCurrentUser: (user: AppUser | null) => {
    if (user) localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    else localStorage.removeItem(SESSION_KEY);
  },

  // --- Churches ---
  getChurches: async (): Promise<Church[]> => {
    if (!SUPABASE_CONFIGURED) return [MOCK_CHURCH];
    const { data, error } = await supabase
      .from('churches')
      .select('*')
      .order('name');
    if (error) throw error;
    return data || [];
  },
  saveChurch: async (church: Church) => {
    if (!checkConfig()) return;
    const { error } = await supabase
      .from('churches')
      .upsert({
        id: church.id,
        name: church.name,
        city: church.city,
        state: church.state,
        logo_url: church.logoUrl,
        created_at: church.createdAt,
        subscription_status: church.subscriptionStatus,
        activated_at: church.activatedAt,
        is_active: church.isActive
      });
    if (error) throw error;
  },
  deleteChurch: async (id: string) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('churches').delete().eq('id', id);
    if (error) throw error;
  },

  // --- Users ---
  getAllUsers: async (): Promise<AppUser[]> => {
    if (!SUPABASE_CONFIGURED) return [MOCK_ADMIN];
    const { data, error } = await supabase.from('users').select('*');
    if (error) throw error;
    return (data || []).map(u => ({
      id: u.id,
      name: u.name,
      email: u.email,
      password: u.password,
      role: u.role,
      churchId: u.church_id
    }));
  },
  saveUser: async (user: AppUser) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('users').upsert({
      id: user.id,
      name: user.name,
      email: user.email,
      password: user.password,
      role: user.role,
      church_id: user.churchId
    });
    if (error) throw error;
  },
  deleteUser: async (id: string) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('users').delete().eq('id', id);
    if (error) throw error;
  },

  // --- Students ---
  getStudents: async (churchId: string): Promise<Student[]> => {
    if (!SUPABASE_CONFIGURED) return [];
    const { data, error } = await supabase.from('students').select('*').eq('church_id', churchId);
    if (error) throw error;
    return (data || []).map(s => ({
      id: s.id,
      churchId: s.church_id,
      name: s.name,
      birthDate: s.birth_date,
      classId: s.class_id,
      phone: s.phone,
      active: s.active
    }));
  },
  saveStudent: async (student: Student) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('students').upsert({
      id: student.id,
      church_id: student.churchId,
      name: student.name,
      birth_date: student.birthDate,
      class_id: student.classId,
      phone: student.phone,
      active: student.active
    });
    if (error) throw error;
  },
  deleteStudent: async (id: string) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('students').delete().eq('id', id);
    if (error) throw error;
  },

  // --- Teachers ---
  getTeachers: async (churchId: string): Promise<Teacher[]> => {
    if (!SUPABASE_CONFIGURED) return [];
    const { data, error } = await supabase.from('teachers').select('*').eq('church_id', churchId);
    if (error) throw error;
    return (data || []).map(t => ({
      id: t.id,
      churchId: t.church_id,
      name: t.name,
      classIds: t.class_ids || [],
      phone: t.phone,
      email: t.email
    }));
  },
  saveTeacher: async (teacher: Teacher) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('teachers').upsert({
      id: teacher.id,
      church_id: teacher.churchId,
      name: teacher.name,
      phone: teacher.phone,
      email: teacher.email,
      class_ids: teacher.classIds
    });
    if (error) throw error;
  },
  deleteTeacher: async (id: string) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('teachers').delete().eq('id', id);
    if (error) throw error;
  },

  // --- Classes ---
  getClasses: async (churchId: string): Promise<ClassRoom[]> => {
    if (!SUPABASE_CONFIGURED) return [];
    const { data, error } = await supabase.from('classes').select('*').eq('church_id', churchId);
    if (error) throw error;
    return (data || []).map(c => ({
      id: c.id,
      churchId: c.church_id,
      name: c.name,
      ageRange: c.age_range,
      mainTeacherId: c.main_teacher_id,
      room: c.room
    }));
  },
  addClass: async (cls: ClassRoom) => {
    if (!checkConfig()) return;
    // Omitimos campos nulos para evitar erro se a coluna não existir no banco
    const payload: any = {
      id: cls.id,
      church_id: cls.churchId,
      name: cls.name,
      age_range: cls.ageRange,
      main_teacher_id: cls.mainTeacherId
    };
    if (cls.room) payload.room = cls.room;

    const { error } = await supabase.from('classes').upsert(payload);
    if (error) throw error;
  },
  deleteClass: async (id: string) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('classes').delete().eq('id', id);
    if (error) throw error;
  },

  // --- Attendance ---
  getAttendance: async (churchId: string): Promise<AttendanceRecord[]> => {
    if (!SUPABASE_CONFIGURED) return [];
    const { data, error } = await supabase.from('attendance').select('*').eq('church_id', churchId);
    if (error) throw error;
    return (data || []).map(a => ({
      id: a.id,
      churchId: a.church_id,
      date: a.date,
      classId: a.class_id,
      teacherId: a.teacher_id,
      presentStudentIds: a.present_student_ids || [],
      visitorsCount: a.visitors_count || 0,
      biblesCount: a.bibles_count || 0,
      magazinesCount: a.magazines_count || 0,
      offeringValue: a.offering_value || 0,
      notes: a.notes || ''
    }));
  },
  saveAttendance: async (record: AttendanceRecord) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('attendance').upsert({
      id: record.id,
      church_id: record.churchId,
      date: record.date,
      class_id: record.classId,
      teacher_id: record.teacherId,
      present_student_ids: record.presentStudentIds,
      visitors_count: record.visitorsCount,
      bibles_count: record.biblesCount,
      magazines_count: record.magazinesCount,
      offering_value: record.offeringValue,
      notes: record.notes
    });
    if (error) throw error;
  },

  // --- Settings ---
  getSettings: async (churchId: string): Promise<ChurchSettings> => {
    const defaultSettings: ChurchSettings = { 
      churchId, 
      churchName: 'EBD ADBrasil - Digital', 
      address: '', 
      absenceThreshold: 4, 
      leadership: { pastorPresidente: '', dirigentes: '', superintendentes: '', secretarios: '', tesoureiro: '' }
    };

    if (!SUPABASE_CONFIGURED) return defaultSettings;

    const { data, error } = await supabase.from('settings').select('*').eq('church_id', churchId).single();
    if (error && error.code !== 'PGRST116') return defaultSettings;
    
    if (data && data.data) return data.data;

    return defaultSettings;
  },
  saveSettings: async (settings: ChurchSettings) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('settings').upsert({
      church_id: settings.churchId,
      data: settings
    });
    if (error) throw error;
  },

  // --- Access Keys ---
  getAccessKeys: async (): Promise<AccessKey[]> => {
    if (!SUPABASE_CONFIGURED) return [];
    const { data, error } = await supabase.from('keys').select('*');
    if (error) throw error;
    return (data || []).map(k => ({
      key: k.key,
      generatedAt: k.generated_at,
      usedAt: k.used_at,
      usedByChurchId: k.used_by_church_id
    }));
  },
  saveAccessKey: async (key: AccessKey) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('keys').insert({
      key: key.key,
      generated_at: key.generatedAt
    });
    if (error) throw error;
  },
  useAccessKey: async (keyStr: string, churchId: string): Promise<boolean> => {
    if (!SUPABASE_CONFIGURED) return false;
    const { data: keyData, error: keyError } = await supabase
      .from('keys')
      .select('*')
      .eq('key', keyStr.toUpperCase())
      .is('used_at', null)
      .single();

    if (keyError || !keyData) return false;

    const usedAt = new Date().toISOString();
    const { error: updateError } = await supabase
      .from('keys')
      .update({ used_at: usedAt, used_by_church_id: churchId })
      .eq('key', keyStr.toUpperCase());

    if (updateError) return false;

    const { error: churchError } = await supabase
      .from('churches')
      .update({ subscription_status: 'active', activated_at: usedAt, is_active: true })
      .eq('id', churchId);

    return !churchError;
  },

  // --- Community (Posts & Lessons) ---
  getLessons: async (churchId: string): Promise<QuarterlyLesson[]> => {
    if (!SUPABASE_CONFIGURED) return [];
    const { data, error } = await supabase.from('lessons').select('*').eq('church_id', churchId);
    if (error) throw error;
    return (data || []).map(l => ({
      id: l.id,
      churchId: l.church_id,
      title: l.title,
      category: l.category,
      goldenText: l.golden_text,
      dailyReading: l.daily_reading,
      pdfUrl: l.pdf_url,
      dateAdded: l.date_added
    }));
  },
  saveLesson: async (lesson: QuarterlyLesson) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('lessons').upsert({
      id: lesson.id,
      church_id: lesson.churchId,
      title: lesson.title,
      category: lesson.category,
      golden_text: lesson.goldenText,
      daily_reading: lesson.dailyReading,
      pdf_url: lesson.pdfUrl,
      date_added: lesson.dateAdded
    });
    if (error) throw error;
  },
  deleteLesson: async (id: string, churchId: string) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('lessons').delete().eq('id', id).eq('church_id', churchId);
    if (error) throw error;
  },
  getPosts: async (churchId: string): Promise<WallPost[]> => {
    if (!SUPABASE_CONFIGURED) return [];
    const { data, error } = await supabase.from('posts').select('*').eq('church_id', churchId).order('date', { ascending: false });
    if (error) throw error;
    return (data || []).map(p => ({
      id: p.id,
      churchId: p.church_id,
      title: p.title,
      content: p.content,
      date: p.date,
      type: p.type,
      imageUrl: p.image_url
    }));
  },
  savePost: async (post: WallPost) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('posts').upsert({
      id: post.id,
      church_id: post.churchId,
      title: post.title,
      content: post.content,
      date: post.date,
      type: post.type,
      image_url: post.imageUrl
    });
    if (error) throw error;
  },
  deletePost: async (id: string, churchId: string) => {
    if (!checkConfig()) return;
    const { error } = await supabase.from('posts').delete().eq('id', id).eq('church_id', churchId);
    if (error) throw error;
  },

  getRemainingPromoSpots: async (): Promise<number> => {
    return 12;
  }
};
