import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import Button from '@/components/Button';
import Input from '@/components/Input';
import KeyboardSafeView from '@/components/KeyboardSafeView';
import { normalizeApiError } from '@/services/apiError';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';
import { ServiceRequest, TimeWindow, acceptServiceRequest, rejectServiceRequest } from '../services/serviceBookingApi';
import { TIME_WINDOWS, answerErrors, dayProblem } from '../utils/requestRules';
import { Chips, DayField } from './Parts';

interface Props {
  // null = closed
  answer: { request: ServiceRequest; type: 'accept' | 'reject' } | null;
  onClose: () => void;
  onDone: (message: string) => void;
}

// Repairman: accept (confirm the time, pickup charge or drop-off address) or decline with a reason
export default function AnswerModal({ answer, onClose, onDone }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [day, setDay] = useState('');
  const [timeWindow, setTimeWindow] = useState<TimeWindow>('morning');
  const [pickupCharge, setPickupCharge] = useState('');
  const [dropoffAddress, setDropoffAddress] = useState('');
  const [note, setNote] = useState('');
  const [reason, setReason] = useState('');
  const [errors, setErrors] = useState<ReturnType<typeof answerErrors> & { reason?: string }>({});
  const [failed, setFailed] = useState('');
  const [sending, setSending] = useState(false);
  const busy = useRef(false);

  // while the sheet slides away the parent has already cleared it: keep showing the last one
  const shown = useRef(answer);
  if (answer) shown.current = answer;
  const request = shown.current?.request;
  const accepting = shown.current?.type === 'accept';

  useEffect(() => {
    if (!answer) return;
    const preferred = String(answer.request.preferredDate || '').slice(0, 10);
    // a preferred day that has passed must be replaced
    setDay(dayProblem(preferred) ? '' : preferred);
    setTimeWindow(answer.request.timeWindow);
    setPickupCharge('');
    setDropoffAddress('');
    setNote('');
    setReason('');
    setErrors({});
    setFailed('');
  }, [answer]);

  const submit = async () => {
    if (busy.current || !request) return;
    const found = accepting
      ? answerErrors({ delivery: request.delivery, day, pickupCharge, dropoffAddress })
      : reason.trim().length < 3
      ? { reason: t('flow.booking.reasonShort') }
      : {};
    setErrors(found);
    if (Object.keys(found).length) return;
    busy.current = true;
    setSending(true);
    setFailed('');
    try {
      const message = accepting
        ? await acceptServiceRequest(request._id, {
            scheduledDate: day,
            timeWindow,
            ...(request.delivery === 'pickup'
              ? { pickupCharge: Number(pickupCharge.replace(',', '.')) }
              : { dropoffAddress: dropoffAddress.trim() }),
            note: note.trim() || undefined,
          })
        : await rejectServiceRequest(request._id, reason.trim());
      onDone(message);
    } catch (e) {
      setFailed(normalizeApiError(e).message);
    } finally {
      busy.current = false;
      setSending(false);
    }
  };

  return (
    <Modal visible={Boolean(answer)} transparent animationType="slide" onRequestClose={sending ? undefined : onClose}>
      <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={sending ? undefined : onClose} />
        <KeyboardSafeView style={styles.end}>
          <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 12 }]}>
            <Text style={[styles.title, { color: colors.text }]}>
              {t(accepting ? 'flow.booking.acceptTitle' : 'flow.booking.declineTitle')}
            </Text>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
              {accepting ? (
                <>
                  <DayField value={day} onChange={setDay} error={errors.day ? t(`flow.booking.day.${errors.day}`) : ''} />
                  <Chips
                    options={TIME_WINDOWS}
                    value={timeWindow}
                    label={option => t(`flow.booking.window.${option}`)}
                    onChange={setTimeWindow}
                  />
                  {request?.delivery === 'pickup' ? (
                    <Input
                      label={t('flow.booking.pickupCharge')}
                      value={pickupCharge}
                      onChangeText={setPickupCharge}
                      keyboardType="decimal-pad"
                      error={errors.pickupCharge ? t('flow.booking.chargeInvalid') : ''}
                    />
                  ) : (
                    <Input
                      label={t('flow.booking.dropoffAddress')}
                      value={dropoffAddress}
                      onChangeText={setDropoffAddress}
                      maxLength={300}
                      error={errors.dropoffAddress ? t('flow.booking.addressShort') : ''}
                    />
                  )}
                  <Input label={t('flow.booking.note')} value={note} onChangeText={setNote} maxLength={500} />
                  <Text style={[styles.hint, { color: colors.textMuted }]}>{t('flow.booking.acceptHint')}</Text>
                </>
              ) : (
                <Input
                  label={t('flow.booking.reason')}
                  value={reason}
                  onChangeText={setReason}
                  maxLength={300}
                  error={errors.reason || ''}
                />
              )}
              {failed ? <Text style={[styles.hint, { color: colors.error }]}>{failed}</Text> : null}
            </ScrollView>
            <Button title={t(accepting ? 'flow.booking.accept' : 'flow.booking.decline')} onPress={submit} loading={sending} />
            <Button title={t('common.cancel')} variant="soft" onPress={onClose} disabled={sending} />
          </View>
        </KeyboardSafeView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1 },
  end: { justifyContent: 'flex-end' },
  sheet: { maxHeight: '90%', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 16 },
  scroll: { flexShrink: 1 },
  body: { gap: 12, paddingBottom: 4 },
  hint: { fontFamily: fonts.regular, fontSize: 12 },
});
