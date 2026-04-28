import { NextRequest, NextResponse } from 'next/server'
import { getGame, saveGame } from '@/lib/store'
import { generateRoomCode, generatePlayerId } from '@/lib/game'
import { GameState } from '@/lib/types'

export async function POST(req: NextRequest) {
  const { playerName } = await req.json()
  if (!playerName?.trim()) {
    return NextResponse.json({ error: 'Name required' }, { status: 400 })
  }

  let gameId = generateRoomCode()
  while (await getGame(gameId)) {
    gameId = generateRoomCode()
  }

  const playerId = generatePlayerId()
  const game: GameState = {
    id: gameId,
    phase: 'lobby',
    players: [{
      id: playerId,
      name: playerName.trim(),
      role: 'villager',
      isAlive: true,
      isHost: true,
    }],
    dayCount: 0,
    log: [],
    nightActions: {},
    votes: {},
  }

  await saveGame(game)
  return NextResponse.json({ gameId, playerId })
}
