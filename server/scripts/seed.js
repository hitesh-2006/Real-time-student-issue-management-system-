import { config } from '../src/config.js'
import { pool, query } from '../src/db.js'
import { hashPassword } from '../src/utils/password.js'

// Add staff_block column if it doesn't exist
async function ensureStaffBlockColumn() {
  try {
    await query('SELECT staff_block FROM users LIMIT 1', {})
    console.log('staff_block column exists')
  } catch (e) {
    console.log('Adding staff_block column...')
    await query('ALTER TABLE users ADD COLUMN staff_block VARCHAR(50) NULL', {})
    console.log('staff_block column added')
  }
}

async function upsertUser({ username, password, role, fullName, phone, specialty, staffBlock }) {
  const passwordHash = await hashPassword(password)
  await query(
    `INSERT INTO users (username, password_hash, role, full_name, phone, specialty, staff_block)
     VALUES (:username, :password_hash, :role, :full_name, :phone, :specialty, :staff_block)
     ON DUPLICATE KEY UPDATE 
       role = VALUES(role), 
       password_hash = VALUES(password_hash),
       full_name = VALUES(full_name),
       phone = VALUES(phone),
       specialty = VALUES(specialty),
       staff_block = VALUES(staff_block)`,
    { 
      username, 
      password_hash: passwordHash, 
      role,
      full_name: fullName || null,
      phone: phone || null,
      specialty: specialty || null,
      staff_block: staffBlock || null
    }
  )
}

async function main() {
  console.log('Seeding into DB:', config.db)

  // Ensure staff_block column exists
  await ensureStaffBlockColumn()

  // Create admin and student users
  await upsertUser({ username: 'admin', password: 'admin123', role: 'admin' })
  await upsertUser({ username: 'student', password: 'student123', role: 'student' })

  // Create staff members for each specialty (2 per specialty)
  const staffMembers = [
    // Electricians
    { username: 'ramesh_kumar', password: 'staff123', role: 'staff', fullName: 'Ramesh Kumar', phone: '9876543210', specialty: 'Electrician', staffBlock: 'Block A' },
    { username: 'suresh_rao', password: 'staff123', role: 'staff', fullName: 'Suresh Rao', phone: '9876543211', specialty: 'Electrician', staffBlock: 'Block B' },
    
    // Plumbers
    { username: 'mohan_singh', password: 'staff123', role: 'staff', fullName: 'Mohan Singh', phone: '9876543212', specialty: 'Plumber', staffBlock: 'Block A' },
    { username: 'ravi_sharma', password: 'staff123', role: 'staff', fullName: 'Ravi Sharma', phone: '9876543213', specialty: 'Plumber', staffBlock: 'Block C' },
    
    // Cleaners
    { username: 'lakshmi_devi', password: 'staff123', role: 'staff', fullName: 'Lakshmi Devi', phone: '9876543214', specialty: 'Cleaner', staffBlock: 'Block A' },
    { username: 'sunita_kumari', password: 'staff123', role: 'staff', fullName: 'Sunita Kumari', phone: '9876543215', specialty: 'Cleaner', staffBlock: 'Block B' },
    
    // Network / Internet
    { username: 'vikram_tech', password: 'staff123', role: 'staff', fullName: 'Vikram Patel', phone: '9876543216', specialty: 'Network / Internet', staffBlock: 'Block A' },
    { username: 'anil_network', password: 'staff123', role: 'staff', fullName: 'Anil Kumar', phone: '9876543217', specialty: 'Network / Internet', staffBlock: 'Block B' },
    
    // Maintenance
    { username: 'rajesh_maintenance', password: 'staff123', role: 'staff', fullName: 'Rajesh Verma', phone: '9876543218', specialty: 'Maintenance', staffBlock: 'Block A' },
    { username: 'dinesh_maintenance', password: 'staff123', role: 'staff', fullName: 'Dinesh Gupta', phone: '9876543219', specialty: 'Maintenance', staffBlock: 'Block C' },
  ]

  for (const staff of staffMembers) {
    await upsertUser(staff)
  }

  console.log(`Created ${staffMembers.length} staff members`)

  const users = await query('SELECT id, username, role FROM users ORDER BY id ASC', {})
  const admin = users.find((u) => u.username === 'admin')
  const student = users.find((u) => u.username === 'student')
  const staff1 = users.find((u) => u.role === 'staff')

  // Insert a sample issue if none exist.
  const cntRows = await query('SELECT COUNT(*) as cnt FROM issues', {})
  if (Number(cntRows[0].cnt) === 0 && student) {
    await query(
      `INSERT INTO issues
        (title, description, category, hostel, block, room, priority, status, is_anonymous, reporter_user_id, assignee_user_id)
       VALUES
        (:title, :description, :category, :hostel, :block, :room, :priority, :status, :is_anonymous, :reporter_user_id, :assignee_user_id)`,
      {
        title: 'Water leakage – Block A',
        description: 'Water leaking near the bathroom entrance. Needs urgent attention.',
        category: 'Maintenance',
        hostel: 'Hostel A',
        block: 'A',
        room: '210',
        priority: 'urgent',
        status: 'open',
        is_anonymous: 0,
        reporter_user_id: student.id,
        assignee_user_id: staff1?.id ?? null,
      }
    )

    await query(
      'INSERT INTO announcements (title, body) VALUES (:title, :body)',
      { title: 'Welcome', body: 'Welcome to the Real-Time Issues portal.' }
    )
  }

  console.log('\nSeed complete. Demo users:')
  console.log(' - admin / admin123')
  console.log(' - student / student123')
  console.log('\nStaff members (all with password: staff123):')
  staffMembers.forEach(s => {
    console.log(` - ${s.username} (${s.fullName}) - ${s.specialty} - ${s.staffBlock}`)
  })

  if (admin) console.log('\nAdmin id:', admin.id)
}

main()
  .catch((e) => {
    console.error(e)
    process.exitCode = 1
  })
  .finally(async () => {
    await pool.end()
  })
