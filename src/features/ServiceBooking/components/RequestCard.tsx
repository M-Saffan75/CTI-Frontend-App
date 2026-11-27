import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import Button from '@/components/Button';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';
import { formatDate, formatDateTime } from '@/utils/dateFormat';
import { formatMoney } from '@/utils/money';
import { ServiceRequest } from '../services/serviceBookingApi';
import { requestActions } from '../utils/requestRules';

interface Props {
  request: ServiceRequest;
  role: 'customer' | 'repairman';
  busy: boolean;
  onPay: () => void;
  onCancel: () => void;
  onAccept: () => void;
  onDecline: () => void;
  onChat: () => void;
}

export default function RequestCard({ request, role, busy, onPay, onCancel, onAccept, onDecline, onChat }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const actions = requestActions(request, role);
  const { status, response } = request;
  const other =
    role === 'customer'
      ? request.repairmanId?.repairmanProfile?.shopName || request.repairmanId?.name
      : request.customerId?.name;
  const tone =
    status === 'booked' ? colors.success : ['requested', 'accepting', 'accepted'].includes(status) ? colors.primary : colors.textMuted;
  const day = response?.scheduledDate || request.preferredDate;
  const window = response?.timeWindow || request.timeWindow;

  const info = (text?: string | null, color = colors.textMuted) =>
    text ? <Text style={[styles.meta, { color }]}>{text}</Text> : null;

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View style={styles.row}>
        <Text style={[styles.title, { color: colors.text }]}>{request.service?.title}</Text>
        <View style={[styles.pill, { backgroundColor: tone + '22' }]}>
          <Text style={[styles.pillText, { color: tone }]}>{t(`flow.booking.status.${status}`)}</Text>
        </View>
      </View>
      {info([request.service?.brandId?.name, request.service?.modelId?.name].filter(Boolean).join('  |  '))}
      {info(other, colors.text)}
      {info(`${formatDate(day)}  •  ${t(`flow.booking.window.${window}`)}`, colors.text)}
      {info(
        request.delivery === 'pickup'
          ? `${t('flow.pay.pickup')}: ${request.pickupAddress || ''}`
          : `${t('flow.pay.dropOff')}${response?.dropoffAddress ? `: ${response.dropoffAddress}` : ''}`,
      )}
      {info(request.note ? `${t('flow.booking.note')}: ${request.note}` : '')}
      {info(response?.note ? `${t('flow.booking.repairmanNote')}: ${response.note}` : '')}
      {info(response?.rejectionReason ? `${t('flow.booking.reason')}: ${response.rejectionReason}` : request.closedReason && status !== 'booked' ? request.closedReason : '')}
      {status === 'requested' && request.respondBy
        ? info(t('flow.booking.answerBy', { date: formatDateTime(request.respondBy) }))
        : null}
      {status === 'accepted' && request.payBy ? info(t('flow.booking.payBy', { date: formatDateTime(request.payBy) })) : null}
      <Text style={[styles.price, { color: colors.primary }]}>
        {formatMoney(request.total, request.service?.pricing?.currency)}
      </Text>

      <View style={styles.actions}>
        {actions.pay ? <Button title={t('flow.quote.acceptPay')} size="sm" disabled={busy} onPress={onPay} /> : null}
        {actions.answer ? <Button title={t('flow.booking.accept')} size="sm" disabled={busy} onPress={onAccept} /> : null}
        {actions.answer ? (
          <Button title={t('flow.booking.decline')} size="sm" variant="outline" disabled={busy} onPress={onDecline} />
        ) : null}
        {actions.chat ? <Button title={t('flow.notify.openChat')} size="sm" variant="soft" onPress={onChat} /> : null}
        {actions.cancel ? (
          <Button title={t('flow.booking.cancel')} size="sm" variant="outline" loading={busy} disabled={busy} onPress={onCancel} />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, padding: 14, gap: 6 },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 15 },
  pill: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
  pillText: { fontFamily: fonts.bold, fontSize: 11 },
  meta: { fontFamily: fonts.regular, fontSize: 12 },
  price: { fontFamily: fonts.bold, fontSize: 16 },
  actions: { gap: 8, marginTop: 4 },
});
