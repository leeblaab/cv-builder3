export interface PersonalInfo {
  fullName: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  summary: string;
}

export interface Experience {
  id: string;
  company: string;
  position: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Education {
  id: string;
  institution: string;
  degree: string;
  fieldOfStudy: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  description: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  technologies: string[];
  link: string;
}

export interface SkillCategory {
  id: string;
  name: string;
  skills: string[];
}

export interface CVData {
  personalInfo: PersonalInfo;
  experience: Experience[];
  education: Education[];
  projects: Project[];
  skills: SkillCategory[];
  languages: string[];
  certifications: string[];
}

export interface TailoringAnalysis {
  matchScore: number;
  keywordsMatched: string[];
  keywordsMissing: string[];
  summaryOfChanges: string;
  interviewTips: string[];
}

export interface TailoredCVResult {
  tailoredCV: CVData;
  analysis: TailoringAnalysis;
}

export type TemplateStyle = 'classic' | 'modern' | 'tech' | 'creative';

export type CVTemplateId = "ats-professional" | "executive";
export type CVThemeId = "classic" | "modern" | "charcoal";

export interface MasterCareerProfile {
  id: string;
  userId: string;
  title: string;
  profileData: CVData;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface CVDocument {
  id: string;
  userId: string;
  profileId: string;
  title: string;
  targetRole: string;
  cvData: CVData;
  templateId: CVTemplateId;
  themeId: CVThemeId;
  sourceProfileVersion: number;
  version: number;
  createdAt: string;
  updatedAt: string;
  /** Soft-archive: hidden from the main grid, restorable, never hard-deleted by archiving. */
  archivedAt?: string | null;
}

export interface CVWorkspace {
  masterProfile: MasterCareerProfile;
  documents: CVDocument[];
  activeDocumentId: string | null;
}
