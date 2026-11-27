import { useCallback, useRef, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import AlertModal from '@/components/AlertModal';
import ConfirmModal from '@/components/ConfirmModal';
import { EmptyState, ErrorState, LoadingState, PaginationFooter } from '@/components/states';
import usePagedList from '@/roles/Seller/utils/usePagedList';
import { normalizeApiError } from '@/services/apiError';
import { useTheme } from '@/theme/ThemeContext';
import AnswerModal from '../components/AnswerModal';
import { Chips, Header } from '../components/Parts';
import RequestCard from '../components/RequestCard';
import { RequestGroup, ServiceRequest, cancelServiceRequest, fetchRequests } from '../services/serviceBookingApi';

type Role = 'customer' | 'repairman';
type Stats = Partial<Record<RequestGroup, number>>;

const GROUPS: Record<Role, RequestGroup[]> = {
  customer: ['open', 'booked', 'closed'],
  repairman: ['new', 'accepted', 'booked', 'closed'],
};

// Booking requests: the customer's own, or the ones waiting for this repairman
export default function ServiceRequestsScreen({ navigation, role }: { navigation: any; role: Role }) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [group, setGroup] = useState<RequestGroup>(GROUPS[role][0]);
  const [cancelling, setCancelling] = useState<ServiceRequest | null>(null);
  const [busyId, setBusyId] = useState('');
  const [answer, setAnswer] = useState<{ request: ServiceRequest; type: 'accept' | 'reject' } | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const busy = useRef(false);

  const fetchPage = useCallback((page: number) => fetchRequests(role, { page, status: group }), [role, group]);
  // reloads when the screen is shown again, also right after paying
  const isFocused = useIsFocused();
  const wasAway = useRef(false);
  const needsRefresh = useCallback(() => {
    const value = wasAway.current;
    wasAway.current = false;
    return value;
  }, []);
  if (!isFocused) wasAway.current = true;
  const list = usePagedList<ServiceRequest, Stats>(fetchPage, isFocused, true, needsRefresh);

  const finish = (ok: boolean, message: string) => {
    setNotice({ ok, message });
    list.silentReload();
  };

  const cancel = async () => {
    const target = cancelling;
    setCancelling(null);
    if (!target || busy.current) return;
    busy.current = true;
    setBusyId(target._id);
    try {
      finish(true, await cancelServiceRequest(target._id));
    } catch (e) {
      finish(false, normalizeApiError(e).message);
    } finally {
      busy.current = false;
      setBusyId('');
    }
  };

  const openChat = (request: ServiceRequest) => {
    const other = role === 'customer' ? request.repairmanId : request.customerId;
    navigation.navigate('ChatDetail', {
      chatId: String(request.chatId),
      participantId: other?._id,
      participantName:
        role === 'customer'
          ? request.repairmanId?.repairmanProfile?.shopName || request.repairmanId?.name
          : request.customerId?.name,
    });
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header
        title={t(role === 'customer' ? 'flow.booking.myRequests' : 'flow.booking.incoming')}
        onBack={() => navigation.goBack()}
      />
      <View style={styles.tabs}>
        <Chips
          options={GROUPS[role]}
          value={group}
          label={option => {
            const count = list.extra?.[option];
            return `${t(`flow.booking.group.${option}`)}${count ? ` (${count})` : ''}`;
          }}
          onChange={setGroup}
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
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 24 }]}
          onEndReached={list.onEndReached}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl refreshing={list.refreshing} onRefresh={list.onRefresh} colors={[colors.primary]} tintColor={colors.primary} />
          }
          ListEmptyComponent={<EmptyState title={t('flow.booking.noRequests')} />}
          ListFooterComponent={<PaginationFooter loading={list.loadingMore} hasMore={list.hasMore} />}
          renderItem={({ item }) => (
            <RequestCard
              request={item}
              role={role}
              busy={busyId === item._id}
              onPay={() => navigation.navigate('RepairCheckout', { quotationId: String(item.quotationId) })}
              onCancel={() => setCancelling(item)}
              onAccept={() => setAnswer({ request: item, type: 'accept' })}
              onDecline={() => setAnswer({ request: item, type: 'reject' })}
              onChat={() => openChat(item)}
            />
          )}
        />
      )}

      <ConfirmModal
        visible={Boolean(cancelling)}
        title={t('flow.booking.cancelTitle')}
        message={t('flow.booking.cancelBody')}
        confirmText={t('flow.booking.cancel')}
        cancelText={t('flow.booking.keep')}
        danger
        onConfirm={cancel}
        onCancel={() => setCancelling(null)}
      />
      <AnswerModal
        answer={answer}
        onClose={() => {
          setAnswer(null);
          list.silentReload();
        }}
        onDone={message => {
          setAnswer(null);
          finish(true, message);
        }}
      />
      <AlertModal
        visible={Boolean(notice)}
        type={notice?.ok ? 'success' : 'error'}
        title={t(notice?.ok ? 'flow.booking.done' : 'flow.booking.failed')}
        message={notice?.message}
        onClose={() => setNotice(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  tabs: { paddingHorizontal: 20, paddingBottom: 12 },
  list: { paddingHorizontal: 20, gap: 12 },
});
