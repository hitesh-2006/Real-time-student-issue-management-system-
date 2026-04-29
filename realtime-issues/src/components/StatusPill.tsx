type Status = 'Open' | 'In progress' | 'Resolved' | 'Urgent'

type StatusPillProps = {
  status: Status
}

export default function StatusPill({ status }: StatusPillProps) {
  const key = status.toLowerCase().replace(/\s+/g, '-')
  return <span className={`pill pill--${key}`}>{status}</span>
}
