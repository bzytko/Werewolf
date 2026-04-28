import { NextRequest, NextResponse } from 'next/server'
import { getGame, saveGame } from '@/lib/store'
import { generatePlayerId } from '@/lib/game'

export async function POST(req: NextRequest) {
  const { gameId, playerName } = await req.json()
  if (!gameId || !playerName?.trim()) {
    return NextResponse.json({ error: 'Game ID and name required' }, { status: 400 })
  }

  const game = await getGame(gameId.toUpperCase())
  if (!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 })
  if (game.phase !== 'lobby') return NextResponse.json({ error: 'Game already started' }, { status: 400 })

  const nameTaken = game.players.some(
    p => p.name.toLowerCase() === playerName.trim().toLowerCase()
  )
  if (nameTaken) return NextResponse.json({ error: 'Name already taken' }, { status: 400 })

  const playerId = generatePlayerId()
  game.players.push({
    id: playerId,
    name: playerName.trim(),
    role: 'villager',
    isAlive: true,
    isHost: false,
  })

  await saveGame(game)
  return NextResponse.json({ playerId })
}
