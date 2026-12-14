import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Image,
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import Icon from '@/components/Icon';
import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import Squeeze from '@/components/Squeeze';
import CtiLoader from '@/components/CtiLoader';
import AlertModal, { AlertModalType } from '@/components/AlertModal';
import { FadeUp } from '@/animations';
import {
  arrowLeftBold,
  clockBold,
  commentDotsBold,
  heartExtra,
  mapPinBold,
  searchBold,
  shoppingCartExtra,
  starExtra,
  userBold,
  closeIcon,
} from '@/assets/icons';
import { ctiLogo } from '@/assets/images';
import { ErrorState } from '@/components/states';
import { useTheme } from '@/theme/ThemeContext';
import { canShop } from '@/utils/shop';
import { fonts } from '@/theme/fonts';
import { useWishlist } from '@/roles/Customer/context/WishlistContext';
import { useCart } from '@/roles/Customer/context/CartContext';
import repairmanApi, { MobileRepairman } from '@/services/repairmanApi';
import { startChat } from '@/services/chatApi';
import { useTranslation } from 'react-i18next';
import i18n from '@/i18n';

function RepairmanCard({
  repairman,
  onViewProfile,
  searchQuery,
  onStartChat,
  isStartingChat,
}: {
  repairman: MobileRepairman;
  onViewProfile: (repairman: MobileRepairman) => void;
  searchQuery?: string;
  onStartChat: (repairman: MobileRepairman) => void;
  isStartingChat: boolean;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  // Find matching specialization based on searchQuery if available
  const q = (searchQuery || '').trim().toLowerCase();
  const matchedSpec = (repairman.specializations || []).find(spec => {
    const s = spec.toLowerCase();
    if (q.includes('mobile') || q.includes('phone')) return s.includes('mobile') || s.includes('phone');
    if (q.includes('laptop')) return s.includes('laptop') || s.includes('notebook') || s.includes('macbook');
    if (q.includes('desktop')) return s.includes('desktop') || s.includes('computer');
    if (q.includes('watch')) return s.includes('watch');
    if (q.includes('audio')) return s.includes('audio');
    if (q.includes('camera')) return s.includes('camera');
    return s.includes(q);
  });

  const displaySpecialty = matchedSpec || repairman.specialty || t('customer.deviceRepairSpecialist');

  return (
    <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <Avatar uri={repairman.photo} name={repairman.name} style={styles.photo} />

      <View style={styles.cardBody}>
        <Text style={[styles.name, { color: colors.text }]} numberOfLines={1}>
          {repairman.name || t('glossary.repairman')}
        </Text>
        <Text style={[styles.shopName, { color: colors.primary }]} numberOfLines={1}>
          {displaySpecialty}
        </Text>

        <View style={[styles.locationPill, { borderColor: colors.border, backgroundColor: colors.background }]}>
          <Text style={[styles.locationText, { color: colors.textMuted }]} numberOfLines={1}>
            {repairman.location}
          </Text>
        </View>

        {/* Specialization Badges */}
        {repairman.specializations && repairman.specializations.length > 0 && (
          <View style={styles.cardBadgesRow}>
            {repairman.specializations.slice(0, 2).map((sp, idx) => {
              const isPrimaryMatch = sp.toLowerCase() === displaySpecialty.toLowerCase();
              return (
                <View
                  key={idx}
                  style={[
                    styles.cardBadge,
                    {
                      backgroundColor: isPrimaryMatch ? colors.primary + '20' : colors.surfaceAlt,
                      borderColor: isPrimaryMatch ? colors.primary : colors.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.cardBadgeText,
                      { color: isPrimaryMatch ? colors.primary : colors.textMuted },
                    ]}
                    numberOfLines={1}>
                    {sp}
                  </Text>
                </View>
              );
            })}
          </View>
        )}

        <View style={styles.metaRow}>
          <Icon source={starExtra} size={12} color={colors.primary} />
          <Text style={[styles.metaText, { color: colors.textMuted }]}>
            {[repairman.rating > 0 ? repairman.rating.toFixed(1) : t('customerMsg.newRepairman'), repairman.experience].filter(Boolean).join(' • ')}
          </Text>
        </View>

        <View style={styles.actions}>
          <TouchableOpacity activeOpacity={0.7} onPress={() => onViewProfile(repairman)}>
            <Text style={[styles.viewProfile, { color: colors.primary }]}>{t('customer.viewDetails')}</Text>
          </TouchableOpacity>
          <Button
            title={t('customer.bookAndChat')}
            size="sm"
            loading={isStartingChat}
            disabled={isStartingChat}
            onPress={() => onStartChat(repairman)}
            style={styles.bookButton}
          />
        </View>
      </View>
    </View>
  );
}

export default function ExpertRepairmenScreen({ navigation, route }: any) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const { ids: wishlistIds } = useWishlist();
  const { cartCount } = useCart();
  const [repairmen, setRepairmen] = useState<MobileRepairman[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const initialQuery = route?.params?.query || route?.params?.specialization || '';
  const [search, setSearch] = useState<string>(initialQuery);
  const [selectedRepairman, setSelectedRepairman] = useState<MobileRepairman | null>(null);
  const [startingChatId, setStartingChatId] = useState<string | null>(null);
  const [alertConfig, setAlertConfig] = useState<{
    visible: boolean;
    title: string;
    message: string;
    type: AlertModalType;
  }>({
    visible: false,
    title: '',
    message: '',
    type: 'info',
  });

  const handleStartChat = async (rep: MobileRepairman) => {
    if (!rep?.id || startingChatId) return;
    setStartingChatId(rep.id);
    try {
      const res = await startChat({ repairmanId: rep.id });
      if (res.success && res.chat) {
        if (selectedRepairman) setSelectedRepairman(null);
        const targetName = res.chat?.user?.name || res.chat?.repairman?.name || rep.name || t('glossary.repairman');
        const targetAvatar = res.chat?.user?.avatar || res.chat?.repairman?.avatar || rep.photo;
        navigation.navigate('ChatDetail', {
          chatId: res.chat?._id || res.chat?.chatId,
          participantId: rep.id,
          participantName: targetName,
          participantAvatar: targetAvatar,
        });
      } else {
        setAlertConfig({
          visible: true,
          title: i18n.t('customer.unableToStartChat'),
          message: res.message || i18n.t('customer.couldNotConnectWithThis'),
          type: 'error',
        });
      }
    } catch (err: any) {
      setAlertConfig({
        visible: true,
        title: i18n.t('customer.chatConnectionError'),
        message: err?.message || i18n.t('customer.aNetworkErrorOccurredWhile2'),
        type: 'error',
      });
    } finally {
      setStartingChatId(null);
    }
  };

  useFocusEffect(
    useCallback(() => {
      const q = route?.params?.query ?? route?.params?.specialization ?? null;
      if (q !== null && q !== undefined) {
        setSearch(q);
      }
    }, [route?.params?.query, route?.params?.specialization])
  );

  const [loadError, setLoadError] = useState('');

  const loadRepairmen = useCallback(async () => {
    try {
      setLoadError('');
      const res = await repairmanApi.getRepairmen({ limit: 50 });
      setRepairmen(res.repairmans);
    } catch (err: any) {
      // never show "no repairmen" when the request failed
      setRepairmen([]);
      setLoadError(err?.message || i18n.t('customer.couldNotLoadTheRepairmen'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadRepairmen();
  }, [loadRepairmen]);

  const onRefresh = () => {
    setRefreshing(true);
    loadRepairmen();
  };

  // Chips come from the specializations the loaded repairmen really list (most common first)
  const [activeSpec, setActiveSpec] = useState('');
  const specChips = useMemo(() => {
    const counts = new Map<string, { label: string; n: number }>();
    repairmen.forEach(r =>
      (r.specializations || []).forEach(raw => {
        const label = String(raw || '').trim();
        if (!label) return;
        const key = label.toLowerCase();
        const cur = counts.get(key);
        counts.set(key, { label: cur?.label || label, n: (cur?.n || 0) + 1 });
      }),
    );
    return Array.from(counts.values())
      .sort((a, b) => b.n - a.n)
      .slice(0, 8)
      .map(c => c.label);
  }, [repairmen]);

  // High-precision category & keyword matching
  const filteredRepairmen = repairmen.filter(r => {
    if (
      activeSpec &&
      !(r.specializations || []).some(sp => String(sp).trim().toLowerCase() === activeSpec.toLowerCase())
    ) {
      return false;
    }
    const rawSearch = search.trim().toLowerCase();
    if (!rawSearch) return true;

    const specs = (r.specializations || []).map(s => s.toLowerCase());
    const allText = [
      r.name,
      r.shopName,
      r.location,
      r.city,
      r.state,
      r.specialty,
      r.description,
      ...specs,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();

    // 1. Direct whole-query match in full text (e.g. tech name, city, full phrase)
    const isGenericOnly = [
      'repair',
      'repairing',
      'repairman',
      'repaiman',
      'technician',
      'service',
      'services',
      'expert',
      'specialist',
    ].includes(rawSearch);

    if (allText.includes(rawSearch) && !isGenericOnly) {
      return true;
    }

    // 2. High-priority Domain Category Keyword Matching
    // Laptop
    const isLaptop =
      rawSearch.includes('laptop') ||
      rawSearch.includes('notebook') ||
      rawSearch.includes('macbook');
    if (isLaptop) {
      return (
        specs.some(
          s =>
            s.includes('laptop') ||
            s.includes('notebook') ||
            s.includes('macbook'),
        ) ||
        allText.includes('laptop') ||
        allText.includes('notebook') ||
        allText.includes('macbook')
      );
    }

    // Mobile / Smartphone
    const isMobile =
      rawSearch.includes('mobile') ||
      rawSearch.includes('phone') ||
      rawSearch.includes('cell') ||
      rawSearch.includes('smartphone');
    if (isMobile) {
      return (
        specs.some(
          s =>
            s.includes('mobile') ||
            s.includes('phone') ||
            s.includes('cell') ||
            s.includes('smartphone'),
        ) ||
        allText.includes('mobile') ||
        allText.includes('phone') ||
        allText.includes('smartphone')
      );
    }

    // Desktop / Computer
    const isDesktop =
      rawSearch.includes('desktop') ||
      rawSearch.includes('pc') ||
      rawSearch.includes('computer');
    if (isDesktop) {
      return (
        specs.some(
          s =>
            s.includes('desktop') ||
            s.includes('computer') ||
            s.includes('pc'),
        ) ||
        allText.includes('desktop') ||
        allText.includes('pc')
      );
    }

    // Software
    const isSoftware =
      rawSearch.includes('software') ||
      rawSearch.includes('flashing') ||
      rawSearch.includes('windows') ||
      rawSearch.includes('os');
    if (isSoftware) {
      return (
        specs.some(
          s =>
            s.includes('software') ||
            s.includes('flashing') ||
            s.includes('os') ||
            s.includes('windows'),
        ) ||
        allText.includes('software') ||
        allText.includes('flashing')
      );
    }

    // Motherboard / Logic Board / IC
    const isMotherboard =
      rawSearch.includes('mother') ||
      rawSearch.includes('board') ||
      rawSearch.includes('chip') ||
      rawSearch.includes('ic');
    if (isMotherboard) {
      return (
        specs.some(
          s =>
            s.includes('motherboard') ||
            s.includes('board') ||
            s.includes('chip') ||
            s.includes('circuit'),
        ) ||
        allText.includes('motherboard')
      );
    }

    // Panel / Screen / Display
    const isPanel =
      rawSearch.includes('panel') ||
      rawSearch.includes('screen') ||
      rawSearch.includes('display') ||
      rawSearch.includes('lcd') ||
      rawSearch.includes('glass');
    if (isPanel) {
      return (
        specs.some(
          s =>
            s.includes('screen') ||
            s.includes('display') ||
            s.includes('panel') ||
            s.includes('lcd'),
        ) ||
        allText.includes('panel') ||
        allText.includes('screen') ||
        allText.includes('display') ||
        allText.includes('lcd')
      );
    }

    // Smartwatch / Wearables
    const isSmartwatch =
      rawSearch.includes('watch') ||
      rawSearch.includes('smartwatch') ||
      rawSearch.includes('wearable');
    if (isSmartwatch) {
      return (
        specs.some(s => s.includes('watch') || s.includes('wearable')) ||
        allText.includes('watch') ||
        allText.includes('smartwatch')
      );
    }

    // Audio / Sound / Headphones
    const isAudio =
      rawSearch.includes('audio') ||
      rawSearch.includes('sound') ||
      rawSearch.includes('headphone') ||
      rawSearch.includes('speaker');
    if (isAudio) {
      return (
        specs.some(s => s.includes('audio') || s.includes('sound') || s.includes('speaker')) ||
        allText.includes('audio')
      );
    }

    // Camera
    const isCamera = rawSearch.includes('camera') || rawSearch.includes('lens');
    if (isCamera) {
      return (
        specs.some(s => s.includes('camera') || s.includes('lens')) ||
        allText.includes('camera')
      );
    }

    // 3. Fallback: tokenize non-stop words (name search, city search, etc.)
    const tokens = rawSearch
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter(
        word =>
          word.length > 2 &&
          ![
            'repair',
            'repairing',
            'repairman',
            'repaiman',
            'technician',
            'service',
            'services',
            'expert',
            'specialist',
          ].includes(word),
      );

    if (tokens.length === 0) return true;

    return tokens.some(word => allText.includes(word));
  });

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
        <Image source={ctiLogo} resizeMode="contain" style={styles.logo} />

        {canShop() ? (
          <View style={styles.headerIcons}>
            <Squeeze onPress={() => navigation.navigate('Wishlist')} scale={0.85}>
              <View>
                <Icon source={heartExtra} size={24} color={colors.text} />
                {wishlistIds.length > 0 && (
                  <View style={[styles.badge, { backgroundColor: colors.error }]}>
                    <Text style={styles.badgeText}>{wishlistIds.length}</Text>
                  </View>
                )}
              </View>
            </Squeeze>
            <Squeeze onPress={() => navigation.navigate('Cart')} scale={0.85}>
              <View>
                <Icon source={shoppingCartExtra} size={24} color={colors.text} />
                {cartCount > 0 && (
                  <View style={[styles.badge, { backgroundColor: colors.primary }]}>
                    <Text style={styles.badgeText}>{cartCount}</Text>
                  </View>
                )}
              </View>
            </Squeeze>
          </View>
        ) : null}
      </View>

      <ScrollView
        contentContainerStyle={[styles.body, { paddingBottom: insets.bottom + 30 }]}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.primary]}
          />
        }>
        <Squeeze onPress={() => navigation.goBack()} scale={0.9} style={styles.backWrap}>
          <View style={[styles.back, { backgroundColor: colors.primary }]}>
            <Icon source={arrowLeftBold} size={20} color={colors.onPrimary} />
          </View>
        </Squeeze>

        <Text style={[styles.title, { color: colors.text }]}>
          {t('customerMsg.expertRepairmen')}{' '}
          <Text style={{ color: colors.primary }}>
            ({filteredRepairmen.length})
          </Text>
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          {t('customer.verifiedTechniciansAndElectronicsSpecial')}
        </Text>

        {/* Search Bar */}
        <View style={[styles.search, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Icon source={searchBold} size={20} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={t('customer.searchByNameCityOr')}
            placeholderTextColor={colors.textMuted}
            style={[styles.searchInput, { color: colors.text }]}
          />
          {search.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearch('')}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Icon source={closeIcon} size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>

        {/* Category Filter Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryChipsRow}
          style={{ marginBottom: 12 }}>
          {['', ...specChips].map(chip => {
            const active = chip === activeSpec;
            return (
              <TouchableOpacity
                key={chip || 'all'}
                activeOpacity={0.7}
                onPress={() => setActiveSpec(chip)}
                style={[
                  styles.categoryChip,
                  {
                    backgroundColor: active ? colors.primary : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.categoryChipText,
                    { color: active ? '#FFFFFF' : colors.textMuted },
                  ]}>
                  {chip || t('customerMsg.all')}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {loading && !refreshing ? (
          <CtiLoader
            size="md"
            text={t('customer.loadingVerifiedRepairmen')}
            style={{ paddingVertical: 50 }}
          />
        ) : loadError ? (
          <ErrorState
            error={loadError}
            onRetry={() => {
              setLoading(true);
              loadRepairmen();
            }}
            fullScreen={false}
          />
        ) : filteredRepairmen.length === 0 ? (
          <View style={styles.emptyWrap}>
            <Icon source={userBold} size={48} color={colors.textMuted} />
            <Text style={[styles.emptyTitle, { color: colors.text }]}>
              {t('customer.noExpertRepairmenFound')}
            </Text>
            <Text style={[styles.emptySubtitle, { color: colors.textMuted }]}>
              {search.trim()
                ? t('customerMsg.noSpecialists', { query: search.trim() })
                : t('customer.noRegisteredRepairSpecialistsMatch')}
            </Text>
            {search.trim().length > 0 && (
              <Button
                title={t('customer.viewAllRepairmen')}
                variant="outline"
                size="sm"
                onPress={() => setSearch('')}
                style={{ marginTop: 14 }}
              />
            )}
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredRepairmen.map((repairman, index) => (
              <FadeUp
                key={repairman.id || `rep-${index}`}
                delay={60 + index * 35}
                duration={500}
                style={styles.gridItem}>
                <RepairmanCard
                  repairman={repairman}
                  onViewProfile={r => setSelectedRepairman(r)}
                  searchQuery={search}
                  onStartChat={handleStartChat}
                  isStartingChat={startingChatId === repairman.id}
                />
              </FadeUp>
            ))}
          </View>
        )}
      </ScrollView>

      {/* Repairman Details Modal */}
      {selectedRepairman && (
        <Modal
          visible={!!selectedRepairman}
          transparent
          animationType="fade"
          onRequestClose={() => setSelectedRepairman(null)}>
          <View style={styles.modalOverlay}>
            <View style={[styles.modalCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
              <View style={styles.modalHead}>
                <Text style={[styles.modalTitle, { color: colors.text }]}>{t('customer.repairmanProfile')}</Text>
                <TouchableOpacity
                  onPress={() => setSelectedRepairman(null)}
                  hitSlop={10}
                  style={styles.closeBtn}>
                  <Icon source={closeIcon} size={18} color={colors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.modalBody}>
                <View style={styles.modalProfileRow}>
                  <Avatar uri={selectedRepairman.photo} name={selectedRepairman.name} style={styles.modalPhoto} />
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.modalName, { color: colors.text }]}>
                      {selectedRepairman.name || t('glossary.repairman')}
                    </Text>
                    <Text style={[styles.modalShop, { color: colors.primary }]}>
                      {selectedRepairman.shopName}
                    </Text>
                    <View style={styles.modalMetaRow}>
                      <Icon source={starExtra} size={13} color={colors.primary} />
                      <Text style={[styles.modalMetaText, { color: colors.textMuted }]}>
                        {[selectedRepairman.rating > 0 ? t('customerMsg.ratingValue', { rating: selectedRepairman.rating.toFixed(1) }) : t('customerMsg.newRepairman'), selectedRepairman.experience].filter(Boolean).join(' • ')}
                      </Text>
                    </View>
                  </View>
                </View>

                {!!selectedRepairman.location && (
                  <View style={styles.infoRow}>
                    <Icon source={mapPinBold} size={16} color={colors.primary} />
                    <Text style={[styles.infoText, { color: colors.text }]}>
                      {selectedRepairman.fullAddress || selectedRepairman.location}
                    </Text>
                  </View>
                )}

                {selectedRepairman.workingHours?.start && selectedRepairman.workingHours?.end && (
                  <View style={styles.infoRow}>
                    <Icon source={clockBold} size={16} color={colors.primary} />
                    <Text style={[styles.infoText, { color: colors.text }]}>
                      {selectedRepairman.workingHours.start} - {selectedRepairman.workingHours.end}
                    </Text>
                  </View>
                )}

                {selectedRepairman.specializations.length > 0 && (
                  <View style={styles.specializationsWrap}>
                    <Text style={[styles.sectionLabel, { color: colors.text }]}>
                      {t('customer.specializations')}
                    </Text>
                    <View style={styles.specChips}>
                      {selectedRepairman.specializations.map((spec, sIdx) => (
                        <View
                          key={`spec-${spec}-${sIdx}`}
                          style={[styles.specChip, { backgroundColor: colors.background, borderColor: colors.border }]}>
                          <Text style={[styles.specChipText, { color: colors.text }]}>
                            {spec}
                          </Text>
                        </View>
                      ))}
                    </View>
                  </View>
                )}

                {selectedRepairman.workingDays && selectedRepairman.workingDays.length > 0 && (
                  <View style={styles.specializationsWrap}>
                    <Text style={[styles.sectionLabel, { color: colors.text }]}>
                      {t('customer.workingDays')}
                    </Text>
                    <Text style={[styles.infoText, { color: colors.textMuted }]}>
                      {selectedRepairman.workingDays.join(', ')}
                    </Text>
                  </View>
                )}

                <Button
                  title={t('customer.chatWithSpecialist')}
                  size="md"
                  icon={commentDotsBold}
                  iconPosition="left"
                  loading={startingChatId === selectedRepairman.id}
                  disabled={startingChatId === selectedRepairman.id}
                  onPress={() => handleStartChat(selectedRepairman)}
                  style={{ marginTop: 18 }}
                />
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* Themed Feedback / Error Modal (Section 2d compliant - no native Alert) */}
      <AlertModal
        visible={alertConfig.visible}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig(prev => ({ ...prev, visible: false }))}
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

  title: { fontFamily: fonts.bold, fontSize: 24, marginTop: 16 },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, marginTop: 4 },

  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    height: 50,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 16,
    marginTop: 16,
    marginBottom: 6,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 14, padding: 0 },

  categoryChipsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 4,
  },
  categoryChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryChipText: {
    fontFamily: fonts.medium,
    fontSize: 12,
  },

  emptyWrap: { paddingVertical: 60, alignItems: 'center', gap: 10 },
  emptyTitle: { fontFamily: fonts.bold, fontSize: 18, marginTop: 10 },
  emptySubtitle: { fontFamily: fonts.regular, fontSize: 13, textAlign: 'center', paddingHorizontal: 30 },

  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 16,
  },
  gridItem: { width: '48%', marginBottom: 14 },
  card: { borderRadius: 12, borderWidth: 1, overflow: 'hidden' },
  photo: { width: '100%', height: 110 },
  cardBody: { padding: 10, gap: 6 },
  name: { fontFamily: fonts.bold, fontSize: 14 },
  shopName: { fontFamily: fonts.regular, fontSize: 12 },
  locationPill: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 3,
    maxWidth: '100%',
  },
  locationText: { fontFamily: fonts.regular, fontSize: 10 },
  cardBadgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 4,
    marginVertical: 2,
  },
  cardBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 0.5,
    maxWidth: '100%',
  },
  cardBadgeText: {
    fontSize: 10,
    fontFamily: fonts.medium,
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  metaText: { fontFamily: fonts.regular, fontSize: 11 },
  actions: { gap: 8, marginTop: 4 },
  viewProfile: { fontFamily: fonts.medium, fontSize: 12, textAlign: 'center', paddingVertical: 4 },
  bookButton: { alignSelf: 'stretch' },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxHeight: '80%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 20,
  },
  modalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#8883',
  },
  modalTitle: { flexShrink: 1, fontFamily: fonts.bold, fontSize: 17 },
  closeBtn: { padding: 4 },
  modalBody: { paddingTop: 14, gap: 14 },
  modalProfileRow: { flexDirection: 'row', gap: 12, alignItems: 'center' },
  modalPhoto: { width: 64, height: 64, borderRadius: 32 },
  modalName: { fontFamily: fonts.bold, fontSize: 16 },
  modalShop: { fontFamily: fonts.medium, fontSize: 13 },
  modalMetaRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  modalMetaText: { fontFamily: fonts.regular, fontSize: 12 },
  infoRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  infoText: { fontFamily: fonts.regular, fontSize: 13, flex: 1 },
  specializationsWrap: { gap: 6 },
  sectionLabel: { fontFamily: fonts.bold, fontSize: 13 },
  specChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  specChip: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 10, paddingVertical: 4 },
  specChipText: { fontFamily: fonts.regular, fontSize: 11 },
});
