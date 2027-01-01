import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet } from 'react-native';
import { useAppColors } from '../theme/useAppColors';

export const Atmosphere = () => {
  const { colors } = useAppColors();
  return (
    <LinearGradient
      pointerEvents="none"
      colors={[colors.atmosphere[1], colors.background]}
      start={{ x: 1, y: 0 }}
      end={{ x: 0.62, y: 0.32 }}
      style={StyleSheet.absoluteFill}
    />
  );
};
