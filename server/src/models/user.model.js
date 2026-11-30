import mongoose from 'mongoose'

export const GOALS = ['build_muscle', 'lose_fat', 'get_stronger', 'stay_fit']
export const EXPERIENCES = ['beginner', 'intermediate', 'advanced']

// The training profile lives inside the user document (replaces the old `profiles` table).
const profileSchema = new mongoose.Schema({
  goal: { type: String, enum: GOALS, required: true },
  experience: { type: String, enum: EXPERIENCES, required: true },
  trainingDays: { type: [Number], required: true },
  gym: { type: String, required: true, trim: true },
  buddyOptIn: { type: Boolean, default: false },
  calorieTarget: { type: Number, default: null },
  updatedAt: { type: Date, default: Date.now }
}, { _id: false })

// Replaces the old `notification_settings` table. The Notifications story reads and writes it.
const notificationSettingsSchema = new mongoose.Schema({
  enabled: { type: Boolean, default: true },
  maxPerDay: { type: Number, default: 3, min: 1, max: 10 },
  quietStart: { type: String, default: '22:00' },
  quietEnd: { type: String, default: '08:00' }
}, { _id: false })

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  displayName: { type: String, required: true, trim: true },
  role: { type: String, enum: ['user', 'admin'], default: 'user' },
  status: { type: String, enum: ['active', 'suspended'], default: 'active' },
  locale: { type: String, enum: ['en', 'fr'], default: 'en' },
  units: { type: String, enum: ['metric', 'imperial'], default: 'metric' },
  timezone: { type: String, default: 'Europe/Paris' },
  profile: { type: profileSchema, default: undefined },
  notificationSettings: { type: notificationSettingsSchema, default: () => ({}) }
}, { timestamps: true })

export default mongoose.model('User', userSchema, 'users')
