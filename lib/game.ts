import { GameState, Player, Role, Team } from './types'

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  return Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
}

export function generatePlayerId(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36)
}

export function assignRoles(players: Player[]): Player[] {
  const count = players.length
  let werewolfCount: number
  if (count <= 6) werewolfCount = 1
  else if (count <= 9) werewolfCount = 2
  else werewolfCount = 3

  const shuffled = [...players].sort(() => Math.random() - 0.5)
  const roles: Role[] = [
    ...Array<Role>(werewolfCount).fill('werewolf'),
    'doctor' as Role,
    ...Array<Role>(count - werewolfCount - 1).fill('villager'),
  ]

  return shuffled.map((p, i) => ({ ...p, role: roles[i] }))
}

export function resolveNight(game: GameState): {
  log: string[]
  killed: string | null
  doctorTarget: string | null
} {
  const wolves = game.players.filter(p => p.role === 'werewolf' && p.isAlive)
  const doctor = game.players.find(p => p.role === 'doctor' && p.isAlive)

  const voteCounts: Record<string, number> = {}
  wolves.forEach(w => {
    const t = game.nightActions[w.id]
    if (t) voteCounts[t] = (voteCounts[t] ?? 0) + 1
  })

  const sorted = Object.entries(voteCounts).sort((a, b) => b[1] - a[1])
  const topCount = sorted[0]?.[1] ?? 0
  const tied = sorted.filter(e => e[1] === topCount).length > 1
  const wolfTarget = (!tied && sorted[0]) ? sorted[0][0] : null

  const doctorTarget = doctor ? (game.nightActions[doctor.id] ?? null) : null
  const saved = wolfTarget !== null && wolfTarget === doctorTarget
  const killed = wolfTarget !== null && !saved ? wolfTarget : null

  const killedName = killed ? game.players.find(p => p.id === killed)?.name : null
  const log: string[] = []

  if (killedName) {
    log.push(`${killedName} was killed in the night.`)
  } else if (wolfTarget) {
    log.push('The doctor saved someone! No one died last night.')
  } else if (tied) {
    log.push('The werewolves could not agree on a target. No one died last night.')
  } else {
    log.push('No one died last night.')
  }

  return { log, killed, doctorTarget }
}

export function resolveVote(game: GameState): string | null {
  const voteCounts: Record<string, number> = {}
  Object.values(game.votes).forEach(targetId => {
    voteCounts[targetId] = (voteCounts[targetId] ?? 0) + 1
  })

  const sorted = Object.entries(voteCounts).sort((a, b) => b[1] - a[1])
  const topCount = sorted[0]?.[1] ?? 0
  const tied = sorted.filter(e => e[1] === topCount).length > 1
  return tied ? null : (sorted[0]?.[0] ?? null)
}

export function checkWin(players: Player[]): Team | null {
  const alive = players.filter(p => p.isAlive)
  const wolves = alive.filter(p => p.role === 'werewolf')
  const others = alive.filter(p => p.role !== 'werewolf')
  if (wolves.length === 0) return 'villagers'
  if (wolves.length >= others.length) return 'werewolves'
  return null
}

export function nightActionsComplete(game: GameState): boolean {
  const wolves = game.players.filter(p => p.role === 'werewolf' && p.isAlive)
  const doctor = game.players.find(p => p.role === 'doctor' && p.isAlive)
  return wolves.every(w => game.nightActions[w.id]) && (!doctor || !!game.nightActions[doctor.id])
}

export function dayVoteComplete(game: GameState): boolean {
  return game.players.filter(p => p.isAlive).every(p => game.votes[p.id])
}
