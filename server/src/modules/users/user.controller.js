import { updateProfile } from './user.service.js'
import { profile, onboarding } from './user.validators.js'

export function getProfile(req, res) {
  res.json({ user: req.user })
}

export async function editProfile(req, res) {
  const user = await updateProfile(req.identity, profile.parse(req.body))
  res.json({ user })
}

export async function completeOnboarding(req, res) {
  const fields = onboarding.parse(req.body)
  const user = await updateProfile(req.identity, { ...fields, onboardingComplete: true })
  res.json({ user })
}
