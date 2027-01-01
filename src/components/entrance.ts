import { useCallback } from 'react';
import { FadeInDown } from 'react-native-reanimated';
import { useQuality } from '../theme/quality';

export const useEntrance = () => {
  const { motionEnabled } = useQuality();

  return useCallback(
    (index: number) =>
      motionEnabled && index < 6 ? FadeInDown.duration(200).delay(index * 24) : undefined,
    [motionEnabled]
  );
};
