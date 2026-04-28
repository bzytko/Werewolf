export type Role = 'werewolf' | 'doctor' | 'villager'
export type Phase = 'lobby' | 'night' | 'day' | 'ended'
export type Team = 'villagers' | 'werewolves'

export interface Player {
  id: string
  name: string
  role: Role
  isAlive: boolean
  isHost: boolean
}

export interface GameState {
  id: string
  phase: Phase
  players: Player[]
  dayCount: number
  log: string[]
  nightActions: Record<string, string>
  votes: Record<string, string>
  winner?: Team
  lastDoctorProtect?: string
}

export interface ClientPlayer {
  id: string
  name: string
  isAlive: boolean
  isHost: boolean
  isWerewolf?: boolean
  role?: Role
}

export interface ClientGameState {
  id: string
  phase: Phase
  myRole: Role | null
  myAlive: boolean
  isHost: boolean
  players: ClientPlayer[]
  dayCount: number
  log: string[]
  hasActed: boolean
  voteCount: number
  aliveCount: number
  winner?: Team
  cantProtect?: string
}
