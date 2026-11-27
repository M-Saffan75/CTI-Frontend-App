import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import AlertModal from '@/components/AlertModal';
import Button from '@/components/Button';
import Input from '@/components/Input';
import KeyboardSafeView from '@/components/KeyboardSafeView';
import { ErrorState, LoadingState } from '@/components/states';
import { normalizeApiError } from '@/services/apiError';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';
import { formatMoney } from '@/utils/money';
import { Chips, DayField, Header } from '../components/Parts';
import { CatalogService, Delivery, TimeWindow, createServiceRequest, fetchService } from '../services/serviceBookingApi';
import { TIME_WINDOWS, bookingFormErrors } from '../utils/requestRules';

export default function ServiceDetailScreen({ navigation, route }: any) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const serviceId: string = route.params?.serviceId;

  const [service, setService] = useState<CatalogService | null>(null);
  const [loadError, setLoadError] = useState('');
  const [delivery, setDelivery] = useState<Delivery>('drop-off');
  const [pickupAddress, setPickupAddress] = useState('');
  const [day, setDay] = useState('');
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('morning');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<ReturnType<typeof bookingFormErrors>>({});
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);
  const busy = useRef(false);

  const load = useCallback(async () => {
    setLoadError('');
    try {
      setService(await fetchService(serviceId));
    } catch (e) {
      setLoadError(normalizeApiError(e).message);
    }
  }, [serviceId]);

  useEffect(() => {
    load();
  }, [load]);

  const send = async () => {
    if (busy.current) return;
    const found = bookingFormErrors({ delivery, pickupAddress, day });
    setErrors(found);
    if (Object.keys(found).length) return;
    busy.current = true;
    setSending(true);
    try {
      const message = await createServiceRequest({
        serviceId,
        delivery,
        pickupAddress: delivery === 'pickup' ? pickupAddress.trim() : undefined,
        preferredDate: day,
        timeWindow,
        note: note.trim() || undefined,
      });
      setResult({ ok: true, message });
    } catch (e) {
      setResult({ ok: false, message: normalizeApiError(e).message });
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  const closeResult = () => {
    const sent = result?.ok;
    setResult(null);
    if (sent) navigation.replace('ServiceRequests');
  };

  const card = [styles.card, { backgroundColor: colors.surface, borderColor: colors.border }];

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <Header title={t('flow.booking.serviceTitle')} onBack={() => navigation.goBack()} />
      {!service ? (
        loadError ? <ErrorState fullScreen error={loadError} onRetry={load} /> : <LoadingState />
      ) : (
        <KeyboardSafeView>
          <ScrollView
            contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 24 }]}
            keyboardShouldPersistTaps="handled">
            <View style={card}>
              <Text style={[styles.title, { color: colors.text }]}>{service.title}</Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>
                {[service.brand?.name, service.model?.name, service.city].filter(Boolean).join('  |  ')}
              </Text>
              <Text style={[styles.meta, { color: colors.text }]}>{service.description}</Text>
              <Text style={[styles.meta, { color: colors.textMuted }]}>
                {service.repairman?.repairmanProfile?.shopName || service.repairman?.name}
              </Text>
              <Text style={[styles.price, { color: colors.primary }]}>
                {formatMoney(service.pricing?.total, service.pricing?.currency)}
              </Text>
            </View>

            {service.canBook ? (
              <View style={card}>
                <Text style={[styles.section, { color: colors.text }]}>{t('flow.booking.bookTitle')}</Text>
                <Text style={[styles.meta, { color: colors.textMuted }]}>{t('flow.booking.bookHint')}</Text>
                <Chips
                  options={service.pickupAvailable ? (['drop-off', 'pickup'] as const) : (['drop-off'] as const)}
                  value={delivery}
                  label={option => t(option === 'pickup' ? 'flow.pay.pickup' : 'flow.pay.dropOff')}
                  onChange={setDelivery}
                />
                {delivery === 'pickup' ? (
                  <Input
                    label={t('flow.pay.pickupAddress')}
                    value={pickupAddress}
                    onChangeText={setPickupAddress}
                    error={errors.pickupAddress ? t('flow.booking.addressShort') : ''}
                    maxLength={300}
                  />
                ) : null}
                <DayField value={day} onChange={setDay} error={errors.day ? t(`flow.booking.day.${errors.day}`) : ''} />
                <Chips
                  options={TIME_WINDOWS}
                  value={timeWindow}
                  label={option => t(`flow.booking.window.${option}`)}
                  onChange={setTimeWindow}
                />
                <Input label={t('flow.booking.note')} value={note} onChangeText={setNote} maxLength={500} />
                <Button title={t('flow.booking.send')} onPress={send} loading={sending} />
              </View>
            ) : (
              <Text style={[styles.meta, { color: colors.textMuted }]}>{t('flow.booking.notBookable')}</Text>
            )}
          </ScrollView>
        </KeyboardSafeView>
      )}
      <AlertModal
        visible={Boolean(result)}
        type={result?.ok ? 'success' : 'error'}
        title={t(result?.ok ? 'flow.booking.sent' : 'flow.booking.sendFailed')}
        message={result?.message}
        onClose={closeResult}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: { paddingHorizontal: 20, gap: 14 },
  card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 12 },
  title: { fontFamily: fonts.bold, fontSize: 17 },
  section: { fontFamily: fonts.bold, fontSize: 15 },
  meta: { fontFamily: fonts.regular, fontSize: 13 },
  price: { fontFamily: fonts.bold, fontSize: 18 },
});
