import type { PropsWithChildren } from 'react';
import { View } from 'react-native';
import { AppText } from './AppText';
import { PressableScale } from './PressableScale';
import { useAppColors } from '../theme/useAppColors';
import { ui } from '../theme/ui';

type PrimaryButtonProps = PropsWithChildren<{
  onPress: () => void;
  disabled?: boolean;
}>;

export const PrimaryButton = ({
  onPress,
  disabled = false,
  children,
}: PrimaryButtonProps) => {
  const { colors } = useAppColors();

  return (
    <PressableScale
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      style={{
        borderRadius: 14,
        overflow: 'hidden',
        backgroundColor: disabled ? colors.surfaceVariant : colors.primary,
      }}
    >
      <View
        style={{
          minHeight: 48,
          alignItems: 'center',
          justifyContent: 'center',
          paddingHorizontal: ui.space.lg,
        }}
      >
        <AppText
          variant="headline"
          color={disabled ? colors.textSecondary : colors.onPrimary}
          numberOfLines={2}
          style={{ textAlign: 'center' }}
        >
          {children}
        </AppText>
      </View>
    </PressableScale>
  );
};
