import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Piece } from './Piece';
import { GameState, Position } from '../types';

// Light, subtle grain texture drawn in code (no external image files). It is close to white,
// so the original slate and ice square colours show through, and the brown border stays brown.
const createBoardTexture = () => {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const g = canvas.getContext('2d')!;
  g.fillStyle = '#f2f2f2';
  g.fillRect(0, 0, size, size);
  for (let i = 0; i < 70; i++) {
    const y = Math.random() * size;
    g.strokeStyle = `rgba(0, 0, 0, ${0.03 + Math.random() * 0.07})`;
    g.lineWidth = 0.5 + Math.random() * 1.5;
    g.beginPath();
    g.moveTo(0, y);
    for (let x = 0; x <= size; x += 32) {
      g.lineTo(x, y + Math.sin(x * 0.05 + i) * 2);
    }
    g.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  return texture;
};

interface GameBoardProps {
  gameState: GameState;
  currentPlayer: 'black' | 'white';
  onPieceSelect: (position: Position) => void;
  onMove: (from: Position, to: Position) => void;
  selectedPiece: Position | null;
  validMoves: Position[];
  movablePieces: Position[];
  boardRotation: number;
}

export const GameBoard = ({ 
  gameState, 
  currentPlayer, 
  onPieceSelect,
  onMove,
  selectedPiece,
  validMoves,
  movablePieces,
  boardRotation
}: GameBoardProps) => {
  const boardRef = useRef<THREE.Group>(null);
  const woodTexture = useMemo(createBoardTexture, []);

  useFrame((_, delta) => {
    if (boardRef.current) {
      const diff = boardRotation - boardRef.current.rotation.y;
      if (Math.abs(diff) > 0.01) {
        boardRef.current.rotation.y += diff * delta * 5;
      }
    }
  });

  const renderSquare = (x: number, z: number, isBlack: boolean) => {
    const isValidMove = validMoves.some(move => move.x === x && move.z === z);
    
    return (
      <mesh
        key={`${x}-${z}`}
        position={[x - 3.5, 0, z - 3.5]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
        onClick={() => {
          if (isValidMove && selectedPiece) {
            onMove(selectedPiece, { x, z });
          } else if (gameState[x]?.[z]?.color === currentPlayer) {
            onPieceSelect({ x, z });
          }
        }}
      >
        <planeGeometry args={[1, 1]} />
        <meshStandardMaterial 
          color={isValidMove ? '#4ade80' : isBlack ? '#4a5568' : '#e2e8f0'}
          map={woodTexture}
          roughness={0.8}
          metalness={0.2}
        />
      </mesh>
    );
  };

  return (
    <group ref={boardRef} rotation={[0, Math.PI,0]}> {/* Rotates board 180° to face the user */}
      {/* Board base */}
      <mesh position={[0, -0.1, 0]} receiveShadow>
        <boxGeometry args={[9, 0.2, 9]} />
        <meshStandardMaterial 
          map={woodTexture}
          color="#805e3b"
          roughness={0.8}
          metalness={0.2}
        />
      </mesh>

      {/* Board squares */}
      <group position={[0, 0.01, 0]}>
        {Array.from({ length: 8 }, (_, i) =>
          Array.from({ length: 8 }, (_, j) => renderSquare(i, j, (i + j) % 2 === 0))
        )}
      </group>

      {/* Pieces */}
      {Object.entries(gameState).map(([x, row]) =>
        Object.entries(row).map(([z, piece]) => (
          <Piece
            key={`${x}-${z}`}
            position={[Number(x) - 3.5, 0.1, Number(z) - 3.5]}
            color={piece.color}
            isKing={piece.isKing}
            isSelected={selectedPiece?.x === Number(x) && selectedPiece?.z === Number(z)}
            canMove={movablePieces.some(m => m.x === Number(x) && m.z === Number(z))}
          />
        ))
      )}
    </group>
  );
};
