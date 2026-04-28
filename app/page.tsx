'use client'
import { useState, KeyboardEvent } from 'react'
import { useRouter } from 'next/navigation'

export default function Home() {
  const router = useRouter()
  const [name, setName] = useState('')
  const [roomCode, setRoomCode] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function createGame() {
    if (!name.trim()) { setError('Enter your name'); return }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/game/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerName: name.trim() }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error); return }
      localStorage.setItem(`player_${data.gameId}`, data.playerId)
      router.push(`/game/${data.gameId}`)
    } catch {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }

  async function joinGame() {
    if (!name.trim()) { setError('Enter your name'); return }
    if (!roomCode.trim()) { setError('Enter a room code'); return }
    setLoading(true)
    setError('')
    const gameId = roomCode.trim().toUpperCase()
    try {
      const res = await fetch('/api/game/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gameId, playerName: name.trim() }),
      })
      const data = await res.json()
      if (!res.ok) { setError(data.error); return }
      localStorage.setItem(`player_${gameId}`, data.playerId)
      router.push(`/game/${gameId}`)
    } catch {
      setError('Network error')
    } finally {
      setLoading(false)
    }
  }

  function onCodeKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') joinGame()
  }

  return (
    <div>
      <h1>WEREWOLF</h1>
      <p>A social deduction game.</p>
      <hr />
      <p>
        <label>Your name: </label>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Enter name"
          maxLength={20}
          style={{ marginLeft: '8px' }}
        />
      </p>
      <p>
        <button onClick={createGame} disabled={loading}>Create Game</button>
      </p>
      <hr />
      <p>
        <input
          value={roomCode}
          onChange={e => setRoomCode(e.target.value.toUpperCase())}
          onKeyDown={onCodeKey}
          placeholder="Room code"
          maxLength={4}
          style={{ width: '80px', textTransform: 'uppercase' }}
        />
        <button onClick={joinGame} disabled={loading} style={{ marginLeft: '8px' }}>Join Game</button>
      </p>
      {error && <p style={{ color: 'red' }}>{error}</p>}
    </div>
  )
}
