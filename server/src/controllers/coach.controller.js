import { parse } from '../lib/http.js'
import * as Coach from '../models/coach.model.js'
import { askCoach, buildContext, systemPrompt } from '../services/coach.js'
import { coachMessageSchema } from '../validators/coach.js'

const messageOut = (m) => ({ id: m.id, role: m.role, content: m.content, createdAt: m.created_at })

export async function listMessages (req, res, next) {
  try {
    res.json((await Coach.recentMessages(req.user.id, 60)).map(messageOut))
  } catch (err) {
    next(err)
  }
}

export async function sendMessage (req, res, next) {
  try {
    const { content } = parse(coachMessageSchema, req.body)
    const history = await Coach.recentMessages(req.user.id, 12)
    const reply = await askCoach({ system: systemPrompt(await buildContext(req.user), req.user.locale), history, message: content })
    res.status(201).json((await Coach.addExchange(req.user.id, content, reply)).map(messageOut))
  } catch (err) {
    next(err)
  }
}

export async function clearMessages (req, res, next) {
  try {
    await Coach.clearMessages(req.user.id)
    res.status(204).end()
  } catch (err) {
    next(err)
  }
}
