import { NextRequest, NextResponse } from 'next/server'
import { getGame } from '@/lib/store'
import { ClientGameState, ClientPlayer } from '@/lib/types'

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params
  const playerId = req.nextUrl.searchParams.get('playerId') ?? ''

  const game = await getGame(gameId.toUpperCase())
  if (!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 })

  const me = game.players.find(p => p.id === playerId)
  const iAmWolf = me?.role === 'werewolf'
  const isEnded = game.phase === 'ended'

  const players: ClientPlayer[] = game.players.map(p => ({
    id: p.id,
    name: p.name,
    isAlive: p.isAlive,
    isHost: p.isHost,
    isWerewolf: (iAmWolf && p.role === 'werewolf') ? true : undefined,
    role: isEnded ? p.role : undefined,
  }))

  const hasActed =
    game.phase === 'night' ? !!game.nightActions[playerId] :
    game.phase === 'day'   ? !!game.votes[playerId] :
    false

  const clientState: ClientGameState = {
    id: game.id,
    phase: game.phase,
    myRole: me?.role ?? null,
    myAlive: me?.isAlive ?? false,
    isHost: me?.isHost ?? false,
    players,
    dayCount: game.dayCount,
    log: game.log,
    hasActed,
    voteCount: Object.keys(game.votes).length,
    aliveCount: game.players.filter(p => p.isAlive).length,
    winner: game.winner,
    cantProtect: me?.role === 'doctor' ? game.lastDoctorProtect : undefined,
  }

  return NextResponse.json(clientState)
}
