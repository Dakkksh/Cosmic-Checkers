import { useState, useCallback, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import { Volume2, VolumeX, RotateCcw, Crown, Trophy } from 'lucide-react';
import { GameBoard } from './components/GameBoard';
import { Stars } from './components/Stars';
import { AudioManager } from './components/AudioManager';
import { GameState, Position } from './types';
import { Color, applyMove, countPieces, createInitialState, getLegalMoves, opponent } from './game';
import { playSfx } from './sfx';

function App() {
  const [gameState, setGameState] = useState<GameState>(createInitialState);
  const [currentPlayer, setCurrentPlayer] = useState<Color>('black');
  const [selectedPiece, setSelectedPiece] = useState<Position | null>(null);
  // Set while a player is in the middle of a multi-jump.
  const [chainPiece, setChainPiece] = useState<Position | null>(null);
  const [winner, setWinner] = useState<Color | null>(null);
  const [muted, setMuted] = useState(false);
  const [boardRotation, setBoardRotation] = useState(0);
  const [moveCount, setMoveCount] = useState(0);
  const [notice, setNotice] = useState('');

  const counts = useMemo(() => countPieces(gameState), [gameState]);
  const legalMoves = useMemo(
    () => (winner ? [] : getLegalMoves(gameState, currentPlayer, chainPiece)),
    [gameState, currentPlayer, chainPiece, winner]
  );
  const mustCapture = legalMoves.some(m => m.captured);
  // Pieces that have at least one legal move right now (deduplicated).
  const movablePieces = useMemo(() => {
    const seen = new Set<string>();
    const list: Position[] = [];
    legalMoves.forEach(m => {
      const key = `${m.from.x}-${m.from.z}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push(m.from);
      }
    });
    return list;
  }, [legalMoves]);

  // If only one piece is allowed to move (e.g. a forced capture), select it automatically.
  const activePiece = selectedPiece ?? (mustCapture && movablePieces.length === 1 ? movablePieces[0] : null);
  const validMoves = activePiece
    ? legalMoves.filter(m => m.from.x === activePiece.x && m.from.z === activePiece.z).map(m => m.to)
    : [];

  const handleMove = useCallback(
    (from: Position, to: Position) => {
      if (winner) return;
      const move = legalMoves.find(
        m => m.from.x === from.x && m.from.z === from.z && m.to.x === to.x && m.to.z === to.z
      );
      if (!move) return;

      const result = applyMove(gameState, move);
      setGameState(result.state);
      setMoveCount(c => c + 1);
      setNotice('');

      if (result.continueFrom) {
        // Same player keeps jumping with the same piece.
        setChainPiece(result.continueFrom);
        setSelectedPiece(result.continueFrom);
        playSfx('capture');
        return;
      }

      const next = opponent(currentPlayer);
      setChainPiece(null);
      setSelectedPiece(null);

      if (getLegalMoves(result.state, next).length === 0) {
        // The opponent has no pieces left, or none that can move.
        setWinner(currentPlayer);
        playSfx('win');
        return;
      }

      if (result.crowned) playSfx('crown');
      else if (result.wasCapture) playSfx('capture');
      else playSfx('move');

      setCurrentPlayer(next);
      setBoardRotation(r => r + Math.PI);
    },
    [gameState, legalMoves, currentPlayer, winner]
  );

  const handlePieceSelect = (position: Position) => {
    if (winner || chainPiece) return;
    const piece = gameState[position.x]?.[position.z];
    if (piece?.color !== currentPlayer) return;
    const canMove = movablePieces.some(m => m.x === position.x && m.z === position.z);
    if (!canMove) {
      setNotice(
        mustCapture
          ? 'Another piece must capture. Pick a glowing piece.'
          : 'That piece has no moves right now.'
      );
      return;
    }
    setNotice('');
    setSelectedPiece(position);
    playSfx('select');
  };

  const resetGame = () => {
    setGameState(createInitialState());
    setCurrentPlayer('black');
    setBoardRotation(0);
    setSelectedPiece(null);
    setChainPiece(null);
    setWinner(null);
    setMoveCount(0);
    setNotice('');
  };

  const statusMessage = winner
    ? ''
    : notice
    ? notice
    : chainPiece
    ? 'Keep jumping with the same piece!'
    : mustCapture
    ? 'You must capture! Pick a glowing piece.'
    : '';

  return (
    <div className="game-container">
      <Stars />
      <AudioManager muted={muted} />

      <Canvas shadows>
        <PerspectiveCamera
          makeDefault
          position={[0, 15, 0]}
          rotation={[-Math.PI / 2 + Math.PI / 6, 0, 0]}
          fov={45}
        />
        <OrbitControls
          enablePan={false}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 2.5}
          minDistance={10}
          maxDistance={20}
        />

        <ambientLight intensity={0.5} />
        <directionalLight position={[5, 5, 5]} castShadow intensity={1} shadow-mapSize={[2048, 2048]} />
        <directionalLight position={[-5, 5, -5]} intensity={0.5} />

        <GameBoard
          gameState={gameState}
          currentPlayer={currentPlayer}
          onPieceSelect={handlePieceSelect}
          onMove={handleMove}
          selectedPiece={activePiece}
          validMoves={validMoves}
          movablePieces={mustCapture ? movablePieces : []}
          boardRotation={boardRotation}
        />
      </Canvas>

      <div className="ui-overlay">
        <div className="absolute top-4 right-4 flex gap-4">
          <button
            onClick={() => setMuted(!muted)}
            className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-all"
            title={muted ? 'Unmute' : 'Mute'}
            aria-label={muted ? 'Unmute' : 'Mute'}
          >
            {muted ? <VolumeX className="w-6 h-6 text-white" /> : <Volume2 className="w-6 h-6 text-white" />}
          </button>
          <button
            onClick={resetGame}
            className="p-3 rounded-full bg-white/10 hover:bg-white/20 transition-all"
            title="Restart game"
            aria-label="Restart game"
          >
            <RotateCcw className="w-6 h-6 text-white" />
          </button>
        </div>

        <div className="absolute top-4 left-4">
          <div className="game-status">
            <h2 className="game-title text-3xl font-bold mb-6">Cosmic Checkers</h2>
            <div className="space-y-6 status-body">
              <div>
                <h3 className="text-lg font-semibold mb-3">Current Turn</h3>
                <div className="flex items-center gap-3 piece-counter">
                  <div className={`w-5 h-5 rounded-full ${currentPlayer === 'black' ? 'bg-black' : 'bg-white'} shadow-lg`} />
                  <span className="capitalize text-lg">{currentPlayer}'s turn</span>
                </div>
                {statusMessage && <p className="status-message">{statusMessage}</p>}
              </div>

              <div>
                <h3 className="text-lg font-semibold mb-3">Game Stats</h3>
                <div className="grid gap-4">
                  <div className="piece-counter">
                    <div className="w-4 h-4 rounded-full bg-black shadow-lg" />
                    <span>Black: {counts.black}</span>
                    {counts.blackKings > 0 && (
                      <div className="flex items-center gap-1 ml-2">
                        <Crown className="w-4 h-4 text-yellow-400" />
                        <span className="text-yellow-400">{counts.blackKings}</span>
                      </div>
                    )}
                  </div>
                  <div className="piece-counter">
                    <div className="w-4 h-4 rounded-full bg-white shadow-lg" />
                    <span>White: {counts.white}</span>
                    {counts.whiteKings > 0 && (
                      <div className="flex items-center gap-1 ml-2">
                        <Crown className="w-4 h-4 text-yellow-400" />
                        <span className="text-yellow-400">{counts.whiteKings}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {moveCount === 0 && !winner && (
          <div className="hint-banner">
            Tap a piece, then tap a green square. Capture every enemy piece to win!
          </div>
        )}

        {winner && (
          <div className="game-over">
            <div className="game-over-card">
              <Trophy className="w-12 h-12 text-yellow-400 mx-auto mb-4" />
              <h2 className="capitalize">{winner} wins!</h2>
              <p>
                {counts[opponent(winner)] === 0
                  ? `All of ${opponent(winner)}'s pieces were captured.`
                  : `${opponent(winner)} has no moves left.`}
              </p>
              <button onClick={resetGame} className="play-again">
                Play again
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
