import Animated, { useAnimatedKeyboard, useAnimatedStyle } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getKeyboardOffset } from '../utils/keyboardLayout';

// The list padding already accounts for the safe area and floating controls.
export const KeyboardSpacer = () => {
  const keyboard = useAnimatedKeyboard();
  const { bottom } = useSafeAreaInsets();
  const style = useAnimatedStyle(() => ({
    height: getKeyboardOffset(keyboard.height.value, bottom),
  }), [bottom]);
  return <Animated.View style={style} />;
};
