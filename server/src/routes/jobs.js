import { Router } from 'express'
import crypto from 'node:crypto'
import { config } from '../config.js'
import { HttpError } from '../lib/http.js'
import { runDailyChecks } from '../services/jobs.js'

const router = Router()

const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))

router.post('/api/jobs/daily-checks', async (req, res) => {
  const secret = process.env.JOB_SECRET || config.jobSecret
  const given = req.get('x-job-secret') || ''
  if (!secret || !same(given, secret)) throw new HttpError(401, 'Invalid job secret')
  res.json(await runDailyChecks())
})

export default router
