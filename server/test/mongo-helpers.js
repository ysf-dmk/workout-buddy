import mongoose from 'mongoose'

export async function clearTestDb () {
  const collections = await mongoose.connection.db.collections()
  await Promise.all(collections.map((c) => c.deleteMany({})))
}
