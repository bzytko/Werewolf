import { NextRequest, NextResponse } from 'next/server'
import { getGame, saveGame } from '@/lib/store'
import { assignRoles } from '@/lib/game'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params
  const { playerId } = await req.json()

  const game = await getGame(gameId.toUpperCase())
  if (!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 })

  const me = game.players.find(p => p.id === playerId)
  if (!me?.isHost) return NextResponse.json({ error: 'Only the host can start the game' }, { status: 403 })
  if (game.phase !== 'lobby') return NextResponse.json({ error: 'Game already started' }, { status: 400 })
  if (game.players.length < 4) return NextResponse.json({ error: 'Need at least 4 players' }, { status: 400 })

  game.players = assignRoles(game.players)
  game.phase = 'night'
  game.dayCount = 1
  game.log = ['The game begins. Night 1 falls over the village.']

  await saveGame(game)
  return NextResponse.json({ ok: true })
}
