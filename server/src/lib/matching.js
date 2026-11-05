const LEVELS = ['beginner', 'intermediate', 'advanced']

export function compatibility (me, other) {
  const sameGoal = me.goal === other.goal
  const levelGap = Math.abs(LEVELS.indexOf(me.experience) - LEVELS.indexOf(other.experience))
  const sharedDays = me.training_days.filter((d) => other.training_days.includes(d)).length
  const sameGym = me.gym.trim().toLowerCase() === other.gym.trim().toLowerCase()
  const score = (sameGoal ? 3 : 0) + (levelGap === 0 ? 2 : levelGap === 1 ? 1 : 0) + sharedDays + (sameGym ? 3 : 0)
  const max = 3 + 2 + Math.max(me.training_days.length, 1) + 3
  return {
    score,
    percent: Math.round(Math.min(score / max, 1) * 100),
    matches: { sameGoal, sameLevel: levelGap === 0, sharedDays, sameGym }
  }
}
