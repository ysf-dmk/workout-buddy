import crypto from 'node:crypto'
import { config } from '../config.js'
import { runDailyChecks } from '../services/jobs.js'
import { HttpError, idParam, notFound, parse } from '../lib/http.js'
import * as notifications from '../models/notification.model.js'
import { settingsOut, settingsSchema } from '../validators/notifications.js'

export async function list (req, res, next) {
  try {
    const rows = await notifications.listNotifications(req.user.id)
    res.json({ unread: rows.filter((n) => !n.read_at).length, items: rows.map((n) => ({ id: n.id, type: n.type, payload: n.payload, read: !!n.read_at, createdAt: n.deliver_at })) })
  } catch (err) { next(err) }
}
export async function settings (req, res, next) {
  try { res.json(settingsOut(await notifications.getSettings(req.user.id))) } catch (err) { next(err) }
}
export async function updateSettings (req, res, next) {
  try { res.json(settingsOut(await notifications.saveSettings(req.user.id, parse(settingsSchema, req.body)))) } catch (err) { next(err) }
}
export async function readAll (req, res, next) {
  try { await notifications.markAllRead(req.user.id); res.status(204).end() } catch (err) { next(err) }
}
export async function read (req, res, next) {
  try {
    if (!await notifications.markRead(idParam(req.params.id), req.user.id)) throw notFound('Notification')
    res.status(204).end()
  } catch (err) { next(err) }
}
export async function remove (req, res, next) {
  try {
    if (!await notifications.deleteNotification(idParam(req.params.id), req.user.id)) throw notFound('Notification')
    res.status(204).end()
  } catch (err) { next(err) }
}

export async function dailyChecks (req, res, next) {
  try {
    const secret = process.env.JOB_SECRET || config.jobSecret
    const given = req.get('x-job-secret') || ''
    const same = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b))
    if (!secret || !same(given, secret)) throw new HttpError(401, 'Invalid job secret')
    res.json(await runDailyChecks())
  } catch (err) { next(err) }
}
