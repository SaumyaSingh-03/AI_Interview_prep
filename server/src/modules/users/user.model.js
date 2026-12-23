import mongoose from 'mongoose'
import { levels, types, fullName, email } from './user.validators.js'

import { resumeField } from './resume.js'

const userSchema = new mongoose.Schema({
  fullName: { type: String, required: true, trim: true, validate: value => fullName.safeParse(value).success },
  email: {
    type: String, required: true, trim: true, lowercase: true, unique: true,
    validate: value => email.safeParse(value).success,
  },
  passwordHash: { type: String, required: true, select: false, minlength: 60, maxlength: 60 },
  sessionVersion: { type: Number, default: 0, min: 0, select: false },
  weeklyGoal: { type: Number, default: 10, min: 1, max: 100 },
  resume: { ...resumeField, select: false },
  avatar: { type: Buffer, select: false },
  avatarRevision: { type: String, default: null },
  targetRole: { type: String, trim: true, maxlength: 100, default: '' },
  experienceLevel: { type: String, enum: [...levels, ''], default: '' },
  preferredTopics: { type: [String], default: [], validate: items => items.length <= 5 },
  technicalSkills: {
    type: [{ type: String, trim: true, minlength: 1, maxlength: 50 }],
    default: [], validate: items => items.length <= 20,
  },
  interviewType: { type: String, enum: [...types, ''], default: '' },
  preparationGoals: { type: String, trim: true, maxlength: 500, default: '' },
  onboardingComplete: { type: Boolean, default: false },
}, { timestamps: true, bufferCommands: false, strict: 'throw' })

export const User = mongoose.model('User', userSchema)

export function publicUser(user) {
  const { id, fullName, email, preferredTopics, targetRole, experienceLevel, technicalSkills,
    interviewType, preparationGoals, onboardingComplete, createdAt, updatedAt } = user
  return { weeklyGoal: user.weeklyGoal, avatarRevision: user.avatarRevision, id, fullName, email, preferredTopics, targetRole, experienceLevel, technicalSkills,
    interviewType, preparationGoals, onboardingComplete, createdAt, updatedAt }
}
