import { useEffect, useMemo, useRef, useState } from 'react';
import { City, Country, State } from 'country-state-city';
import { Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Icon from '@/components/Icon';
import Input from '@/components/Input';
import SelectField from '@/components/SelectField';
import Button from '@/components/Button';
import Squeeze from '@/components/Squeeze';
import KeyboardSafeView from '@/components/KeyboardSafeView';
import ConfirmModal from '@/components/ConfirmModal';
import AlertModal, { AlertModalType } from '@/components/AlertModal';
import { FadeUp } from '@/animations';
import {
  arrowLeftBold,
  checkCircleIcon,
  creditCardBold,
  heartExtra,
  mapPinBold,
  menuBold,
  packageBold,
  shoppingCartExtra,
} from '@/assets/icons';
import { ctiLogo } from '@/assets/images';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';
import { useWishlist } from '../../../context/WishlistContext';
import { useCart } from '../../../context/CartContext';
import PaymentWebModal from '../../Payment/components/PaymentWebModal';
import { useStoreCheckout } from '../../Payment/hooks/useStoreCheckout';
import { storeReturn } from '../../Payment/utils/paymentRules';
import { formatMoney } from '@/utils/money';
import { fetchDistrictsApi } from '../services/ecomApi';

import AuthService from '@/services/authService';
import { useTranslation } from 'react-i18next';
import i18n from '@/i18n';
import { nationalDigits, toTurkishMobile } from '@/utils/turkey';
import { validatePhone } from '@/utils/validators';

export default function CheckoutScreen({ navigation, route }: any) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const { ids: wishlistIds } = useWishlist();
  const { cartCount, refreshCart, standardCartId, refurbishedCartId } = useCart();

  // Like the web: a cart checkout orders one group (one seller, or the refurbished store);
  // Buy Now orders the chosen item directly
  const group = route?.params?.group;
  const isBuyNow = !group;
  const cartItems: any[] = group ? group.items || [] : route?.params?.cartItems || [];
  const isRefurbishedOrder = group
    ? group.type === 'refurbished'
    : Boolean(route?.params?.isRefurbished || cartItems.some((i: any) => i.isRefurbished));
  const cartId = isRefurbishedOrder ? refurbishedCartId : standardCartId;
  const orderSubtotal = cartItems.reduce(
    (sum: number, i: any) => sum + (Number(i.price) || 0) * (Number(i.quantity) || 1),
    0,
  );
  const effectiveCartCount = cartCount > 0 ? cartCount : cartItems.length;

  const cachedUser = AuthService.getCachedUser();
  const userNames = (cachedUser?.name || '').trim().split(' ');
  const [firstName, setFirstName] = useState(userNames[0] || '');
  const [lastName, setLastName] = useState(userNames.slice(1).join(' ') || '');
  const [phone, setPhone] = useState(nationalDigits(toTurkishMobile(cachedUser?.phone || '') || ''));
  // The order is always sent with country code TR, so the country is fixed
  const country = 'Turkey';
  const [address, setAddress] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [city, setCity] = useState('');
  const [postalCode, setPostalCode] = useState('');

  const [placed, setPlaced] = useState(false);
  const [orderSuccessMsg, setOrderSuccessMsg] = useState('');

  // AlertModal State
  const [modal, setModal] = useState<{
    visible: boolean;
    type: AlertModalType;
    title: string;
    message: string;
  }>({
    visible: false,
    type: 'info',
    title: '',
    message: '',
  });
  const warn = (title: string, message: string, type: AlertModalType = 'warning') =>
    setModal({ visible: true, type, title, message });

  const payment = useStoreCheckout(isRefurbishedOrder, {
    onPlaced: ({ orderNo, alreadyPaid }) => {
      // the server removes the bought items from the cart, sometimes a moment after answering
      refreshCart({ silent: true });
      setTimeout(() => refreshCart({ silent: true }), 2000);
      setOrderSuccessMsg(
        alreadyPaid
          ? i18n.t('flow.store.alreadyPaid')
          : orderNo
          ? i18n.t('flow.store.placedNo', { orderNo })
          : '',
      );
      setPlaced(true);
    },
    onProblem: (problem, message) => {
      if (problem === 'error') warn(i18n.t('customer.orderFailed'), message, 'error');
      else {
        warn(
          i18n.t(`flow.store.${problem}Title`),
          i18n.t(`flow.store.${problem}Body`),
          problem === 'waiting' ? 'info' : problem === 'failed' ? 'error' : 'warning',
        );
      }
    },
  });

  const stateOptions = useMemo(
    () => State.getStatesOfCountry('TR').map(s => ({ value: s.isoCode, label: s.name })),
    [],
  );
  const stateName = stateOptions.find(o => o.value === stateCode)?.label || '';

  // Like the web: districts come from the courier list; the static list stays when that fails
  const [courier, setCourier] = useState<{ province: string; names: string[] }>({ province: '', names: [] });
  useEffect(() => {
    if (!stateName) return undefined;
    let cancelled = false;
    fetchDistrictsApi(stateName)
      .then(names => {
        if (!cancelled && names.length) setCourier({ province: stateName, names });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [stateName]);

  const fromCourier = courier.province === stateName && courier.names.length > 0;
  const cityOptions = useMemo(() => {
    if (!stateCode) return [];
    const names = fromCourier ? courier.names : City.getCitiesOfState('TR', stateCode).map(c => c.name);
    return Array.from(new Set(names)).map(n => ({ value: n, label: n }));
  }, [stateCode, fromCourier, courier]);

  // a district chosen from the static list that the courier does not know has to be chosen again
  useEffect(() => {
    if (fromCourier && city && !courier.names.includes(city)) setCity('');
  }, [fromCourier, courier, city]);

  const canPlaceOrder =
    !payment.waiting && phone.trim() && address.trim() && stateCode && city.trim();

  // Coming back from the Orders screen asks for the result again
  const checkRef = useRef(payment.checkAgain);
  checkRef.current = payment.checkAgain;
  useEffect(() => navigation.addListener('focus', () => checkRef.current()), [navigation]);

  const handlePlaceOrder = () => {
    const phoneProblem = validatePhone(phone);
    if (phoneProblem) {
      warn(i18n.t('customer.invalidPhoneNumber'), phoneProblem);
      return;
    }

    if (!firstName.trim() || !address.trim() || !stateCode || !city.trim()) {
      warn(i18n.t('customer.missingDetails'), i18n.t('customer.pleaseFillInYourFull'));
      return;
    }

    if (!cartItems || cartItems.length === 0) {
      warn(i18n.t('customer.nothingToOrder'), i18n.t('customer.thereAreNoItemsTo'));
      return;
    }

    const items = cartItems.map((i: any) => {
      const pId = String(i.productId || i.product?._id || i.product?.id || i.id || '');
      let vId = i.variantId
        ? String(typeof i.variantId === 'object' ? (i.variantId._id || i.variantId.id) : i.variantId)
        : undefined;
      if (!vId && i.product) {
        vId = i.product.defaultVariantId || i.product.variants?.[0]?._id;
      }
      return { productId: pId, variantId: vId, quantity: Number(i.quantity || 1) };
    });

    // A cart checkout sends the cart id (and the seller for marketplace items); Buy Now sends the item itself
    const cartFlow = !isBuyNow && Boolean(cartId);
    payment.start(
      {
        shippingAddress: {
          fullName: `${firstName} ${lastName}`.trim(),
          phone: toTurkishMobile(phone) as string,
          country,
          countryCode: 'TR',
          state: stateName,
          stateCode,
          city: city.trim(),
          area: city.trim(),
          addressLine: address.trim(),
          postalCode: postalCode.trim() || undefined,
        },
        ...(cartFlow
          ? { cartId, ...(!isRefurbishedOrder && group?.sellerId ? { sellerId: group.sellerId } : {}) }
          : { items }),
      },
      orderSubtotal,
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Image source={ctiLogo} resizeMode="contain" style={styles.logo} />
        <View style={styles.headerIcons}>
          <Squeeze onPress={() => navigation.navigate('Wishlist')} scale={0.85}>
            <View>
              <Icon source={heartExtra} size={22} color={colors.text} />
              {wishlistIds.length > 0 && (
                <View style={[styles.badge, { backgroundColor: colors.error }]}>
                  <Text style={styles.badgeText}>{wishlistIds.length}</Text>
                </View>
              )}
            </View>
          </Squeeze>
          <Squeeze onPress={() => navigation.navigate('Cart')} scale={0.85}>
            <View>
              <Icon source={shoppingCartExtra} size={22} color={colors.text} />
              {effectiveCartCount > 0 && (
                <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                  <Text style={styles.badgeText}>{effectiveCartCount}</Text>
                </View>
              )}
            </View>
          </Squeeze>
          <Squeeze onPress={() => navigation.navigate('Settings')} scale={0.85}>
            <Icon source={menuBold} size={22} color={colors.text} />
          </Squeeze>
        </View>
      </View>

      <KeyboardSafeView>
      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 30 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled">
        <Squeeze onPress={() => navigation.goBack()} scale={0.9} style={styles.backWrap}>
          <View style={[styles.back, { backgroundColor: colors.primary }]}>
            <Icon source={arrowLeftBold} size={20} color={colors.onPrimary} />
          </View>
        </Squeeze>

        <FadeUp delay={60} duration={500}>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHead}>
              <Icon source={mapPinBold} size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>{t('customer.shippingAddress')}</Text>
            </View>

            <Input label={t('customer.firstName')} value={firstName} onChangeText={setFirstName} style={styles.field} />
            <Input label={t('customer.lastName')} value={lastName} onChangeText={setLastName} style={styles.field} />
            <Input label={t('customer.phone')} prefix="+90" value={phone} onChangeText={(text: string) => setPhone(nationalDigits(text))} keyboardType="phone-pad" placeholder="532 123 45 67" maxLength={20} style={styles.field} />
            <SelectField
              label={t('profile.country')}
              value="TR"
              options={[{ value: 'TR', label: `${Country.getCountryByCode('TR')?.flag || ''} ${country}`.trim() }]}
              onChange={() => {}}
              disabled
              style={styles.field}
            />
            <Input label={t('customer.address')} value={address} onChangeText={setAddress} placeholder={t('customer.houseStreetArea')} style={styles.field} />
            <SelectField
              label={t('profile.state')}
              placeholder={t('common.selectState')}
              value={stateCode}
              options={stateOptions}
              onChange={code => {
                setStateCode(code);
                setCity('');
              }}
              style={styles.field}
            />
            {/* like the web: a list of cities, or a typed field when the state has none */}
            {!stateCode || cityOptions.length > 0 ? (
              <SelectField
                label={t('common.district')}
                placeholder={stateCode ? t('common.selectCity') : t('common.selectStateFirst')}
                value={city}
                options={cityOptions}
                onChange={setCity}
                disabled={!stateCode}
                style={styles.field}
              />
            ) : (
              <Input label={t('common.district')} value={city} onChangeText={setCity} style={styles.field} />
            )}
            <Input label={t('customer.postalCode')} value={postalCode} onChangeText={setPostalCode} keyboardType="numeric" style={styles.field} />
          </View>
        </FadeUp>

        <FadeUp delay={120} duration={500}>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHead}>
              <Icon source={creditCardBold} size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>{t('flow.store.payment')}</Text>
            </View>
            <Text style={[styles.note, { color: colors.textMuted }]}>{t('flow.store.secureNote')}</Text>
          </View>
        </FadeUp>

        <FadeUp delay={160} duration={500}>
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
            <View style={styles.cardHead}>
              <Icon source={packageBold} size={18} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>{t('customer.orderSummary')}</Text>
            </View>
            {group?.sellerName ? (
              <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginBottom: 8 }}>
                {group.sellerName}
              </Text>
            ) : null}
            {cartItems.map((item: any, index: number) => (
              <View key={item.id || index} style={styles.summaryLine}>
                <Text style={[styles.summaryName, { color: colors.text }]} numberOfLines={2}>
                  {item.title}
                  {item.variantLabel ? ' (' + item.variantLabel + ')' : ''}
                </Text>
                <Text style={[styles.summaryAmount, { color: colors.textMuted }]}>
                  {item.quantity} x {formatMoney(item.price)}
                </Text>
              </View>
            ))}
            <View style={[styles.summaryLine, styles.summaryTotal, { borderTopColor: colors.border }]}>
              <Text style={[styles.summaryName, { color: colors.textMuted }]}>{t('customerMsg.shippingCost')}</Text>
              <Text style={[styles.summaryAmount, { color: colors.textMuted }]}>{t('customer.arrangedByTheSeller')}</Text>
            </View>
            <View style={styles.summaryLine}>
              <Text style={[styles.summaryName, { color: colors.text, fontFamily: fonts.bold }]}>{t('customer.total')}</Text>
              <Text style={[styles.summaryAmount, { color: colors.primary, fontFamily: fonts.bold, fontSize: 16 }]}>
                {formatMoney(orderSubtotal)}
              </Text>
            </View>
            {!isBuyNow && cartCount > cartItems.length ? (
              <Text style={{ fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 8 }}>
                {t('customer.theOtherItemsInYour')}
              </Text>
            ) : null}
          </View>
        </FadeUp>

        {payment.waiting ? (
          <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.error }]}>
            <Text style={[styles.cardTitle, { color: colors.text }]}>{t('flow.store.waitingTitle')}</Text>
            <Text style={[styles.note, styles.waitingNote, { color: colors.textMuted }]}>{t('flow.store.waitingBody')}</Text>
            <Button title={t('flow.pay.checkAgain')} loading={payment.busy} onPress={payment.checkAgain} style={styles.placeOrder} />
            <Button
              title={t('customer.openMyOrders')}
              variant="outline"
              onPress={() => navigation.navigate('Orders')}
              style={styles.placeOrder}
            />
          </View>
        ) : null}

        <Button
          title={payment.busy ? t('flow.store.busy') : t('customer.placeOrderSecurely')}
          icon={checkCircleIcon}
          iconPosition="left"
          disabled={!canPlaceOrder || payment.busy}
          loading={payment.busy}
          onPress={handlePlaceOrder}
          style={styles.placeOrder}
        />
      </ScrollView>
      </KeyboardSafeView>

      <PaymentWebModal url={payment.pageUrl} read={storeReturn} onFinish={payment.finishPage} />

      <ConfirmModal
        visible={payment.askTotal}
        title={t('flow.store.totalTitle')}
        message={t('flow.store.totalBody', { amount: formatMoney(payment.amount) })}
        cancelText={t('common.cancel')}
        confirmText={t('flow.store.continue')}
        onCancel={payment.declineTotal}
        onConfirm={payment.acceptTotal}
      />

      <ConfirmModal
        visible={placed}
        title={t('customer.orderPlaced')}
        message={
          orderSuccessMsg ||
          t('customer.yourOrderHasBeenPlaced')
        }
        cancelText={t('customer.keepShopping')}
        confirmText={t('customer.viewOrders')}
        onCancel={() => {
          setPlaced(false);
          navigation.reset({
            index: 0,
            routes: [{ name: 'Home' }],
          });
        }}
        onConfirm={() => {
          setPlaced(false);
          navigation.reset({
            index: 1,
            routes: [{ name: 'Home' }, { name: 'Orders' }],
          });
        }}
      />

      <AlertModal
        visible={modal.visible}
        type={modal.type}
        title={modal.title}
        message={modal.message}
        onClose={() => setModal(prev => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  logo: { width: 110, height: 59 },
  headerIcons: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  badge: {
    position: 'absolute',
    top: -5,
    right: -6,
    minWidth: 15,
    height: 15,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 9, color: '#FFFFFF' },

  body: { paddingHorizontal: 20 },
  backWrap: { alignSelf: 'flex-start' },
  back: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center' },

  card: { borderRadius: 16, borderWidth: 1, padding: 16, marginTop: 16 },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  cardTitle: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 17 },
  field: { marginBottom: 14 },
  note: { fontFamily: fonts.regular, fontSize: 13, lineHeight: 19 },
  waitingNote: { marginTop: 8 },
  placeOrder: { marginTop: 20 },
  summaryLine: { flexDirection: 'row', justifyContent: 'space-between', gap: 12, paddingVertical: 4 },
  summaryTotal: { borderTopWidth: 1, marginTop: 6, paddingTop: 8 },
  summaryName: { flex: 1, fontFamily: fonts.regular, fontSize: 13 },
  summaryAmount: { flexShrink: 1, fontFamily: fonts.medium, fontSize: 13 },
});
