import { useCallback } from 'react';
import { useAppData } from '@/context/AppDataContext';
import { playSound } from '@/lib/sound';
import type { Sound } from '@/lib/sound';

/** 설정에서 효과음을 켰을 때만 소리를 낸다 */
export function useSound() {
  const { settings } = useAppData();
  return useCallback(
    (sound: Sound) => {
      if (settings.soundEnabled) playSound(sound);
    },
    [settings.soundEnabled],
  );
}
