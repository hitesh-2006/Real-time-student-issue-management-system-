import { useEffect, useState } from 'react'
import { FiTrendingUp, FiUsers, FiPieChart } from 'react-icons/fi'
import {
  PieChart, Pie, Cell, BarChart, Bar, LineChart, Line,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend
} from 'recharts'
import {
  getAnalyticsOverview, getIssuesByStatus, getIssuesByCategory,
  getIssuesByHostel, getIssuesOverTime, getResolutionTime, getStaffPerformance
} from '../api/client'
import type { StaffPerformance } from '../api/types'
import { useAuth } from '../auth/AuthContext'
import DashboardShell from '../components/DashboardShell'
import StatCard from '../components/StatCard'

const COLORS = ['#2563eb', '#0f766e', '#f59e0b', '#dc2626', '#8b5cf6', '#06b6d4']

export default function ReportsPage() {
  const { token } = useAuth()
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [overview, setOverview] = useState<any>(null)
  const [statusData, setStatusData] = useState<any[]>([])
  const [categoryData, setCategoryData] = useState<any[]>([])
  const [hostelData, setHostelData] = useState<any[]>([])
  const [timeData, setTimeData] = useState<any[]>([])
  const [avgResolution, setAvgResolution] = useState(0)
  const [staffPerformance, setStaffPerformance] = useState<StaffPerformance[]>([])

  useEffect(() => {
    if (!token) return
    setLoading(true)
    Promise.all([
      getAnalyticsOverview(token!),
      getIssuesByStatus(token!),
      getIssuesByCategory(token!),
      getIssuesByHostel(token!),
      getIssuesOverTime(token!),
      getResolutionTime(token!),
      getStaffPerformance(token!),
    ])
      .then(([ov, status, cat, hostel, time, res, perf]) => {
        setOverview(ov)
        setStatusData(status.data.map(d => ({ name: d.status, value: Number(d.count) })))
        setCategoryData(cat.data.map(d => ({ name: d.category, count: Number(d.count) })))
        setHostelData(hostel.data.map(d => ({ name: d.hostel, count: Number(d.count) })))
        setTimeData(time.data.map(d => ({ date: d.date?.split('T')[0], count: Number(d.count) })))
        setAvgResolution(res.avgHours)
        setStaffPerformance(perf.data)
      })
      .catch(e => setError(e?.message ?? 'Failed to load analytics'))
      .finally(() => setLoading(false))
  }, [token])

  if (loading) {
    return (
      <DashboardShell variant="admin" activeKey="reports">
        <div className="card"><div className="muted">Loading analytics...</div></div>
      </DashboardShell>
    )
  }

  return (
    <DashboardShell variant="admin" activeKey="reports">
      <div className="admin-header">
        <div>
          <div className="page-title"><FiTrendingUp style={{ marginRight: 10 }} />Reports & Analytics</div>
          <div className="muted">Insights and performance metrics</div>
        </div>
      </div>

      {error && <div className="error" style={{ marginBottom: 12 }}>{error}</div>}

      {/* Overview Stats */}
      <div className="admin-stats">
        <StatCard label="Total Issues" value={overview?.totalIssues ?? 0} />
        <StatCard label="Open Issues" value={overview?.issues?.open ?? 0} />
        <StatCard label="Total Users" value={overview?.totalUsers ?? 0} />
        <StatCard label="Avg Resolution" value={`${avgResolution}h`} />
      </div>

      <div className="reports-grid">
        {/* Issues by Status */}
        <div className="card">
          <div className="card-title"><FiPieChart style={{ marginRight: 8 }} />Issues by Status</div>
          <ResponsiveContainer width="100%" height={250}>
            <PieChart>
              <Pie data={statusData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} label>
                {statusData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Issues by Category */}
        <div className="card">
          <div className="card-title">Issues by Category</div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={categoryData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" tick={{ fontSize: 12 }} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="count" fill="#2563eb" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Issues by Hostel */}
        <div className="card">
          <div className="card-title">Issues by Hostel</div>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={hostelData} layout="vertical">
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis type="number" />
              <YAxis dataKey="name" type="category" width={80} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="count" fill="#0f766e" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Issues Over Time */}
        <div className="card">
          <div className="card-title">Issues Over Time (Last 30 Days)</div>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={timeData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="date" tick={{ fontSize: 10 }} />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="count" stroke="#2563eb" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Staff Performance */}
        <div className="card" style={{ gridColumn: '1 / -1' }}>
          <div className="card-title"><FiUsers style={{ marginRight: 8 }} />Staff Performance</div>
          <div className="staff-perf-table">
            <div className="staff-perf-header">
              <div>Staff</div>
              <div>Specialty</div>
              <div>Assigned</div>
              <div>In Progress</div>
              <div>Resolved</div>
            </div>
            {staffPerformance.length === 0 ? (
              <div className="muted" style={{ padding: 12 }}>No staff data</div>
            ) : (
              staffPerformance.map(s => (
                <div key={s.id} className="staff-perf-row">
                  <div>{s.fullName || s.username}</div>
                  <div>{s.specialty || 'General'}</div>
                  <div>{s.totalAssigned}</div>
                  <div>{s.inProgress}</div>
                  <div className="staff-perf-resolved">{s.resolved}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  )
}
