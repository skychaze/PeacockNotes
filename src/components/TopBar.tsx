import type { PropsWithChildren, ReactNode } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { IconButton } from './IconButton';
import { useLanguage } from '../i18n/LanguageContext';
import { ui } from '../theme/ui';

export const TOP_BAR_HEIGHT = 56;

type TopBarProps = PropsWithChildren<{
  onBack?: () => void;
  leading?: ReactNode;
}>;

export const TopBar = ({ onBack, leading, children }: TopBarProps) => {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();

  return (
    <View
      pointerEvents="box-none"
      style={{
        position: 'absolute',
        top: insets.top + ui.space.sm,
        left: ui.space.lg,
        right: ui.space.lg,
        zIndex: 10,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: ui.space.sm }}>
        {onBack ? (
          <IconButton
            icon="arrow-left"
            onPress={onBack}
            accessibilityLabel={t('common.back')}
          />
        ) : null}
        {leading}
      </View>

      <View style={{ flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: ui.space.sm }}>
        {children}
      </View>
    </View>
  );
};
