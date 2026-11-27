import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import Button from '@/components/Button';
import Checkbox from '@/components/Checkbox';
import KeyboardSafeView from '@/components/KeyboardSafeView';
import repairmanApi, { CataloguePart } from '@/roles/Repairman/api/repairmanApi';
import { normalizeApiError } from '@/services/apiError';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';
import { formatMoney } from '@/utils/money';
import { partPrice, partsTotal } from '../utils/partsPrice';

const PAGE_SIZE = 20;

interface Props {
  visible: boolean;
  selected: CataloguePart[];
  onDone: (parts: CataloguePart[]) => void;
}

export default function PartsPickerModal({ visible, selected, onDone }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState('');
  const [parts, setParts] = useState<CataloguePart[]>([]);
  const [chosen, setChosen] = useState<CataloguePart[]>(selected);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const page = useRef(1);
  const hasMore = useRef(false);
  const request = useRef(0);

  const load = useCallback(async (query: string, next: number) => {
    const current = ++request.current;
    setLoading(true);
    setError('');
    try {
      const res = await repairmanApi.getCatalogueParts({ search: query.trim() || undefined, page: next, limit: PAGE_SIZE });
      if (current !== request.current) return;
      page.current = next;
      hasMore.current = res.hasMore;
      setParts(prev => (next === 1 ? res.parts : [...prev, ...res.parts]));
    } catch (e) {
      if (current === request.current) setError(normalizeApiError(e).message);
    } finally {
      if (current === request.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (visible) setChosen(selected);
  }, [visible, selected]);

  useEffect(() => {
    if (!visible) return;
    const timer = setTimeout(() => load(search, 1), search ? 400 : 0);
    return () => clearTimeout(timer);
  }, [visible, search, load]);

  const toggle = (part: CataloguePart) =>
    setChosen(prev => (prev.some(p => p._id === part._id) ? prev.filter(p => p._id !== part._id) : [...prev, part]));

  const renderPart = ({ item }: { item: CataloguePart }) => {
    // the server refuses inactive and out of stock parts
    const unavailable = item.isActive === false || !(Number(item.stock) > 0);
    const checked = chosen.some(p => p._id === item._id);
    return (
      <Pressable
        disabled={unavailable && !checked}
        onPress={() => toggle(item)}
        style={[styles.row, { borderBottomColor: colors.border }, unavailable && !checked && styles.dim]}>
        <View pointerEvents="none">
          <Checkbox checked={checked} onChange={() => {}} />
        </View>
        <View style={styles.info}>
          <Text style={[styles.name, { color: colors.text }]}>{item.name}</Text>
          <Text style={[styles.sku, { color: colors.textMuted }]}>
            {unavailable ? t('customer.outOfStock') : item.sku || ''}
          </Text>
        </View>
        <Text style={[styles.price, { color: colors.primary }]}>{formatMoney(partPrice(item))}</Text>
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={() => onDone(selected)}>
      <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => onDone(selected)} />
        <KeyboardSafeView style={styles.end}>
          <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 12 }]}>
            <Text style={[styles.title, { color: colors.text }]}>{t('flow.parts.title')}</Text>
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={t('flow.parts.search')}
              placeholderTextColor={colors.textMuted}
              style={[styles.search, { color: colors.text, backgroundColor: colors.surfaceAlt }]}
            />
            <FlatList
              data={parts}
              keyExtractor={item => item._id}
              renderItem={renderPart}
              style={styles.list}
              keyboardShouldPersistTaps="handled"
              onEndReachedThreshold={0.4}
              onEndReached={() => {
                if (!loading && !error && hasMore.current) load(search, page.current + 1);
              }}
              ListEmptyComponent={
                loading || error ? null : <Text style={[styles.state, { color: colors.textMuted }]}>{t('flow.parts.empty')}</Text>
              }
              ListFooterComponent={
                loading ? (
                  <ActivityIndicator color={colors.primary} style={styles.state} />
                ) : error ? (
                  <Pressable onPress={() => load(search, parts.length ? page.current + 1 : 1)}>
                    <Text style={[styles.state, { color: colors.error }]}>{`${t('flow.parts.loadFailed')} ${t('chat.retry')}`}</Text>
                  </Pressable>
                ) : null
              }
            />
            <Text style={[styles.total, { color: colors.text }]}>
              {`${t('flow.parts.total')}: ${formatMoney(partsTotal(chosen))}`}
            </Text>
            <Button title={t('flow.parts.done', { count: chosen.length })} onPress={() => onDone(chosen)} />
          </View>
        </KeyboardSafeView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1 },
  end: { justifyContent: 'flex-end' },
  sheet: { maxHeight: '85%', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, gap: 12 },
  title: { fontFamily: fonts.bold, fontSize: 16 },
  search: { borderRadius: 10, paddingHorizontal: 14, minHeight: 46, fontFamily: fonts.regular, fontSize: 14 },
  list: { flexShrink: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1 },
  dim: { opacity: 0.5 },
  info: { flex: 1, gap: 2 },
  name: { fontFamily: fonts.bold, fontSize: 13 },
  sku: { fontFamily: fonts.regular, fontSize: 11 },
  price: { fontFamily: fonts.bold, fontSize: 13 },
  state: { textAlign: 'center', paddingVertical: 16, fontFamily: fonts.regular, fontSize: 13 },
  total: { fontFamily: fonts.bold, fontSize: 14 },
});
