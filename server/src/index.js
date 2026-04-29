import fs from 'fs'
import express from 'express'
import cors from 'cors'
import morgan from 'morgan'
import { config } from './config.js'
import { HttpError } from './utils/httpError.js'

import authRoutes from './routes/auth.js'
import issuesRoutes from './routes/issues.js'
import announcementsRoutes from './routes/announcements.js'
import usersRoutes from './routes/users.js'
import analyticsRoutes from './routes/analytics.js'
import categoriesRoutes from './routes/categories.js'
import hostelsRoutes from './routes/hostels.js'
import settingsRoutes from './routes/settings.js'

fs.mkdirSync(config.uploadDir, { recursive: true })

const app = express()

app.use(
  cors({
    origin: config.corsOrigin,
    credentials: true,
  })
)
app.use(morgan('dev'))
app.use(express.json({ limit: '2mb' }))
app.use(express.urlencoded({ extended: true }))

app.use('/uploads', express.static(config.uploadDir))

app.get('/api/health', (_req, res) => res.json({ ok: true }))

app.use('/api/auth', authRoutes)
app.use('/api/issues', issuesRoutes)
app.use('/api/announcements', announcementsRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/analytics', analyticsRoutes)
app.use('/api/categories', categoriesRoutes)
app.use('/api/hostels', hostelsRoutes)
app.use('/api/settings', settingsRoutes)

app.use((_req, _res, next) => next(new HttpError(404, 'Not found')))

// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  const status = err?.status ?? 500
  const message = status === 500 ? 'Internal server error' : err.message

  if (status === 500) {
    // In dev we still want to see the error.
    console.error(err)
  }

  res.status(status).json({ error: message })
})

app.listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`)
})
