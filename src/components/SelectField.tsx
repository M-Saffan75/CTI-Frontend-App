import { useMemo, useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import Icon from '@/components/Icon';
import { chevronDownBold, closeIcon } from '@/assets/icons';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';

export type SelectOption = { value: string; label: string };

type Props = {
  label?: string;
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
  style?: any;
};

// A field that opens a searchable list, for choosing instead of typing
export default function SelectField({
  label,
  value,
  options,
  onChange,
  placeholder = '',
  disabled = false,
  style,
}: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');

  const selected = options.find(o => o.value === value);
  const shown = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('tr');
    return q ? options.filter(o => o.label.toLocaleLowerCase('tr').includes(q)) : options;
  }, [options, query]);

  const close = () => {
    setOpen(false);
    setQuery('');
  };

  return (
    <View style={style}>
      {label ? <Text style={[styles.label, { color: colors.text }]}>{label}</Text> : null}
      <Pressable
        disabled={disabled}
        onPress={() => setOpen(true)}
        style={[styles.field, { backgroundColor: colors.inputBg, opacity: disabled ? 0.5 : 1 }]}>
        <Text
          numberOfLines={1}
          style={[styles.value, { color: selected ? colors.text : colors.textMuted }]}>
          {selected ? selected.label : placeholder}
        </Text>
        <Icon source={chevronDownBold} size={18} color={colors.textMuted} />
      </Pressable>

      <Modal visible={open} animationType="slide" transparent onRequestClose={close}>
        <View style={styles.backdrop}>
          <View
            style={[
              styles.sheet,
              { backgroundColor: colors.background, paddingBottom: insets.bottom + 12 },
            ]}>
            <View style={styles.sheetHead}>
              <Text style={[styles.sheetTitle, { color: colors.text }]}>{label || placeholder}</Text>
              <Pressable onPress={close} hitSlop={10}>
                <Icon source={closeIcon} size={20} color={colors.text} />
              </Pressable>
            </View>
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('common.search')}
              placeholderTextColor={colors.textMuted}
              style={[styles.search, { backgroundColor: colors.inputBg, color: colors.text }]}
            />
            <FlatList
              data={shown}
              keyExtractor={o => o.value}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <Text style={[styles.empty, { color: colors.textMuted }]}>{t('common.noDataFound')}</Text>
              }
              renderItem={({ item }) => {
                const active = item.value === value;
                return (
                  <Pressable
                    onPress={() => {
                      onChange(item.value);
                      close();
                    }}
                    style={[styles.row, { borderBottomColor: colors.border }]}>
                    <Text
                      style={[
                        styles.rowText,
                        { color: active ? colors.primary : colors.text, fontFamily: active ? fonts.bold : fonts.regular },
                      ]}>
                      {item.label}
                    </Text>
                  </Pressable>
                );
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  label: { fontFamily: fonts.bold, fontSize: 14, marginBottom: 8 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    height: 56,
    borderRadius: 10,
    paddingHorizontal: 18,
  },
  value: { flex: 1, fontFamily: fonts.regular, fontSize: 15 },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: {
    maxHeight: '75%',
    minHeight: '45%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 18,
  },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 16 },
  search: { height: 46, borderRadius: 10, paddingHorizontal: 14, fontFamily: fonts.regular, fontSize: 15, marginBottom: 6 },
  row: { paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  rowText: { fontSize: 15 },
  empty: { textAlign: 'center', fontFamily: fonts.regular, marginTop: 24 },
});
