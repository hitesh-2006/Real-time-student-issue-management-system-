import type { ReactNode } from 'react'
import Sidebar, { type SidebarVariant } from './Sidebar'

type DashboardShellProps = {
  variant: SidebarVariant
  activeKey?: string
  right?: ReactNode
  children: ReactNode
}

export default function DashboardShell({
  variant,
  activeKey,
  right,
  children,
}: DashboardShellProps) {
  const hasRight = Boolean(right)

  return (
    <div className="page">
      <div
        className={`dashboard-grid ${hasRight ? '' : 'dashboard-grid--two'}`}
      >
        <aside className="sidebar-col">
          <Sidebar variant={variant} activeKey={activeKey} />
        </aside>
        <main className="main-col">{children}</main>
        {hasRight ? <aside className="right-col">{right}</aside> : null}
      </div>
    </div>
  )
}
