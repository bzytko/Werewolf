import { NextRequest, NextResponse } from 'next/server'
import { getGame, saveGame } from '@/lib/store'
import {
  resolveNight,
  resolveVote,
  checkWin,
  nightActionsComplete,
  dayVoteComplete,
} from '@/lib/game'

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ gameId: string }> }
) {
  const { gameId } = await params
  const { playerId, type, targetId } = await req.json()

  const game = await getGame(gameId.toUpperCase())
  if (!game) return NextResponse.json({ error: 'Game not found' }, { status: 404 })

  const me = game.players.find(p => p.id === playerId)
  if (!me) return NextResponse.json({ error: 'Player not found' }, { status: 404 })
  if (!me.isAlive) return NextResponse.json({ error: 'Dead players cannot act' }, { status: 400 })

  const target = game.players.find(p => p.id === targetId && p.isAlive)
  if (!target) return NextResponse.json({ error: 'Invalid target' }, { status: 400 })

  // Night action
  if (type === 'night' && game.phase === 'night') {
    if (me.role !== 'werewolf' && me.role !== 'doctor') {
      return NextResponse.json({ error: 'You have no night action' }, { status: 400 })
    }
    if (game.nightActions[playerId]) {
      return NextResponse.json({ error: 'Already submitted a night action' }, { status: 400 })
    }
    if (me.role === 'werewolf' && target.role === 'werewolf') {
      return NextResponse.json({ error: 'Cannot target a fellow werewolf' }, { status: 400 })
    }
    if (me.role === 'doctor' && targetId === game.lastDoctorProtect) {
      return NextResponse.json({ error: 'Cannot protect the same person two nights in a row' }, { status: 400 })
    }

    game.nightActions[playerId] = targetId

    if (nightActionsComplete(game)) {
      const { log, killed, doctorTarget } = resolveNight(game)
      game.log = [...game.log, ...log]
      if (killed) {
        game.players = game.players.map(p => p.id === killed ? { ...p, isAlive: false } : p)
      }
      game.lastDoctorProtect = doctorTarget ?? undefined

      const winner = checkWin(game.players)
      if (winner) {
        game.phase = 'ended'
        game.winner = winner
        game.log.push(
          winner === 'villagers'
            ? 'The villagers win! All werewolves have been eliminated.'
            : 'The werewolves win! They now outnumber the village.'
        )
      } else {
        game.phase = 'day'
        game.votes = {}
        game.nightActions = {}
        game.log.push(`Day ${game.dayCount} begins. Discuss and vote to eliminate a suspect.`)
      }
    }

  // Day vote
  } else if (type === 'vote' && game.phase === 'day') {
    if (targetId === playerId) {
      return NextResponse.json({ error: 'Cannot vote for yourself' }, { status: 400 })
    }
    if (game.votes[playerId]) {
      return NextResponse.json({ error: 'Already voted' }, { status: 400 })
    }

    game.votes[playerId] = targetId

    if (dayVoteComplete(game)) {
      const eliminated = resolveVote(game)
      if (eliminated) {
        const eliminatedPlayer = game.players.find(p => p.id === eliminated)
        game.players = game.players.map(p => p.id === eliminated ? { ...p, isAlive: false } : p)
        game.log.push(
          `${eliminatedPlayer?.name} was eliminated by the village. They were a ${eliminatedPlayer?.role}.`
        )
      } else {
        game.log.push('The vote was tied. No one was eliminated.')
      }

      const winner = checkWin(game.players)
      if (winner) {
        game.phase = 'ended'
        game.winner = winner
        game.log.push(
          winner === 'villagers'
            ? 'The villagers win! All werewolves have been eliminated.'
            : 'The werewolves win! They now outnumber the village.'
        )
      } else {
        game.dayCount++
        game.phase = 'night'
        game.votes = {}
        game.nightActions = {}
        game.log.push(`Night ${game.dayCount} falls. The village sleeps...`)
      }
    }

  } else {
    return NextResponse.json({ error: 'Invalid action for current phase' }, { status: 400 })
  }

  await saveGame(game)
  return NextResponse.json({ ok: true })
}
