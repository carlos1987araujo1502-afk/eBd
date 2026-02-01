
export type UserRole = 'master_admin' | 'church_admin' | 'user';

export interface AppUser {
  id: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  churchId?: string; // Null if master_admin
}

export interface Church {
  id: string;
  name: string;
  city: string;
  state: string;
  logoUrl?: string;
  createdAt: string;
  subscriptionStatus: 'trial' | 'active' | 'expired';
  activatedAt?: string;
  isActive?: boolean; // Novo campo para controle manual de acesso
}

export interface AccessKey {
  key: string;
  generatedAt: string;
  usedAt?: string;
  usedByChurchId?: string;
}

export interface Student {
  id: string;
  churchId: string;
  name: string;
  birthDate: string;
  classId: string;
  phone?: string;
  active: boolean;
}

export interface Teacher {
  id: string;
  churchId: string;
  name: string;
  classIds: string[];
  phone: string;
  email?: string;
}

export interface ClassRoom {
  id: string;
  churchId: string;
  name: string;
  ageRange: string;
  mainTeacherId?: string;
  room?: string;
}

export interface AttendanceRecord {
  id: string;
  churchId: string;
  date: string;
  classId: string;
  teacherId?: string; // Professor que ministrou a aula
  presentStudentIds: string[];
  visitorsCount: number;
  biblesCount: number;
  magazinesCount: number;
  offeringValue: number;
  notes?: string;
  weather?: 'sunny' | 'cloudy' | 'rainy';
}

export interface CertificateTemplate {
  title: string;
  participationText: string;
  mainTitle: string;
  quarterText: string;
  signatures: {
    pastorLabel: string;
    pastorName: string;
    superintendentLabel: string;
    superintendentName: string;
    teacherLabel: string;
    teacherName: string;
    studentLabel: string;
  };
}

export interface ChurchSettings {
  churchId: string;
  churchName: string;
  address: string;
  logoUrl?: string;
  loginBackgroundUrl?: string;
  absenceThreshold: number; // Limite de faltas para inatividade
  leadership: {
    pastorPresidente: string;
    dirigentes: string;
    superintendentes: string;
    secretarios: string;
    tesoureiro: string;
  };
  certificateTemplate?: CertificateTemplate;
}

export interface QuarterlyLesson {
  id: string;
  churchId: string;
  title: string;
  category: string;
  goldenText: string;
  dailyReading: string;
  pdfUrl?: string;
  dateAdded: string;
}

export interface WallPost {
  id: string;
  churchId: string;
  title: string;
  content: string;
  date: string;
  type: 'update' | 'notice';
  imageUrl?: string;
}
