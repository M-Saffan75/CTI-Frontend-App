import { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import { EmptyState, ErrorState, LoadingState, PaginationFooter } from '@/components/states';
import usePagedList from '@/roles/Seller/utils/usePagedList';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';
import { formatMoney } from '@/utils/money';
import { Header } from '../components/Parts';
import { CatalogService, fetchServices } from '../services/serviceBookingApi';

// Customer: the repair services repairmen offer, each can be booked
export default function ServiceBrowseScreen({ navigation }: any) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [input, setInput] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => setSearch(input.trim()), 400);
    return () => clearTimeout(timer);
  }, [input]);

  const fetchPage = useCallback((page: number) => fetchServices({ page, search: search || undefined }), [search]);
  const list = usePagedList<CatalogService>(fetchPage, useIsFocused());

  const renderItem = ({ item }: { item: CatalogService }) => {
    const shop = item.repairman?.repairmanProfile?.shopName || item.repairman?.name || '';
    return (
      <Pressable
        onPress={() => navigation.navigate('ServiceDetail', { serviceId: item._id })}
        style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.title, { color: colors.text }]}>{item.title}</Text>
        <Text style={[styles.meta, { color: colors.textMuted }]}>
          {[item.brand?.name, item.model?.name, item.city].filter(Boolean).join('  |  ')}
        </Text>
        <View style={styles.row}>
          <Avatar
            uri={item.repairman?.repairmanProfile?.profilePhoto}
            name={shop}
            style={[styles.avatar, { borderColor: colors.avatarBorder }]}
          />
          <Text style={[styles.shop, { color: colors.text }]} numberOfLines={1}>
            {shop}
          </Text>
          <Text style={[styles.price, { color: colors.primary }]}>
            {formatMoney(item.pricing?.total, item.pricing?.currency)}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header title={t('flow.booking.browseTitle')} onBack={() => navigation.goBack()} />
      <View style={styles.tools}>
        <TextInput
          value={input}
          onChangeText={setInput}
          placeholder={t('flow.booking.search')}
          placeholderTextColor={colors.textMuted}
          style={[styles.search, { color: colors.text, backgroundColor: colors.surfaceAlt }]}
        />
        <Button
          title={t('flow.booking.myRequests')}
          size="sm"
          variant="outline"
          onPress={() => navigation.navigate('ServiceRequests')}
        />
      </View>
      {list.loading ? (
        <LoadingState />
      ) : list.error ? (
        <ErrorState fullScreen error={list.error} onRetry={list.retry} />
      ) : (
        <FlatList
          data={list.items}
          keyExtractor={item => item._id}
          renderItem={renderItem}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
          keyboardShouldPersistTaps="handled"
          onEndReached={list.onEndReached}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl refreshing={list.refreshing} onRefresh={list.onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
          }
          ListEmptyComponent={<EmptyState title={t('flow.booking.noServices')} />}
          ListFooterComponent={<PaginationFooter loading={list.loadingMore} hasMore={list.hasMore} />}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tools: { paddingHorizontal: 20, gap: 10, paddingBottom: 10 },
  search: { borderRadius: 10, paddingHorizontal: 14, minHeight: 46, fontFamily: fonts.regular, fontSize: 14 },
  list: { paddingHorizontal: 20, gap: 12 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 },
  title: { fontFamily: fonts.bold, fontSize: 15 },
  meta: { fontFamily: fonts.regular, fontSize: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  avatar: { width: 30, height: 30, borderRadius: 15, borderWidth: 1 },
  shop: { flex: 1, fontFamily: fonts.regular, fontSize: 13 },
  price: { fontFamily: fonts.bold, fontSize: 15 },
});
