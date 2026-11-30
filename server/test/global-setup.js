// Starts an in-memory MongoDB for the whole test run (or uses TEST_MONGO_URI if set).
// PostgreSQL is no longer started here: the tests that needed it are excluded until
// their entity is migrated, and migrated entities only use MongoDB.
let mongoServer

export async function setup () {
  process.env.NODE_ENV = 'test'
  process.env.JWT_SECRET = 'test-secret'
  process.env.JOB_SECRET = 'job-secret'
  if (process.env.TEST_MONGO_URI) {
    process.env.MONGO_URI = process.env.TEST_MONGO_URI
  } else {
    const { MongoMemoryServer } = await import('mongodb-memory-server')
    mongoServer = await MongoMemoryServer.create()
    process.env.MONGO_URI = mongoServer.getUri('workout_buddy_test')
  }
}

export async function teardown () {
  if (mongoServer) await mongoServer.stop()
}
