// Deleting an account must also delete the user's data in other collections (GDPR).
// Each entity registers its own cleanup here, so the account controller never
// has to know which entities exist.
const handlers = []

export function onUserDeleted (handler) {
  handlers.push(handler)
}

export async function runUserCleanup (userId) {
  for (const handler of handlers) await handler(userId)
}
