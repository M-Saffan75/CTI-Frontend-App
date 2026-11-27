import { StyleSheet, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import Button from '@/components/Button';
import { upper } from '@/i18n/locale';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';
import { formatDateTime } from '@/utils/dateFormat';
import { formatMoney } from '@/utils/money';
import { quotePrice, quoteState } from '../utils/chatRules';

interface Props {
  quotationData: any;
  // only the customer gets these
  onAccept?: (quotationId: string) => void;
  onDecline?: (quotationId: string) => void;
  isResponding?: boolean;
}

export default function QuotationCard({ quotationData, onAccept, onDecline, isResponding }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const { status, open } = quoteState(quotationData);
  const price = quotePrice(quotationData);
  const quotationId = String(quotationData.quotationId || quotationData._id || '');
  const statusColor =
    status === 'accepted' ? colors.success : status === 'rejected' ? colors.error : open ? colors.primary : colors.textMuted;

  const row = (label: string, value: string, strong = false) => (
    <View style={styles.row}>
      <Text style={[styles.label, { color: colors.textMuted }]}>{label}</Text>
      <Text style={[strong ? styles.price : styles.value, { color: strong ? colors.primary : colors.text }]}>{value}</Text>
    </View>
  );

  return (
    <View style={[styles.card, { backgroundColor: colors.surfaceAlt, borderColor: colors.border }]}>
      <View style={styles.row}>
        <Text style={[styles.title, { color: colors.text }]}>{t('chat.serviceQuotation')}</Text>
        <View style={[styles.badge, { backgroundColor: statusColor + '20' }]}>
          <Text style={[styles.badgeText, { color: statusColor }]}>
            {upper(t([`chat.quoteStatus.${status}`, `flow.quote.status.${status}`], { defaultValue: status }))}
          </Text>
        </View>
      </View>
      <Text style={[styles.desc, { color: colors.textMuted }]}>
        {quotationData.repairmanNotes ||
          quotationData.serviceDetails?.description ||
          quotationData.description ||
          t('chat.repairEstimate')}
      </Text>
      <View style={[styles.divider, { backgroundColor: colors.border }]} />
      {row(
        t('chat.estimatedTime'),
        quotationData.serviceDetails?.estimatedDuration || quotationData.estimatedDuration || t('chat.defaultDuration'),
      )}
      {price.parts > 0 ? row(t('flow.quote.service'), formatMoney(price.service, price.currency)) : null}
      {price.parts > 0 ? row(t('flow.quote.parts'), formatMoney(price.parts, price.currency)) : null}
      {price.pickup > 0 ? row(t('flow.quote.pickup'), formatMoney(price.pickup, price.currency)) : null}
      {row(`${t('customer.totalAmount')}:`, formatMoney(price.total, price.currency), true)}
      {open && quotationData.validUntil ? (
        <Text style={[styles.desc, { color: colors.textMuted }]}>
          {t('flow.quote.validUntil', { date: formatDateTime(quotationData.validUntil) })}
        </Text>
      ) : null}

      {open && onAccept && onDecline && quotationId ? (
        <View style={styles.actions}>
          <Button
            title={t('flow.quote.acceptPay')}
            size="sm"
            variant="primary"
            disabled={isResponding}
            onPress={() => onAccept(quotationId)}
            style={styles.action}
          />
          <Button
            title={t('chat.decline')}
            size="sm"
            variant="outline"
            loading={isResponding}
            disabled={isResponding}
            onPress={() => onDecline(quotationId)}
            style={styles.action}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 12, borderWidth: 1, padding: 12, gap: 8, minWidth: 230 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  title: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 13 },
  badge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  badgeText: { fontFamily: fonts.bold, fontSize: 10 },
  desc: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17 },
  divider: { height: 1, width: '100%' },
  label: { flexShrink: 1, fontFamily: fonts.regular, fontSize: 12 },
  value: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 12 },
  price: { fontFamily: fonts.bold, fontSize: 14 },
  actions: { gap: 8, marginTop: 4 },
  action: { alignSelf: 'stretch' },
});
