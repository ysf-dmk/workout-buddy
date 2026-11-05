import { ZodError } from 'zod'

export class HttpError extends Error {
  constructor (status, message, details) {
    super(message)
    this.status = status
    this.details = details
  }
}

export const notFound = (what = 'Resource') => new HttpError(404, `${what} not found`)

export function parse (schema, data) {
  const result = schema.safeParse(data ?? {})
  if (!result.success) {
    throw new HttpError(400, 'Invalid request', result.error.issues.map((i) => ({ field: i.path.join('.'), message: i.message })))
  }
  return result.data
}

export function idParam (value) {
  const id = Number(value)
  if (!Number.isInteger(id) || id <= 0) throw notFound()
  return id
}

export function errorHandler (err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message, ...(err.details && { details: err.details }) })
  }
  if (err instanceof ZodError) {
    return res.status(400).json({ error: 'Invalid request' })
  }
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Malformed JSON body' })
  }
  if (process.env.NODE_ENV !== 'test') console.error(err)
  res.status(500).json({ error: 'Internal server error' })
}
