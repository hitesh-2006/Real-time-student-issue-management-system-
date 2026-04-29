import type {
  Announcement,
  Category,
  Hostel,
  Issue,
  IssueComment,
  IssuePhoto,
  StaffPerformance,
  StaffWithStatus,
  Theme,
  User,
} from './types'

const API_URL = (import.meta as any).env?.VITE_API_URL || ''

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json()
    return data?.error ?? res.statusText
  } catch {
    return res.statusText
  }
}

export async function apiFetch<T>(
  path: string,
  opts: RequestInit & { token?: string } = {}
): Promise<T> {
  const { token, headers, ...rest } = opts

  const res = await fetch(`${API_URL}${path}`, {
    ...rest,
    headers: {
      ...(headers ?? {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  })

  if (!res.ok) throw new ApiError(res.status, await parseError(res))
  return (await res.json()) as T
}

export async function login(username: string, password: string) {
  return apiFetch<{ token: string; user: User }>('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  })
}

export async function getMyUser(token: string) {
  return apiFetch<{ user: User | null }>('/api/users/me', { token })
}

export async function getStats(token: string) {
  return apiFetch<{ stats: { open: number; in_progress: number; resolved: number } }>(
    '/api/issues/stats',
    { token }
  )
}

export async function getRecentIssues(token: string) {
  return apiFetch<{ issues: Issue[] }>('/api/issues/recent', { token })
}

export async function listIssues(token: string) {
  return apiFetch<{ issues: Issue[] }>('/api/issues', { token })
}

export async function getIssue(token: string, id: number) {
  return apiFetch<{ issue: Issue; photos: IssuePhoto[]; comments: IssueComment[] }>(
    `/api/issues/${id}`,
    { token }
  )
}

export async function createIssue(token: string, data: FormData) {
  return apiFetch<{ id: number }>('/api/issues', {
    token,
    method: 'POST',
    body: data,
  })
}

export async function addComment(token: string, issueId: number, body: string) {
  return apiFetch<{ id: number }>(`/api/issues/${issueId}/comments`, {
    token,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ body }),
  })
}

export async function updateIssue(
  token: string,
  issueId: number,
  patch: {
    status?: string
    priority?: string
    assigneeUserId?: number | null
    category?: string
  }
) {
  return apiFetch<{ ok: true }>(`/api/issues/${issueId}`, {
    token,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  })
}

export async function listUsers(token: string, role?: string) {
  const q = role ? `?role=${encodeURIComponent(role)}` : ''
  return apiFetch<{ users: User[] }>(`/api/users${q}`, { token })
}

export async function listAnnouncements(token: string) {
  return apiFetch<{ announcements: Announcement[] }>('/api/announcements', { token })
}

// Profile & Settings APIs

export async function changePassword(
  token: string,
  currentPassword: string,
  newPassword: string
) {
  return apiFetch<{ ok: true }>('/api/users/me/password', {
    token,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ currentPassword, newPassword }),
  })
}

export async function updateSettings(
  token: string,
  settings: { notifyEmail?: boolean; theme?: Theme }
) {
  return apiFetch<{ ok: true }>('/api/users/me/settings', {
    token,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  })
}

export async function updateMyProfile(token: string, data: FormData) {
  return apiFetch<{ ok: true }>('/api/users/me', {
    token,
    method: 'PATCH',
    body: data,
  })
}

// Admin APIs for user management

export async function getUser(token: string, userId: number) {
  return apiFetch<{ user: User }>(`/api/users/${userId}`, { token })
}

export async function updateUserProfile(token: string, userId: number, data: FormData) {
  return apiFetch<{ ok: true }>(`/api/users/${userId}`, {
    token,
    method: 'PATCH',
    body: data,
  })
}

export async function createUser(
  token: string,
  data: { username: string; password: string; role: string; fullName?: string; phone?: string; specialty?: string; staffBlock?: string }
) {
  return apiFetch<{ id: number }>('/api/users', {
    token,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

// Get staff with busy/free status
export async function getStaffWithStatus(token: string) {
  return apiFetch<{ staff: StaffWithStatus[] }>('/api/users/staff-with-status', { token })
}

export async function deleteUser(token: string, userId: number) {
  return apiFetch<{ ok: true }>(`/api/users/${userId}`, {
    token,
    method: 'DELETE',
  })
}

// Urgent Issues
export async function getUrgentIssues(token: string) {
  return apiFetch<{ issues: Issue[] }>('/api/issues/urgent', { token })
}

// Bulk assign
export async function bulkAssignIssues(token: string, issueIds: number[], assigneeUserId: number | null) {
  return apiFetch<{ ok: true; updated: number }>('/api/issues/bulk-assign', {
    token,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ issueIds, assigneeUserId }),
  })
}

// Complete all issues for a staff member
export async function completeStaffIssues(token: string, staffId: number) {
  return apiFetch<{ ok: true; resolved: number }>('/api/issues/complete-staff-issues', {
    token,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ staffId }),
  })
}

// Assign single issue to staff and set status to in_progress
export async function assignIssueToStaff(token: string, issueId: number, staffId: number) {
  return apiFetch<{ ok: true }>(`/api/issues/${issueId}`, {
    token,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ assigneeUserId: staffId, status: 'in_progress' }),
  })
}

// Analytics
export async function getAnalyticsOverview(token: string) {
  return apiFetch<{
    issues: { open: number; in_progress: number; resolved: number }
    totalIssues: number
    totalUsers: number
    totalStaff: number
    totalStudents: number
  }>('/api/analytics/overview', { token })
}

export async function getIssuesByStatus(token: string) {
  return apiFetch<{ data: { status: string; count: number }[] }>('/api/analytics/issues-by-status', { token })
}

export async function getIssuesByCategory(token: string) {
  return apiFetch<{ data: { category: string; count: number }[] }>('/api/analytics/issues-by-category', { token })
}

export async function getIssuesByHostel(token: string) {
  return apiFetch<{ data: { hostel: string; count: number }[] }>('/api/analytics/issues-by-hostel', { token })
}

export async function getIssuesOverTime(token: string) {
  return apiFetch<{ data: { date: string; count: number }[] }>('/api/analytics/issues-over-time', { token })
}

export async function getResolutionTime(token: string) {
  return apiFetch<{ avgHours: number }>('/api/analytics/resolution-time', { token })
}

export async function getStaffPerformance(token: string) {
  return apiFetch<{ data: StaffPerformance[] }>('/api/analytics/staff-performance', { token })
}

// Categories
export async function listCategories(token: string, activeOnly = false) {
  const q = activeOnly ? '?active=true' : ''
  return apiFetch<{ categories: Category[] }>(`/api/categories${q}`, { token })
}

export async function createCategory(token: string, data: { name: string; description?: string }) {
  return apiFetch<{ id: number }>('/api/categories', {
    token,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function updateCategory(token: string, id: number, data: { name?: string; description?: string; isActive?: boolean }) {
  return apiFetch<{ ok: true }>(`/api/categories/${id}`, {
    token,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function deleteCategory(token: string, id: number) {
  return apiFetch<{ ok: true }>(`/api/categories/${id}`, { token, method: 'DELETE' })
}

// Hostels
export async function listHostels(token: string, activeOnly = false) {
  const q = activeOnly ? '?active=true' : ''
  return apiFetch<{ hostels: Hostel[] }>(`/api/hostels${q}`, { token })
}

export async function createHostel(token: string, data: { name: string; blocks?: string[] }) {
  return apiFetch<{ id: number }>('/api/hostels', {
    token,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function updateHostel(token: string, id: number, data: { name?: string; blocks?: string[]; isActive?: boolean }) {
  return apiFetch<{ ok: true }>(`/api/hostels/${id}`, {
    token,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function deleteHostel(token: string, id: number) {
  return apiFetch<{ ok: true }>(`/api/hostels/${id}`, { token, method: 'DELETE' })
}

// Announcements CRUD
export async function createAnnouncement(token: string, data: { title: string; body: string }) {
  return apiFetch<{ id: number }>('/api/announcements', {
    token,
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function updateAnnouncement(token: string, id: number, data: { title?: string; body?: string }) {
  return apiFetch<{ ok: true }>(`/api/announcements/${id}`, {
    token,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
}

export async function deleteAnnouncement(token: string, id: number) {
  return apiFetch<{ ok: true }>(`/api/announcements/${id}`, { token, method: 'DELETE' })
}

// System Settings
export async function getSystemSettings(token: string) {
  return apiFetch<{ settings: Record<string, string> }>('/api/settings', { token })
}

export async function updateSystemSettings(token: string, settings: Record<string, string>) {
  return apiFetch<{ ok: true }>('/api/settings', {
    token,
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(settings),
  })
}
