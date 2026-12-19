# 🌌 Cosmic Checkers

A 3D, space-themed checkers game that runs right in your browser. Two players take turns on a board floating in a starfield, and the board spins around after every move so each player gets their own view.

🎮 **[Play it live](https://cosmiccheckerscosmmiccheckers.vercel.app/)**

![Cosmic Checkers screenshot](./screenshot.png)

## Features

- **3D board and pieces** rendered with Three.js via React Three Fiber
- **Local two-player mode** (Black vs White, taking turns on the same device)
- **Move highlighting**: select a piece and its legal moves light up green
- **Full checkers rules**: mandatory captures, multi-jump chains, and king promotion
- **Win detection** with a game-over screen and a Play again button
- **Auto-rotating board** that flips 180° after each turn
- **Orbit camera**: drag to rotate and scroll to zoom
- **Live stats panel** showing whose turn it is, pieces remaining, and kings per side
- **Animated starfield** with twinkling and shooting stars
- **Sound effects and ambient music**, generated in code with the Web Audio API (no audio files), with a mute toggle
- **Reset button** to start a new game any time

## How to Play

1. Black moves first. Click one of your pieces to select it.
2. Click a highlighted green square to move there.
3. Pieces move diagonally forward onto empty squares.
4. Jump over an adjacent opponent piece into the empty square behind it to capture it. **Captures are mandatory**, and if the same piece can jump again, you must keep jumping.
5. Reach the opposite end of the board to become a king 👑. Kings can move and capture both forward and backward. Becoming a king ends your turn.
6. You win by capturing all enemy pieces or leaving your opponent with no legal moves.
7. Use the buttons in the top-right to mute the sound or restart the game.

## Tech Stack

| | |
|---|---|
| Framework | [React 18](https://react.dev) + [TypeScript](https://www.typescriptlang.org) |
| Build tool | [Vite](https://vitejs.dev) |
| 3D graphics | [Three.js](https://threejs.org), [@react-three/fiber](https://github.com/pmndrs/react-three-fiber), [@react-three/drei](https://github.com/pmndrs/drei) |
| Styling | [Tailwind CSS](https://tailwindcss.com) |
| Audio | Web Audio API (sounds generated in code) |
| Icons | [Lucide React](https://lucide.dev) |
| Hosting | [Vercel](https://vercel.com) |

## Run Locally

Requires [Node.js](https://nodejs.org) 18 or newer.

```bash
git clone https://github.com/Dakkksh/Cosmic-Checkers.git
cd Cosmic-Checkers
npm install
npm run dev
```

Then open the local URL Vite prints (usually http://localhost:5173).

Other scripts:

```bash
npm run build     # production build
npm run preview   # preview the production build
npm run lint      # run ESLint
```

## Project Structure

```
src/
├── App.tsx                  # Game flow, camera, UI overlay
├── game.ts                  # Rules engine: legal moves, captures, multi-jumps, kings
├── sfx.ts                   # Generated sound effects and ambient music
├── types.ts                 # Position, Piece, GameState types
├── components/
│   ├── GameBoard.tsx        # 3D board, squares, click handling, rotation
│   ├── Piece.tsx            # 3D checker piece (regular and king)
│   ├── Stars.tsx            # Animated starfield background
│   └── AudioManager.tsx     # Audio unlock and mute handling
```

## Roadmap

- [ ] Play against a computer opponent
- [ ] Online multiplayer
- [ ] Move history and undo

## Author

Made by [Daksh](https://github.com/Dakkksh)
