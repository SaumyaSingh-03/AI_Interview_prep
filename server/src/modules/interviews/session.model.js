import { resumeField } from '../users/resume.js'
import mongoose from 'mongoose'
import { categories, levels, modes, states } from './contracts.js'

const { Schema } = mongoose
const required = { type: String, required: true }
const score = { type: Number, min: 0, max: 100 }
const feedback = new Schema({
  overall: score, technicalAccuracy: score, relevance: score, clarity: score, completeness: score,
  strengths: [String], improvements: [String], suggestedStructure: [String], improvedAnswer: String,
}, { _id: false, strict: 'throw' })
const question = new Schema({
  id: required, text: { ...required, maxlength: 600 }, category: required, difficulty: required,
  topic: required, expectedPoints: [String], evaluationCriteria: [String],
}, { _id: false, strict: 'throw' })
const answer = new Schema({
  questionId: required, text: { type: String, maxlength: 3000 },
  status: { type: String, enum: ['skipped', 'processing', 'failed', 'evaluated'], required: true },
  submittedAt: { type: Date, required: true }, lease: Date, job: String, failure: String, feedback,
}, { _id: false, strict: 'throw' })
const schema = new Schema({
  owner: { type: Schema.Types.ObjectId, required: true, ref: 'User' },
  requestId: required, kind: { ...required, enum: ['interview', 'practice'] },
  title: required, targetRole: required, experienceLevel: required, preparationGoals: required,
  topics: [String], skills: [String], category: { ...required, enum: categories },
  difficulty: { ...required, enum: levels }, mode: { ...required, enum: modes },
  count: { type: Number, required: true, enum: [1, 5, 10, 15] },
  minutes: { type: Number, default: 0, min: 0, max: 45 },
  provider: required, model: required, rubricVersion: required, promptVersion: required,
  status: { type: String, enum: states, default: 'generating' },
  adaptive: Boolean, pendingFollowUp: String, followUps: [String], fallbackAt: Number,
  resumeDigest: String, resume: resumeField,
  generationLease: Date, generationJob: String, failure: String,
  questions: { type: [question], validate: items => items.length <= 15 },
  answers: { type: [answer], validate: items =>
    items.length <= 15 && new Set(items.map(a => a.questionId)).size === items.length },
  draft: { type: String, default: '', maxlength: 3000 },
  startedAt: Date, deadline: Date, completedAt: Date, expired: Boolean,
  overall: { ...score, default: null },
}, { timestamps: true, optimisticConcurrency: true, strict: 'throw', bufferCommands: false })

schema.index({ owner: 1, requestId: 1 }, { unique: true })
schema.index({ owner: 1, kind: 1, updatedAt: -1, _id: -1 })
schema.index({ owner: 1, status: 1, deadline: 1 })
export const Session = mongoose.model('InterviewSession', schema)
