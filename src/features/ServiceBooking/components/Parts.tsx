import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import Icon from '@/components/Icon';
import DatePickerModal, { toDateText } from '@/components/DatePickerModal';
import { arrowLeftBold, calendarBold } from '@/assets/icons';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';
import { formatDate } from '@/utils/dateFormat';
import { useState } from 'react';

export function Header({ title, onBack }: { title: string; onBack: () => void }) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 12 }]}>
      <Pressable onPress={onBack} hitSlop={12}>
        <Icon source={arrowLeftBold} size={20} color={colors.text} />
      </Pressable>
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
    </View>
  );
}

// A row of selectable pills
export function Chips<T extends string>({
  options,
  value,
  label,
  onChange,
}: {
  options: readonly T[];
  value: NoInfer<T>;
  label: (option: NoInfer<T>) => string;
  onChange: (option: NoInfer<T>) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={styles.chips}>
      {options.map(option => {
        const on = option === value;
        return (
          <Pressable
            key={option}
            onPress={() => onChange(option)}
            style={[
              styles.chip,
              { backgroundColor: on ? colors.primary : colors.surfaceAlt, borderColor: on ? colors.primary : colors.border },
            ]}>
            <Text style={[styles.chipText, { color: on ? colors.onPrimary : colors.text }]}>{label(option)}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

// Pick a day from today on
export function DayField({ value, onChange, error }: { value: string; onChange: (day: string) => void; error?: string }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  return (
    <View>
      <Pressable
        onPress={() => setOpen(true)}
        style={[styles.day, { backgroundColor: colors.surfaceAlt, borderColor: error ? colors.error : colors.border }]}>
        <Text style={[styles.dayText, { color: value ? colors.text : colors.textMuted }]}>
          {value ? formatDate(`${value}T12:00:00Z`) : t('flow.booking.chooseDay')}
        </Text>
        <Icon source={calendarBold} size={16} color={colors.textMuted} />
      </Pressable>
      {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}
      <DatePickerModal
        visible={open}
        title={t('flow.booking.chooseDay')}
        value={value}
        minDate={toDateText(new Date())}
        onSelect={day => {
          onChange(day);
          setOpen(false);
        }}
        onClose={() => setOpen(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingBottom: 12 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 18 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  chipText: { fontFamily: fonts.bold, fontSize: 12 },
  day: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, minHeight: 48 },
  dayText: { flex: 1, fontFamily: fonts.regular, fontSize: 14 },
  error: { fontFamily: fonts.regular, fontSize: 12, marginTop: 4 },
});
