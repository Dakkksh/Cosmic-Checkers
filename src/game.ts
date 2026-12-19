import { GameState, Piece, Position } from './types';

export type Color = 'black' | 'white';

export interface Move {
  from: Position;
  to: Position;
  captured?: Position;
}

const inBounds = (x: number, z: number) => x >= 0 && x < 8 && z >= 0 && z < 8;

export const opponent = (color: Color): Color => (color === 'black' ? 'white' : 'black');

export const createInitialState = (): GameState => {
  const state: GameState = {};
  const put = (x: number, z: number, color: Color) => {
    if (!state[x]) state[x] = {};
    state[x][z] = { color, isKing: false };
  };
  for (let x = 0; x < 8; x++) {
    for (let z = 0; z < 8; z++) {
      if ((x + z) % 2 !== 1) continue;
      if (x <= 2) put(x, z, 'black');
      else if (x >= 5) put(x, z, 'white');
    }
  }
  return state;
};

const cloneState = (state: GameState): GameState => {
  const copy: GameState = {};
  Object.entries(state).forEach(([x, row]) => {
    copy[Number(x)] = {};
    Object.entries(row).forEach(([z, piece]) => {
      copy[Number(x)][Number(z)] = { ...piece };
    });
  });
  return copy;
};

const forwardDirs = (piece: Piece): number[] =>
  piece.isKing ? [-1, 1] : piece.color === 'black' ? [1] : [-1];

export const getCaptureMoves = (state: GameState, pos: Position): Move[] => {
  const piece = state[pos.x]?.[pos.z];
  if (!piece) return [];
  const moves: Move[] = [];
  forwardDirs(piece).forEach(dx => {
    [-1, 1].forEach(dz => {
      const midX = pos.x + dx;
      const midZ = pos.z + dz;
      const endX = pos.x + dx * 2;
      const endZ = pos.z + dz * 2;
      const mid = state[midX]?.[midZ];
      if (inBounds(endX, endZ) && mid && mid.color !== piece.color && !state[endX]?.[endZ]) {
        moves.push({ from: pos, to: { x: endX, z: endZ }, captured: { x: midX, z: midZ } });
      }
    });
  });
  return moves;
};

export const getSimpleMoves = (state: GameState, pos: Position): Move[] => {
  const piece = state[pos.x]?.[pos.z];
  if (!piece) return [];
  const moves: Move[] = [];
  forwardDirs(piece).forEach(dx => {
    [-1, 1].forEach(dz => {
      const nx = pos.x + dx;
      const nz = pos.z + dz;
      if (inBounds(nx, nz) && !state[nx]?.[nz]) {
        moves.push({ from: pos, to: { x: nx, z: nz } });
      }
    });
  });
  return moves;
};

/**
 * All legal moves for a player.
 * - Captures are mandatory: if any capture exists, only captures are returned.
 * - While a multi-jump is in progress (`chain`), only that piece may move, and only by capturing.
 */
export const getLegalMoves = (state: GameState, color: Color, chain: Position | null = null): Move[] => {
  if (chain) return getCaptureMoves(state, chain);

  const captures: Move[] = [];
  const simples: Move[] = [];
  Object.entries(state).forEach(([x, row]) => {
    Object.entries(row).forEach(([z, piece]) => {
      if (piece.color !== color) return;
      const pos = { x: Number(x), z: Number(z) };
      captures.push(...getCaptureMoves(state, pos));
      simples.push(...getSimpleMoves(state, pos));
    });
  });
  return captures.length > 0 ? captures : simples;
};

export interface MoveResult {
  state: GameState;
  wasCapture: boolean;
  crowned: boolean;
  /** The same player must keep jumping with this piece. */
  continueFrom: Position | null;
}

export const applyMove = (state: GameState, move: Move): MoveResult => {
  const next = cloneState(state);
  const piece = next[move.from.x][move.from.z];

  delete next[move.from.x][move.from.z];
  if (Object.keys(next[move.from.x]).length === 0) delete next[move.from.x];

  const reachesKingRow = piece.color === 'black' ? move.to.x === 7 : move.to.x === 0;
  const crowned = !piece.isKing && reachesKingRow;

  if (!next[move.to.x]) next[move.to.x] = {};
  next[move.to.x][move.to.z] = { ...piece, isKing: piece.isKing || reachesKingRow };

  const wasCapture = !!move.captured;
  if (move.captured) {
    delete next[move.captured.x][move.captured.z];
    if (Object.keys(next[move.captured.x]).length === 0) delete next[move.captured.x];
  }

  // A piece that just got crowned ends its turn; otherwise it keeps jumping if it can.
  const continueFrom =
    wasCapture && !crowned && getCaptureMoves(next, move.to).length > 0 ? move.to : null;

  return { state: next, wasCapture, crowned, continueFrom };
};

export const countPieces = (state: GameState) => {
  const counts = { black: 0, white: 0, blackKings: 0, whiteKings: 0 };
  Object.values(state).forEach(row =>
    Object.values(row).forEach(piece => {
      counts[piece.color]++;
      if (piece.isKing) counts[piece.color === 'black' ? 'blackKings' : 'whiteKings']++;
    })
  );
  return counts;
};
