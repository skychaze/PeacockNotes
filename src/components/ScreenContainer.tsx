import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { readingWidth } from '../utils/windowLayout';
import { Atmosphere } from './Atmosphere';

export const ScreenContainer = ({ children, maxWidth = readingWidth }: PropsWithChildren<{ maxWidth?: number }>) => {
  const insets = useSafeAreaInsets();

  return (
    <View style={{ flex: 1, paddingBottom: Math.max(insets.bottom, 8) }}>
      <Atmosphere />
      <View style={{ flex: 1, marginLeft: insets.left, marginRight: insets.right }}>
        <View style={{ flex: 1, width: '100%', maxWidth, alignSelf: 'center' }}>
          {children}
        </View>
      </View>
    </View>
  );
};
