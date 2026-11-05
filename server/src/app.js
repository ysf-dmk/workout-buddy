import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import { config } from './config.js'
import { errorHandler, HttpError } from './lib/http.js'
import authRoutes from './routes/auth.js'
import profileRoutes from './routes/profile.js'
import exerciseRoutes from './routes/exercises.js'
import templateRoutes from './routes/templates.js'
import workoutRoutes from './routes/workouts.js'
import progressRoutes from './routes/progress.js'
import suggestionRoutes from './routes/suggestions.js'
import buddyRoutes from './routes/buddies.js'
import notificationRoutes from './routes/notifications.js'
import nutritionRoutes from './routes/nutrition.js'
import coachRoutes from './routes/coach.js'
import adminRoutes from './routes/admin.js'
import jobRoutes from './routes/jobs.js'

export function createApp () {
  const app = express()
  app.set('trust proxy', 1)
  app.use(helmet())
  app.use(cors({ origin: config.corsOrigin.split(',').map((o) => o.trim()) }))
  app.use(express.json({ limit: '100kb' }))

  app.get('/api/health', (_req, res) => res.json({ ok: true }))

  for (const routes of [authRoutes, profileRoutes, exerciseRoutes, templateRoutes, workoutRoutes, progressRoutes,
    suggestionRoutes, buddyRoutes, notificationRoutes, nutritionRoutes, coachRoutes, adminRoutes, jobRoutes]) {
    app.use(routes)
  }

  app.use('/api', (_req, _res, next) => next(new HttpError(404, 'Route not found')))
  app.use(errorHandler)
  return app
}

export default createApp()
