import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import AlertModal from '@/components/AlertModal';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import Input from '@/components/Input';
import KeyboardSafeView from '@/components/KeyboardSafeView';
import ErrorState from '@/components/states/ErrorState';
import LoadingState from '@/components/states/LoadingState';
import { arrowLeftBold, checkCircleBold, exclamationCircleBold, infoCircleBold, shieldBold } from '@/assets/icons';
import AuthService from '@/services/authService';
import { normalizeApiError } from '@/services/apiError';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';
import { formatMoney } from '@/utils/money';
import { nationalDigits, toTurkishMobile } from '@/utils/turkey';
import { markJobsChanged } from '../../Jobs/utils/jobLive';
import PaymentWebModal from '../components/PaymentWebModal';
import { BuyerDetails, PayTarget, PaymentData, getPaymentData, initCheckout } from '../services/paymentApi';
import { FormErrors, Outcome, PageResult, RepairMethod, checkBuyer, methodsFor, outcomeOf, pageResult, priceOf } from '../utils/paymentRules';

const METHOD_LABEL = { 'drop-off': 'flow.pay.dropOff', pickup: 'flow.pay.pickup', 'home-service': 'flow.pay.home' } as const;
const FIELDS: (keyof BuyerDetails)[] = ['firstName', 'lastName', 'email', 'phone', 'address', 'city'];

function startDetails(): BuyerDetails {
  const user = AuthService.getCachedUser();
  const [firstName = '', ...rest] = String(user?.name || '').trim().split(/\s+/);
  return {
    firstName,
    lastName: rest.join(' '),
    email: user?.email || '',
    // a saved number that is not a Turkish mobile is left empty, never cut into a wrong one
    phone: nationalDigits(toTurkishMobile(user?.phone || '') || ''),
    address: typeof user?.address === 'string' ? user.address : '',
    city: typeof user?.city === 'string' ? user.city : '',
  };
}

// Route params: { jobId, offerId } for an offer, { quotationId } for a chat quotation
export default function RepairCheckoutScreen({ navigation, route }: any) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { jobId, offerId, quotationId } = route.params || {};

  const [data, setData] = useState<PaymentData | null>(null);
  const [loadError, setLoadError] = useState('');
  const [details, setDetails] = useState<BuyerDetails>(startDetails);
  const [method, setMethod] = useState<RepairMethod>('drop-off');
  const [pickupAddress, setPickupAddress] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [paying, setPaying] = useState(false);
  const [pageUrl, setPageUrl] = useState('');
  const [checking, setChecking] = useState(false);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [alert, setAlert] = useState('');
  const busy = useRef(false);
  const lastPage = useRef<PageResult | null>(null);

  const target = useCallback(
    (): PayTarget => (quotationId ? { quotationId } : { jobId, offerId }),
    [jobId, offerId, quotationId],
  );

  const load = useCallback(async () => {
    setLoadError('');
    try {
      const next = await getPaymentData(target());
      setData(next);
      setMethod(current => (methodsFor(next).includes(current) ? current : methodsFor(next)[0]));
      const agreed = next.quotation?.serviceDetails?.pickupLocation?.address;
      if (agreed) setPickupAddress(current => current || String(agreed));
      if (next.bookingCompleted) setOutcome('success');
      else if (next.paymentCompleted) setOutcome('pending');
    } catch (e) {
      setLoadError(normalizeApiError(e).message);
    }
  }, [target]);

  useEffect(() => {
    load();
  }, [load]);

  const body = () => ({
    userDetails: { ...details, phone: toTurkishMobile(details.phone) || details.phone },
    // the offer and quotation endpoints spell these two fields differently
    isPickup: method === 'pickup',
    isPickUp: method === 'pickup',
    pickupAddress: method === 'pickup' ? pickupAddress.trim() : undefined,
    pickUpAddress: method === 'pickup' ? pickupAddress.trim() : undefined,
    serviceType: method,
  });

  // Ask the server what really happened
  const verify = async () => {
    setChecking(true);
    try {
      const server = await getPaymentData(target());
      setData(server);
      const next = outcomeOf(server, lastPage.current);
      setOutcome(next);
      if (next === 'success') markJobsChanged();
    } catch {
      setOutcome('pending');
    } finally {
      setChecking(false);
    }
  };

  const pay = async () => {
    if (busy.current || !data) return;
    const found = checkBuyer(details, method, pickupAddress);
    setErrors(found);
    if (Object.keys(found).length) return;
    busy.current = true;
    setPaying(true);
    lastPage.current = null;
    try {
      // the server first checks any earlier attempt with Iyzico, so the same repair is never charged twice
      const res = await initCheckout(target(), body());
      if (res.alreadyPaid) await verify();
      else if (res.paymentPageUrl) {
        setOutcome(null);
        setPageUrl(res.paymentPageUrl);
      } else setAlert(res.message || t('flow.pay.startFailed'));
    } catch (e) {
      setAlert(normalizeApiError(e).message);
    } finally {
      busy.current = false;
      setPaying(false);
    }
  };

  const checkAgain = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      // Paid but not booked yet: asking again makes the server finish the booking (nothing is charged)
      if (data?.paymentCompleted && !data.bookingCompleted) await initCheckout(target(), body()).catch(() => {});
      await verify();
    } finally {
      busy.current = false;
    }
  };

  const onPageFinish = (result: PageResult | null) => {
    lastPage.current = result;
    setPageUrl('');
    verify();
  };

  const renderOutcome = (value: Outcome) => {
    const good = value === 'success';
    const bad = value === 'failed' || value === 'onHold';
    return (
      <View style={styles.result}>
        <Icon
          source={good ? checkCircleBold : bad ? exclamationCircleBold : infoCircleBold}
          size={54}
          color={good ? colors.success : bad ? colors.error : colors.primary}
        />
        <Text style={[styles.resultTitle, { color: colors.text }]}>{t(`flow.pay.${value}Title`)}</Text>
        <Text style={[styles.resultBody, { color: colors.textMuted }]}>{t(`flow.pay.${value}Body`)}</Text>
        {value === 'pending' || value === 'unknown' ? (
          <Button title={t('flow.pay.checkAgain')} onPress={checkAgain} loading={checking} style={styles.wide} />
        ) : null}
        {value === 'failed' || value === 'unknown' ? (
          <Button title={t('flow.pay.tryAgain')} variant="outline" onPress={() => setOutcome(null)} style={styles.wide} />
        ) : null}
        <Button
          title={t('flow.pay.done')}
          variant={good ? 'filled' : 'outline'}
          onPress={() => navigation.goBack()}
          style={styles.wide}
        />
      </View>
    );
  };

  const price = data ? priceOf(data, method) : null;
  const line = (label: string, amount: number, strong = false) => (
    <View style={styles.line}>
      <Text style={[strong ? styles.totalText : styles.lineText, { color: strong ? colors.text : colors.textMuted }]}>{label}</Text>
      <Text style={[strong ? styles.totalText : styles.lineText, { color: strong ? colors.primary : colors.text }]}>
        {formatMoney(amount, price?.currency)}
      </Text>
    </View>
  );
  const errorText = (key: keyof FormErrors) => (errors[key] ? t(`flow.pay.${errors[key]}`) : '');

  let content;
  if (!data) {
    content = loadError ? <ErrorState fullScreen error={loadError} onRetry={load} title={t('flow.pay.loadFailed')} /> : <LoadingState />;
  } else if (checking && !outcome) {
    content = <LoadingState text={t('flow.pay.checking')} />;
  } else if (outcome) {
    content = renderOutcome(outcome);
  } else if (price) {
    content = (
      <ScrollView contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 24 }]} keyboardShouldPersistTaps="handled">
        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{t('flow.pay.summary')}</Text>
          {data.repairmanProfile ? (
            <Text style={[styles.lineText, { color: colors.textMuted }]}>
              {data.repairmanProfile.shopName || data.repairmanProfile.name}
            </Text>
          ) : null}
          {line(t('flow.pay.service'), price.service)}
          {price.parts > 0 ? line(t('flow.pay.parts'), price.parts) : null}
          {price.extra > 0
            ? line(t(method === 'pickup' ? 'flow.pay.pickupCharge' : 'flow.pay.homeCharge'), price.extra)
            : null}
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          {line(t('flow.pay.total'), price.total, true)}
        </View>

        {methodsFor(data).length > 1 ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t('flow.pay.method')}</Text>
            {methodsFor(data).map(option => (
              <Pressable key={option} onPress={() => setMethod(option)} style={styles.option}>
                <View style={[styles.radio, { borderColor: method === option ? colors.primary : colors.border }]}>
                  {method === option ? <View style={[styles.radioDot, { backgroundColor: colors.primary }]} /> : null}
                </View>
                <Text style={[styles.optionText, { color: colors.text }]}>{t(METHOD_LABEL[option])}</Text>
              </Pressable>
            ))}
            {method === 'pickup' ? (
              <Input
                label={t('flow.pay.pickupAddress')}
                value={pickupAddress}
                onChangeText={setPickupAddress}
                error={errorText('pickupAddress')}
              />
            ) : null}
          </View>
        ) : null}

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.cardTitle, { color: colors.text }]}>{t('flow.pay.contact')}</Text>
          {FIELDS.map(key => (
            <Input
              key={key}
              label={t(`flow.pay.${key}`)}
              value={details[key]}
              onChangeText={(text: string) => {
                setDetails(prev => ({ ...prev, [key]: key === 'phone' ? nationalDigits(text) : text }));
                setErrors(prev => ({ ...prev, [key]: undefined }));
              }}
              error={errorText(key)}
              prefix={key === 'phone' ? '+90' : ''}
              placeholder={key === 'phone' ? '532 123 45 67' : ''}
              keyboardType={key === 'email' ? 'email-address' : key === 'phone' ? 'phone-pad' : 'default'}
              autoCapitalize={key === 'email' ? 'none' : 'words'}
            />
          ))}
        </View>

        <View style={styles.secure}>
          <Icon source={shieldBold} size={18} color={colors.success} />
          <Text style={[styles.secureText, { color: colors.textMuted }]}>{t('flow.pay.secureNote')}</Text>
        </View>
        <Button title={t('flow.pay.button', { amount: formatMoney(price.total, price.currency) })} onPress={pay} loading={paying} />
      </ScrollView>
    );
  }

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} hitSlop={12}>
          <Icon source={arrowLeftBold} size={20} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t('flow.pay.title')}</Text>
      </View>
      <KeyboardSafeView>{content}</KeyboardSafeView>
      <PaymentWebModal url={pageUrl} read={pageResult} onFinish={onPageFinish} />
      <AlertModal
        visible={Boolean(alert)}
        type="error"
        title={t('flow.pay.startFailed')}
        message={alert}
        onClose={() => {
          setAlert('');
          load();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, paddingVertical: 14 },
  headerTitle: { flex: 1, fontFamily: fonts.bold, fontSize: 18 },
  body: { paddingHorizontal: 20, gap: 14 },
  card: { borderWidth: 1, borderRadius: 14, padding: 16, gap: 10 },
  cardTitle: { fontFamily: fonts.bold, fontSize: 15 },
  line: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  lineText: { flexShrink: 1, fontFamily: fonts.regular, fontSize: 13 },
  totalText: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 16 },
  divider: { height: 1 },
  option: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  radio: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  radioDot: { width: 10, height: 10, borderRadius: 5 },
  optionText: { flex: 1, fontFamily: fonts.regular, fontSize: 14 },
  secure: { flexDirection: 'row', gap: 10, alignItems: 'flex-start' },
  secureText: { flex: 1, fontFamily: fonts.regular, fontSize: 12 },
  result: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28, gap: 12 },
  resultTitle: { fontFamily: fonts.bold, fontSize: 18, textAlign: 'center' },
  resultBody: { fontFamily: fonts.regular, fontSize: 14, textAlign: 'center' },
  wide: { alignSelf: 'stretch' },
});
