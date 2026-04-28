'use client'
import { useEffect, useState, useCallback } from 'react'
import { useRouter } from 'next/navigation'
import { ClientGameState, ClientPlayer } from '@/lib/types'

function GameLog({ log }: { log: string[] }) {
  return (
    <div>
      <h3>Game Log</h3>
      {log.length === 0 ? <p><em>Nothing yet.</em></p> : [...log].reverse().map((entry, i) => (
        <p key={i} style={{ margin: '4px 0' }}>&gt; {entry}</p>
      ))}
    </div>
  )
}

export default function GameClient({ roomId }: { roomId: string }) {
  const router = useRouter()
  const [state, setState] = useState<ClientGameState | null>(null)
  const [playerId, setPlayerId] = useState<string | null>(null)
  const [selectedTarget, setSelectedTarget] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [acting, setActing] = useState(false)
  const [starting, setStarting] = useState(false)

  useEffect(() => {
    const pid = localStorage.getItem(`player_${roomId}`)
    if (!pid) {
      router.push('/')
      return
    }
    setPlayerId(pid)
  }, [roomId, router])

  const fetchState = useCallback(async () => {
    if (!playerId) return
    try {
      const res = await fetch(`/api/game/${roomId}/state?playerId=${playerId}`)
      if (res.ok) setState(await res.json())
    } catch {
      // silently ignore fetch errors — next poll will retry
    }
  }, [playerId, roomId])

  useEffect(() => {
    if (!playerId) return
    fetchState()
    const interval = setInterval(fetchState, 2000)
    return () => clearInterval(interval)
  }, [playerId, fetchState])

  // Reset selection when phase or day changes
  useEffect(() => {
    setSelectedTarget(null)
    setError('')
  }, [state?.phase, state?.dayCount])

  async function startGame() {
    setStarting(true)
    setError('')
    try {
      const res = await fetch(`/api/game/${roomId}/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId }),
      })
      const data = await res.json()
      if (!res.ok) setError(data.error)
      else fetchState()
    } catch {
      setError('Network error')
    } finally {
      setStarting(false)
    }
  }

  async function submitAction(type: 'night' | 'vote') {
    if (!selectedTarget) { setError('Select a target'); return }
    setActing(true)
    setError('')
    try {
      const res = await fetch(`/api/game/${roomId}/action`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId, type, targetId: selectedTarget }),
      })
      const data = await res.json()
      if (!res.ok) setError(data.error)
      else fetchState()
    } catch {
      setError('Network error')
    } finally {
      setActing(false)
    }
  }

  if (!state) return <div>Loading...</div>

  const alivePlayers = state.players.filter(p => p.isAlive)
  const deadPlayers = state.players.filter(p => !p.isAlive)

  // --- LOBBY ---
  if (state.phase === 'lobby') {
    return (
      <div>
        <h1>WEREWOLF</h1>
        <p>Room Code: <strong style={{ fontSize: '1.4em' }}>{roomId}</strong></p>
        <p style={{ color: '#555' }}>Share this code with friends to join.</p>
        <hr />
        <p><strong>Players ({state.players.length}):</strong></p>
        <ul>
          {state.players.map(p => (
            <li key={p.id}>
              {p.name}
              {p.id === playerId && ' (you)'}
              {p.isHost && ' [host]'}
            </li>
          ))}
        </ul>
        {state.isHost ? (
          <div>
            {state.players.length < 4 && (
              <p style={{ color: '#888' }}>Need at least 4 players ({4 - state.players.length} more needed).</p>
            )}
            <button onClick={startGame} disabled={state.players.length < 4 || starting}>
              {starting ? 'Starting...' : 'Start Game'}
            </button>
          </div>
        ) : (
          <p><em>Waiting for host to start the game...</em></p>
        )}
        {error && <p style={{ color: 'red' }}>{error}</p>}
      </div>
    )
  }

  // --- NIGHT ---
  if (state.phase === 'night') {
    const myPackmates = state.players.filter(p => p.isWerewolf)
    const wolfTargets = alivePlayers.filter(p => !p.isWerewolf)
    const doctorTargets = alivePlayers.filter(p => p.id !== state.cantProtect)
    const canAct = state.myAlive && !state.hasActed && (state.myRole === 'werewolf' || state.myRole === 'doctor')
    const targets: ClientPlayer[] = state.myRole === 'werewolf' ? wolfTargets : doctorTargets

    return (
      <div>
        <h1>Night {state.dayCount}</h1>
        <p>Role: <strong>{state.myRole?.toUpperCase()}</strong></p>
        {state.myRole === 'werewolf' && (
          <p>Pack: {myPackmates.map(p => p.id === playerId ? `${p.name} (you)` : p.name).join(', ')}</p>
        )}
        <hr />
        {!state.myAlive && <p><em>You are dead. You watch the night unfold silently.</em></p>}
        {state.myAlive && state.myRole === 'villager' && (
          <p><em>You wait in the darkness, hoping to survive the night...</em></p>
        )}
        {state.myAlive && state.hasActed && <p><em>Your choice is made. Waiting for others...</em></p>}
        {canAct && (
          <div>
            <p><strong>{state.myRole === 'werewolf' ? 'Choose your victim:' : 'Choose who to protect:'}</strong></p>
            {targets.map(p => (
              <div key={p.id}>
                <label>
                  <input
                    type="radio"
                    name="target"
                    value={p.id}
                    checked={selectedTarget === p.id}
                    onChange={() => setSelectedTarget(p.id)}
                  />
                  {' '}{p.name}
                </label>
              </div>
            ))}
            <br />
            <button onClick={() => submitAction('night')} disabled={acting || !selectedTarget}>
              {acting ? 'Submitting...' : 'Confirm'}
            </button>
          </div>
        )}
        {error && <p style={{ color: 'red' }}>{error}</p>}
        <hr />
        <GameLog log={state.log} />
      </div>
    )
  }

  // --- DAY ---
  if (state.phase === 'day') {
    const voteTargets = alivePlayers.filter(p => p.id !== playerId)

    return (
      <div>
        <h1>Day {state.dayCount}</h1>
        <p>Role: <strong>{state.myRole?.toUpperCase()}</strong></p>
        <hr />
        <p>
          <strong>Alive ({alivePlayers.length}):</strong>{' '}
          {alivePlayers.map(p => p.name).join(', ')}
        </p>
        {deadPlayers.length > 0 && (
          <p><strong>Dead:</strong> {deadPlayers.map(p => p.name).join(', ')}</p>
        )}
        <hr />
        <p>{state.voteCount} of {state.aliveCount} players have voted.</p>
        {!state.myAlive && <p><em>You are dead. You watch the vote silently.</em></p>}
        {state.myAlive && state.hasActed && <p><em>Your vote is cast. Waiting for others...</em></p>}
        {state.myAlive && !state.hasActed && (
          <div>
            <p><strong>Vote to eliminate:</strong></p>
            {voteTargets.map(p => (
              <div key={p.id}>
                <label>
                  <input
                    type="radio"
                    name="vote"
                    value={p.id}
                    checked={selectedTarget === p.id}
                    onChange={() => setSelectedTarget(p.id)}
                  />
                  {' '}{p.name}
                </label>
              </div>
            ))}
            <br />
            <button onClick={() => submitAction('vote')} disabled={acting || !selectedTarget}>
              {acting ? 'Voting...' : 'Cast Vote'}
            </button>
          </div>
        )}
        {error && <p style={{ color: 'red' }}>{error}</p>}
        <hr />
        <GameLog log={state.log} />
      </div>
    )
  }

  // --- ENDED ---
  if (state.phase === 'ended') {
    return (
      <div>
        <h1>Game Over</h1>
        <h2>{state.winner === 'villagers' ? 'THE VILLAGERS WIN!' : 'THE WEREWOLVES WIN!'}</h2>
        <hr />
        <h3>Final Roles:</h3>
        <ul>
          {state.players.map(p => (
            <li key={p.id}>
              {p.name}: {p.role?.toUpperCase()}
              {!p.isAlive ? ' — eliminated' : ''}
            </li>
          ))}
        </ul>
        <hr />
        <GameLog log={state.log} />
        <br />
        <button onClick={() => router.push('/')}>Back to Home</button>
      </div>
    )
  }

  return null
}
