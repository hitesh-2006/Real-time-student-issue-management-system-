import type { ReactNode } from 'react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import {
  FiAlertCircle,
  FiBarChart2,
  FiBell,
  FiFileText,
  FiGrid,
  FiHome,
  FiLogOut,
  FiSettings,
  FiUsers,
  FiUser,
} from 'react-icons/fi'

export type SidebarVariant = 'student' | 'admin'

type SidebarItem = {
  key: string
  label: string
  icon: ReactNode
  onClick?: () => void
  muted?: boolean
}

type SidebarProps = {
  variant: SidebarVariant
  activeKey?: string
}

export default function Sidebar({ variant, activeKey }: SidebarProps) {
  const navigate = useNavigate()
  const { logout } = useAuth()

  const items = useMemo<SidebarItem[]>(() => {
    if (variant === 'admin') {
      return [
        {
          key: 'dashboard',
          label: 'Dashboard',
          icon: <FiGrid />,
          onClick: () => navigate('/admin'),
        },
        {
          key: 'all',
          label: 'All Issues',
          icon: <FiFileText />,
          onClick: () => navigate('/admin/issues'),
        },
        {
          key: 'urgent',
          label: 'Urgent Issues',
          icon: <FiAlertCircle />,
          onClick: () => navigate('/admin/urgent'),
        },
        {
          key: 'users',
          label: 'Manage Users',
          icon: <FiUsers />,
          onClick: () => navigate('/admin/users'),
        },
        {
          key: 'assign',
          label: 'Assign Staff',
          icon: <FiUser />,
          onClick: () => navigate('/admin/assign'),
        },
        {
          key: 'reports',
          label: 'Reports & Analytics',
          icon: <FiBarChart2 />,
          onClick: () => navigate('/admin/reports'),
        },
        {
          key: 'settings',
          label: 'System Settings',
          icon: <FiSettings />,
          onClick: () => navigate('/admin/settings'),
        },
        {
          key: 'logout',
          label: 'Logout',
          icon: <FiLogOut />,
          onClick: () => {
            logout()
            navigate('/login')
          },
        },
      ]
    }

    return [
      { key: 'home', label: 'Home', icon: <FiHome />, onClick: () => navigate('/student') },
      {
        key: 'report',
        label: 'Report Issue',
        icon: <FiAlertCircle />,
        onClick: () => navigate('/student/report'),
      },
      {
        key: 'my',
        label: 'My Reports',
        icon: <FiFileText />,
        onClick: () => navigate('/student/issues'),
      },
      {
        key: 'ann',
        label: 'Announcements',
        icon: <FiBell />,
        onClick: () => navigate('/student/announcements'),
      },
      { key: 'profile', label: 'Profile', icon: <FiUser />, onClick: () => navigate('/student/profile') },
      { key: 'settings', label: 'Settings', icon: <FiSettings />, onClick: () => navigate('/student/settings') },
      {
        key: 'logout',
        label: 'Logout',
        icon: <FiLogOut />,
        onClick: () => {
          logout()
          navigate('/login')
        },
      },
    ]
  }, [navigate, variant])

  return (
    <div className="sidebar">
      <div className="sidebar__brand">
        <div className={`brand-mark ${variant === 'admin' ? 'brand-mark--teal' : ''}`}>
          RI
        </div>
        <div>
          <div className="brand-title">Real-Time Issues</div>
          <div className="brand-subtitle">
            {variant === 'admin' ? 'Admin Panel' : 'Student Portal'}
          </div>
        </div>
      </div>

      <nav className="sidebar__nav">
        {items.map((it) => {
          const isActive = it.key === activeKey
          return (
            <button
              key={it.key}
              type="button"
              className={`nav-item ${isActive ? 'nav-item--active' : ''}`}
              onClick={it.onClick}
              disabled={!it.onClick && it.muted}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="nav-item__icon">{it.icon}</span>
              <span className="nav-item__label">{it.label}</span>
            </button>
          )
        })}
      </nav>

      <div className="sidebar__tips">
        <div className="tips-title">Quick tips:</div>
        <ul className="tips-list">
          <li>Use “Report Issue” for new problems</li>
          <li>Attach a photo for faster resolution</li>
        </ul>
      </div>
    </div>
  )
}
