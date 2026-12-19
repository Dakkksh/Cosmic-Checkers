import { useEffect } from 'react';
import { setMuted, unlockAudio } from '../sfx';

interface AudioManagerProps {
  muted: boolean;
}

export const AudioManager = ({ muted }: AudioManagerProps) => {
  useEffect(() => {
    // Audio can only start after the first click or tap.
    const unlock = () => unlockAudio();
    window.addEventListener('pointerdown', unlock, { once: true });
    return () => window.removeEventListener('pointerdown', unlock);
  }, []);

  useEffect(() => {
    setMuted(muted);
  }, [muted]);

  return null;
};
