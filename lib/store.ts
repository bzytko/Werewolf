import { GameState } from './types'

function getRedis() {
  const url = process.env.UPSTASH_REDIS_REST_URL
  const token = process.env.UPSTASH_REDIS_REST_TOKEN
  if (!url || !token) return null
  const { Redis } = require('@upstash/redis') as typeof import('@upstash/redis')
  return new Redis({ url, token })
}

// File-based fallback for local dev — persists across route handler invocations
function localGet(id: string): GameState | null {
  try {
    const { readFileSync } = require('fs') as typeof import('fs')
    const data = JSON.parse(readFileSync(`/tmp/ww_${id}.json`, 'utf8'))
    return data as GameState
  } catch {
    return null
  }
}

function localSet(game: GameState): void {
  const { writeFileSync } = require('fs') as typeof import('fs')
  writeFileSync(`/tmp/ww_${game.id}.json`, JSON.stringify(game))
}

export async function getGame(id: string): Promise<GameState | null> {
  const redis = getRedis()
  if (redis) return redis.get<GameState>(`game:${id}`)
  return localGet(id)
}

export async function saveGame(game: GameState): Promise<void> {
  const redis = getRedis()
  if (redis) {
    await redis.set(`game:${game.id}`, game, { ex: 86400 })
  } else {
    localSet(game)
  }
}
