export type Role = 'student' | 'admin' | 'staff'
export type Theme = 'light' | 'dark'

export type User = {
  id: number
  username: string
  role: Role
  profilePhoto: string | null
  fullName: string | null
  dateOfBirth: string | null
  studentId: string | null
  department: string | null
  yearSemester: string | null
  hostelBlock: string | null
  collegeEmail: string | null
  phone: string | null
  specialty: string | null
  staffBlock: string | null
  notifyEmail: boolean
  theme: Theme
  createdAt: string
}

export type StaffWithStatus = {
  id: number
  username: string
  fullName: string | null
  phone: string | null
  specialty: string | null
  staffBlock: string | null
  profilePhoto: string | null
  isBusy: boolean
  activeIssueCount: number
  currentIssues: { id: number; title: string; block: string; room: string }[]
}

export const STAFF_SPECIALTIES = [
  'Electrician',
  'Plumber',
  'Cleaner',
  'Network / Internet',
  'Maintenance',
] as const

export type StaffSpecialty = typeof STAFF_SPECIALTIES[number]

export type IssueStatus = 'open' | 'in_progress' | 'resolved'
export type IssuePriority = 'low' | 'medium' | 'high' | 'urgent'

export type Issue = {
  id: number
  title: string
  description: string
  category: string
  hostel: string
  block: string
  room: string
  priority: IssuePriority
  status: IssueStatus
  isAnonymous: boolean
  reporterUserId: number | null
  assigneeUserId: number | null
  createdAt: string
  updatedAt: string
}

export type IssuePhoto = {
  id: number
  url: string
  originalName: string
  mimeType: string
  size: number
  createdAt: string
}

export type IssueComment = {
  id: number
  body: string
  createdAt: string
  user: User | null
}

export type Announcement = {
  id: number
  title: string
  body: string
  created_at: string
}

export type Category = {
  id: number
  name: string
  description: string | null
  isActive: boolean
  createdAt: string
}

export type Hostel = {
  id: number
  name: string
  blocks: string[]
  isActive: boolean
  createdAt: string
}

export type StaffPerformance = {
  id: number
  username: string
  fullName: string | null
  specialty: string | null
  totalAssigned: number
  resolved: number
  inProgress: number
}
