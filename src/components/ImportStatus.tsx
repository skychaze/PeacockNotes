import { File } from 'expo-file-system';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { useLanguage } from '../i18n/LanguageContext';
import { useAppColors } from '../theme/useAppColors';
import { importDuration, importProgress } from '../utils/importProgress';
import { AppText } from './AppText';

export type PendingFile = {
  uri: string; name: string; size?: number; index: number; count: number; started: number;
};

// Keep progress ticks local so a large note doesn't re-render on every sample.
export function ImportStatus({ item }: { item: PendingFile }) {
  const { colors } = useAppColors();
  const { t } = useLanguage();
  const [sample, setSample] = useState({ bytes: 0, elapsed: 0, idle: 0 });
  useEffect(() => {
    const target = new File(item.uri);
    let last = 0;
    let changed = item.started;
    const timer = setInterval(() => {
      const now = Date.now();
      try {
        const size = target.size;
        if (size > last) {
          last = size;
          changed = now;
        }
      } catch { /* Provider may still be preparing the file. */ }
      setSample({ bytes: last, elapsed: now - item.started, idle: now - changed });
    }, 500);
    return () => clearInterval(timer);
  }, [item.uri, item.started]);
  const { percent, remaining } = importProgress(sample.bytes, item.size, sample.elapsed, sample.idle);
  const timing = remaining === null
    ? t('editor.elapsed', { time: importDuration(Math.floor(sample.elapsed / 1000)) })
    : t('editor.remaining', { time: importDuration(remaining) });
  const mb = (n: number) => (n / 1e6).toFixed(1);
  return (
    <View style={{ marginHorizontal: 16, padding: 12, gap: 6, borderRadius: 16, backgroundColor: colors.surface }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <ActivityIndicator size="small" color={colors.primary} />
        <AppText variant="bodySmall" numberOfLines={1} ellipsizeMode="middle" style={{ flex: 1 }}>
          {t('editor.importing')} {item.count > 1 ? item.index + '/' + item.count + ' · ' : ''}{item.name}
        </AppText>
        {percent !== null && <AppText variant="caption">{percent}%</AppText>}
      </View>
      {percent !== null && (
        <View style={{ height: 4, borderRadius: 2, backgroundColor: colors.surfaceVariant }}>
          <View style={{ height: 4, borderRadius: 2, width: `${percent}%`, backgroundColor: colors.primary }} />
        </View>
      )}
      <AppText variant="caption" color={colors.textSecondary}>
        {mb(sample.bytes)}{item.size && item.size > 0 ? ' / ' + mb(item.size) : ''} MB · {timing}
      </AppText>
    </View>
  );
}
