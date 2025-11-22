import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import './App.css'

// 文字列正規化関数
function normalizeString(str) {
  return str
    .replace(/[Ａ-Ｚａ-ｚ０-９]/g, (s) =>
      String.fromCharCode(s.charCodeAt(0) - 0xFEE0)) // 全角→半角
    .replace(/[ァ-ヶ]/g, (s) =>
      String.fromCharCode(s.charCodeAt(0) - 0x60)) // カタカナ→ひらがな
    .toLowerCase() // 小文字化
    .trim() // 前後空白削除
}

// Fisher-Yatesシャッフル
function shuffleArray(array) {
  const newArray = [...array]
  for (let i = newArray.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [newArray[i], newArray[j]] = [newArray[j], newArray[i]]
  }
  return newArray
}

// カード画像からデッキを生成
function generateDeckFromImage() {
  return new Promise((resolve) => {
    const img = new Image()
    img.src = '/image.png'
    img.onload = () => {
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      const gridSize = 6
      const cellWidth = img.width / gridSize
      const cellHeight = img.height / gridSize

      canvas.width = cellWidth
      canvas.height = cellHeight

      const cards = []

      // 6x6グリッドから最初の15キャラクターを取得
      for (let i = 0; i < 15; i++) {
        const row = Math.floor(i / gridSize)
        const col = i % gridSize

        ctx.clearRect(0, 0, cellWidth, cellHeight)
        ctx.drawImage(
          img,
          col * cellWidth,
          row * cellHeight,
          cellWidth,
          cellHeight,
          0,
          0,
          cellWidth,
          cellHeight
        )

        const characterId = `char_${i}`
        const imageData = canvas.toDataURL()

        // 各キャラクターを3枚ずつ追加
        for (let j = 0; j < 3; j++) {
          cards.push({ id: characterId, image: imageData })
        }
      }

      resolve(shuffleArray(cards))
    }
    img.onerror = () => {
      // 画像が見つからない場合はダミーデッキを生成
      const dummyCards = []
      for (let i = 0; i < 15; i++) {
        for (let j = 0; j < 3; j++) {
          dummyCards.push({ id: `char_${i}`, image: null })
        }
      }
      resolve(shuffleArray(dummyCards))
    }
  })
}

function App() {
  const [screen, setScreen] = useState('home') // 'home', 'lobby', 'game'
  const [roomId, setRoomId] = useState('')
  const [playerName, setPlayerName] = useState('')
  const [playerId, setPlayerId] = useState(null)
  const [isHost, setIsHost] = useState(false)
  const [players, setPlayers] = useState([])
  const [gameState, setGameState] = useState(null)
  const [inputName, setInputName] = useState('')
  const [roomIdInput, setRoomIdInput] = useState('')

  // プレイヤー一覧の購読
  useEffect(() => {
    if (!roomId) return

    const channel = supabase
      .channel(`room:${roomId}:players`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'players',
          filter: `room_id=eq.${roomId}`,
        },
        async () => {
          await fetchPlayers()
        }
      )
      .subscribe()

    fetchPlayers()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [roomId])

  // ゲーム状態の購読
  useEffect(() => {
    if (!roomId) return

    const channel = supabase
      .channel(`room:${roomId}:game`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'game_states',
          filter: `room_id=eq.${roomId}`,
        },
        async () => {
          await fetchGameState()
        }
      )
      .subscribe()

    fetchGameState()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [roomId])

  // プレイヤー情報取得
  async function fetchPlayers() {
    const { data, error } = await supabase
      .from('players')
      .select('*')
      .eq('room_id', roomId)
      .eq('is_connected', true)
      .order('id', { ascending: true })

    if (!error && data) {
      setPlayers(data)

      // ホストが退出した場合
      const hostExists = data.some(p => p.is_host)
      if (!hostExists && data.length > 0 && screen === 'game') {
        alert('ホストが退出しました。ゲームを終了します。')
        await leaveRoom()
      }
    }
  }

  // ゲーム状態取得
  async function fetchGameState() {
    const { data, error } = await supabase
      .from('game_states')
      .select('*')
      .eq('room_id', roomId)
      .single()

    if (!error && data) {
      setGameState(data)
      if (data.mode === 'playing') {
        setScreen('game')
      }
    }
  }

  // 部屋作成
  async function createRoom() {
    if (!playerName.trim()) {
      alert('名前を入力してください')
      return
    }

    const newRoomId = Math.random().toString(36).substring(2, 8).toUpperCase()
    const newPlayerId = `${newRoomId}_${Date.now()}`

    // プレイヤー追加
    const { error: playerError } = await supabase
      .from('players')
      .insert({
        id: newPlayerId,
        room_id: newRoomId,
        name: playerName,
        score: 0,
        is_host: true,
        is_connected: true,
      })

    if (playerError) {
      alert('部屋の作成に失敗しました')
      console.error(playerError)
      return
    }

    // ゲーム状態初期化
    const { error: gameError } = await supabase
      .from('game_states')
      .insert({
        room_id: newRoomId,
        mode: 'waiting',
        deck: [],
        field_cards: [],
        character_names: {},
        naming_submissions: {},
        typing_submissions: {},
        current_card: null,
        current_card_index: 0,
        current_player_index: 0,
      })

    if (gameError) {
      alert('ゲーム状態の初期化に失敗しました')
      console.error(gameError)
      return
    }

    setRoomId(newRoomId)
    setPlayerId(newPlayerId)
    setIsHost(true)
    setScreen('lobby')
  }

  // 部屋参加
  async function joinRoom() {
    if (!playerName.trim() || !roomIdInput.trim()) {
      alert('名前とルームIDを入力してください')
      return
    }

    const newPlayerId = `${roomIdInput}_${Date.now()}`

    // 部屋が存在するか確認
    const { data: gameData, error: gameError } = await supabase
      .from('game_states')
      .select('*')
      .eq('room_id', roomIdInput)
      .single()

    if (gameError || !gameData) {
      alert('部屋が見つかりません')
      return
    }

    if (gameData.mode !== 'waiting') {
      alert('ゲームが既に開始されています')
      return
    }

    // プレイヤー数確認
    const { data: playersData } = await supabase
      .from('players')
      .select('*')
      .eq('room_id', roomIdInput)
      .eq('is_connected', true)

    if (playersData && playersData.length >= 6) {
      alert('部屋が満員です')
      return
    }

    // プレイヤー追加
    const { error: playerError } = await supabase
      .from('players')
      .insert({
        id: newPlayerId,
        room_id: roomIdInput,
        name: playerName,
        score: 0,
        is_host: false,
        is_connected: true,
      })

    if (playerError) {
      alert('部屋への参加に失敗しました')
      console.error(playerError)
      return
    }

    setRoomId(roomIdInput)
    setPlayerId(newPlayerId)
    setIsHost(false)
    setScreen('lobby')
  }

  // 部屋退出
  async function leaveRoom() {
    if (playerId) {
      await supabase
        .from('players')
        .update({ is_connected: false })
        .eq('id', playerId)
    }

    setScreen('home')
    setRoomId('')
    setPlayerId(null)
    setIsHost(false)
    setPlayers([])
    setGameState(null)
  }

  // ゲーム開始
  async function startGame() {
    if (!isHost) return
    if (players.length < 2) {
      alert('2人以上のプレイヤーが必要です')
      return
    }

    const deck = await generateDeckFromImage()

    await supabase
      .from('game_states')
      .update({
        mode: 'playing',
        deck: deck,
        current_player_index: 0,
      })
      .eq('room_id', roomId)
  }

  // カードをめくる
  async function drawCard() {
    if (!isHost) return
    if (!gameState) return

    const currentPlayerIdx = gameState.current_player_index
    if (players[currentPlayerIdx]?.id !== playerId) return

    const cardIndex = gameState.current_card_index
    if (cardIndex >= gameState.deck.length) {
      // ゲーム終了
      await endGame()
      return
    }

    const card = gameState.deck[cardIndex]
    const characterNames = gameState.character_names || {}

    if (characterNames[card.id]) {
      // 既出キャラクター：タイピング勝負
      await supabase
        .from('game_states')
        .update({
          current_card: card,
          mode: 'typing',
          typing_submissions: {},
        })
        .eq('room_id', roomId)

      // 60秒タイムアウト
      setTimeout(async () => {
        const { data } = await supabase
          .from('game_states')
          .select('mode, current_card')
          .eq('room_id', roomId)
          .single()

        if (data && data.mode === 'typing' && data.current_card?.id === card.id) {
          await handleTypingTimeout()
        }
      }, 60000)
    } else {
      // 初登場キャラクター：名付け
      await supabase
        .from('game_states')
        .update({
          current_card: card,
          mode: 'naming',
          naming_submissions: {},
        })
        .eq('room_id', roomId)

      // 60秒タイムアウト
      setTimeout(async () => {
        const { data } = await supabase
          .from('game_states')
          .select('mode, current_card')
          .eq('room_id', roomId)
          .single()

        if (data && data.mode === 'naming' && data.current_card?.id === card.id) {
          await handleNamingTimeout()
        }
      }, 60000)
    }
  }

  // 名前提案を送信
  async function submitName() {
    if (!inputName.trim()) return
    if (!gameState || gameState.mode !== 'naming') return

    const submissions = gameState.naming_submissions || {}
    submissions[playerId] = inputName.trim()

    await supabase
      .from('game_states')
      .update({ naming_submissions: submissions })
      .eq('room_id', roomId)

    setInputName('')
  }

  // 名付けタイムアウト処理
  async function handleNamingTimeout() {
    const { data } = await supabase
      .from('game_states')
      .select('*')
      .eq('room_id', roomId)
      .single()

    if (!data) return

    const submissions = data.naming_submissions || {}
    const submittedNames = Object.values(submissions)

    if (submittedNames.length === 0) {
      // 誰も提案しなかった場合
      await supabase
        .from('game_states')
        .update({
          mode: 'playing',
          current_card: null,
          naming_submissions: {},
          current_player_index: (data.current_player_index + 1) % players.length,
        })
        .eq('room_id', roomId)
      return
    }

    // ランダムに名前を選択
    const selectedName = submittedNames[Math.floor(Math.random() * submittedNames.length)]
    const characterNames = data.character_names || {}
    characterNames[data.current_card.id] = selectedName

    const newFieldCards = [...(data.field_cards || []), data.current_card]

    await supabase
      .from('game_states')
      .update({
        character_names: characterNames,
        field_cards: newFieldCards,
        mode: 'playing',
        current_card: null,
        naming_submissions: {},
        current_card_index: data.current_card_index + 1,
        current_player_index: (data.current_player_index + 1) % players.length,
      })
      .eq('room_id', roomId)
  }

  // 名前確定（全員提出後）
  useEffect(() => {
    if (!isHost || !gameState) return
    if (gameState.mode !== 'naming') return

    const submissions = gameState.naming_submissions || {}
    if (Object.keys(submissions).length === players.length) {
      handleNamingTimeout()
    }
  }, [gameState, players, isHost])

  // タイピング回答送信
  async function submitTyping() {
    if (!inputName.trim()) return
    if (!gameState || gameState.mode !== 'typing') return

    const timestamp = Date.now()
    const submissions = gameState.typing_submissions || {}

    if (!submissions[playerId]) {
      submissions[playerId] = {
        answer: inputName.trim(),
        timestamp: timestamp,
      }

      await supabase
        .from('game_states')
        .update({ typing_submissions: submissions })
        .eq('room_id', roomId)
    }

    setInputName('')
  }

  // タイピングタイムアウト処理
  async function handleTypingTimeout() {
    const { data } = await supabase
      .from('game_states')
      .select('*')
      .eq('room_id', roomId)
      .single()

    if (!data) return

    const submissions = data.typing_submissions || {}
    const correctName = normalizeString(data.character_names[data.current_card.id])

    let winner = null
    let fastestTime = Infinity

    // 最速の正解者を探す
    for (const [pid, submission] of Object.entries(submissions)) {
      const normalizedAnswer = normalizeString(submission.answer)
      if (normalizedAnswer === correctName && submission.timestamp < fastestTime) {
        winner = pid
        fastestTime = submission.timestamp
      }
    }

    if (winner) {
      // 勝者にカードを与える
      const winnerPlayer = players.find(p => p.id === winner)
      if (winnerPlayer) {
        const newScore = winnerPlayer.score + 1 + (data.field_cards?.length || 0)
        await supabase
          .from('players')
          .update({ score: newScore })
          .eq('id', winner)
      }

      // 場のカードをクリア
      await supabase
        .from('game_states')
        .update({
          field_cards: [],
          mode: 'playing',
          current_card: null,
          typing_submissions: {},
          current_card_index: data.current_card_index + 1,
          current_player_index: (data.current_player_index + 1) % players.length,
        })
        .eq('room_id', roomId)
    } else {
      // 誰も正解しなかった場合
      const newFieldCards = [...(data.field_cards || []), data.current_card]
      await supabase
        .from('game_states')
        .update({
          field_cards: newFieldCards,
          mode: 'playing',
          current_card: null,
          typing_submissions: {},
          current_card_index: data.current_card_index + 1,
          current_player_index: (data.current_player_index + 1) % players.length,
        })
        .eq('room_id', roomId)
    }
  }

  // タイピング判定（正解者が出た時点で即座に終了）
  useEffect(() => {
    if (!isHost || !gameState) return
    if (gameState.mode !== 'typing') return

    const submissions = gameState.typing_submissions || {}
    const correctName = normalizeString(gameState.character_names[gameState.current_card?.id])

    for (const submission of Object.values(submissions)) {
      const normalizedAnswer = normalizeString(submission.answer)
      if (normalizedAnswer === correctName) {
        handleTypingTimeout()
        break
      }
    }
  }, [gameState, isHost])

  // 忘れたボタン
  async function forgotName() {
    if (!isHost) return
    if (!gameState || gameState.mode !== 'typing') return

    const characterNames = { ...gameState.character_names }
    delete characterNames[gameState.current_card.id]

    await supabase
      .from('game_states')
      .update({
        character_names: characterNames,
        mode: 'naming',
        typing_submissions: {},
        naming_submissions: {},
      })
      .eq('room_id', roomId)
  }

  // ゲーム終了
  async function endGame() {
    await supabase
      .from('game_states')
      .update({ mode: 'finished' })
      .eq('room_id', roomId)
  }

  // ホーム画面
  if (screen === 'home') {
    return (
      <div className="container">
        <h1 className="title">🎴 なんじゃもんじゃオンライン</h1>
        <div className="card">
          <input
            type="text"
            placeholder="あなたの名前"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            maxLength={15}
            className="input"
          />
          <button onClick={createRoom} className="btn btn-primary">
            部屋を作成
          </button>
          <div className="divider">または</div>
          <input
            type="text"
            placeholder="ルームID"
            value={roomIdInput}
            onChange={(e) => setRoomIdInput(e.target.value.toUpperCase())}
            maxLength={6}
            className="input"
          />
          <button onClick={joinRoom} className="btn btn-secondary">
            部屋に参加
          </button>
        </div>
      </div>
    )
  }

  // ロビー画面
  if (screen === 'lobby') {
    return (
      <div className="container">
        <h1 className="title">🎴 待機中</h1>
        <div className="card">
          <div className="room-id">
            <span>ルームID:</span>
            <strong>{roomId}</strong>
          </div>
          <div className="players-list">
            <h3>プレイヤー ({players.length}/6)</h3>
            {players.map((player) => (
              <div key={player.id} className="player-item">
                {player.name}
                {player.is_host && <span className="badge">ホスト</span>}
                {player.id === playerId && <span className="badge badge-you">あなた</span>}
              </div>
            ))}
          </div>
          {isHost && (
            <button onClick={startGame} className="btn btn-primary" disabled={players.length < 2}>
              ゲーム開始
            </button>
          )}
          <button onClick={leaveRoom} className="btn btn-danger">
            退出
          </button>
        </div>
      </div>
    )
  }

  // ゲーム画面
  if (screen === 'game' && gameState) {
    const currentPlayer = players[gameState.current_player_index]
    const isMyTurn = currentPlayer?.id === playerId

    if (gameState.mode === 'finished') {
      const sortedPlayers = [...players].sort((a, b) => b.score - a.score)
      return (
        <div className="container">
          <h1 className="title">🏆 ゲーム終了</h1>
          <div className="card">
            <h2>最終スコア</h2>
            {sortedPlayers.map((player, index) => (
              <div key={player.id} className="score-item">
                <span className="rank">#{index + 1}</span>
                <span className="player-name">{player.name}</span>
                <span className="score">{player.score}枚</span>
              </div>
            ))}
            <button onClick={leaveRoom} className="btn btn-primary">
              ホームに戻る
            </button>
          </div>
        </div>
      )
    }

    return (
      <div className="container">
        <div className="game-header">
          <h2 className="game-title">🎴 なんじゃもんじゃ</h2>
          <div className="game-info">
            <span>残り: {gameState.deck.length - gameState.current_card_index}枚</span>
            <span>場: {gameState.field_cards?.length || 0}枚</span>
          </div>
        </div>

        <div className="scores">
          {players.map((player) => (
            <div
              key={player.id}
              className={`score-card ${player.id === currentPlayer?.id ? 'active' : ''}`}
            >
              <div className="score-name">{player.name}</div>
              <div className="score-value">{player.score}枚</div>
            </div>
          ))}
        </div>

        {gameState.mode === 'playing' && (
          <div className="card">
            {isMyTurn ? (
              <>
                <p className="turn-indicator">あなたの番です！</p>
                <button onClick={drawCard} className="btn btn-primary btn-lg">
                  カードをめくる
                </button>
              </>
            ) : (
              <p className="turn-indicator">{currentPlayer?.name}の番です</p>
            )}
          </div>
        )}

        {gameState.mode === 'naming' && gameState.current_card && (
          <div className="card">
            <h3>初登場のキャラクター！</h3>
            <div className="card-display">
              {gameState.current_card.image ? (
                <img src={gameState.current_card.image} alt="カード" className="card-image" />
              ) : (
                <div className="card-placeholder">{gameState.current_card.id}</div>
              )}
            </div>
            <p>名前を考えて入力してください</p>
            <div className="input-group">
              <input
                type="text"
                placeholder="名前を入力"
                value={inputName}
                onChange={(e) => setInputName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && submitName()}
                maxLength={15}
                className="input"
              />
              <button onClick={submitName} className="btn btn-primary">
                送信
              </button>
            </div>
            <div className="submissions">
              <p>{Object.keys(gameState.naming_submissions || {}).length}/{players.length}人提出済み</p>
            </div>
          </div>
        )}

        {gameState.mode === 'typing' && gameState.current_card && (
          <div className="card">
            <h3>このキャラクターの名前は？</h3>
            <div className="card-display">
              {gameState.current_card.image ? (
                <img src={gameState.current_card.image} alt="カード" className="card-image" />
              ) : (
                <div className="card-placeholder">{gameState.current_card.id}</div>
              )}
            </div>
            <p>素早く名前を入力してください！</p>
            <div className="input-group">
              <input
                type="text"
                placeholder="名前を入力"
                value={inputName}
                onChange={(e) => setInputName(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && submitTyping()}
                maxLength={15}
                className="input"
                autoFocus
              />
              <button onClick={submitTyping} className="btn btn-primary">
                送信
              </button>
            </div>
            {isHost && (
              <button onClick={forgotName} className="btn btn-warning">
                忘れた（再名付け）
              </button>
            )}
          </div>
        )}

        <button onClick={leaveRoom} className="btn btn-danger btn-sm">
          退出
        </button>
      </div>
    )
  }

  return <div className="container">読み込み中...</div>
}

export default App
