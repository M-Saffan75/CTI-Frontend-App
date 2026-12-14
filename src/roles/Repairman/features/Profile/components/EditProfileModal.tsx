import { useEffect, useRef, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { launchImageLibrary } from 'react-native-image-picker';
import { useTranslation } from 'react-i18next';

import Avatar from '@/components/Avatar';
import Button from '@/components/Button';
import Icon from '@/components/Icon';
import Input from '@/components/Input';
import KeyboardSafeView from '@/components/KeyboardSafeView';
import { closeIcon } from '@/assets/icons';
import repairmanApi, { RepairmanProfile } from '@/roles/Repairman/api/repairmanApi';
import { normalizeApiError } from '@/services/apiError';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';

type Props = {
  visible: boolean;
  profile: RepairmanProfile['user'];
  onClose: () => void;
  onSaved: (message: string) => void;
};

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const digits = (v: string) => v.replace(/\D/g, '').length;
const numberOk = (v: string) => !v.trim() || (digits(v) >= 7 && digits(v) <= 15);

// Only the small fields of the profile; ID, documents and services stay on the website
export default function EditProfileModal({ visible, profile, onClose, onSaved }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const rp = profile.repairmanProfile;

  const start = {
    description: rp?.description || '',
    whatsappNumber: rp?.whatsappNumber || '',
    emergencyContactPerson: rp?.emergencyContactPerson || '',
    emergencyContactNumber: rp?.emergencyContactNumber || '',
    zipCode: rp?.zipCode || '',
    startTime: rp?.workingHours?.start || '',
    endTime: rp?.workingHours?.end || '',
    pickupService: Boolean(rp?.pickupService),
  };
  const [form, setForm] = useState(start);
  const [photo, setPhoto] = useState<any>(null);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);

  // every time it opens it starts from the saved profile
  useEffect(() => {
    if (visible) {
      setForm(start);
      setPhoto(null);
      setError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const set = (key: keyof typeof start, value: string | boolean) => {
    setForm(f => ({ ...f, [key]: value }));
    setError('');
  };

  const pickPhoto = async () => {
    try {
      const res = await launchImageLibrary({ mediaType: 'photo', quality: 0.8, selectionLimit: 1 });
      if (res.assets?.[0]) setPhoto(res.assets[0]);
    } catch {
      // cancelled
    }
  };

  const save = async () => {
    if (savingRef.current) return;

    if (!numberOk(form.whatsappNumber) || !numberOk(form.emergencyContactNumber)) {
      setError(t('repairmanMsg.profileEdit.badNumber'));
      return;
    }
    const s = form.startTime.trim();
    const e = form.endTime.trim();
    if ((s || e) && (!TIME.test(s) || !TIME.test(e) || s >= e)) {
      setError(t('repairmanMsg.profileEdit.badTime'));
      return;
    }

    // only what changed, like the website
    const fields: Record<string, unknown> = {};
    if (form.description.trim() !== start.description) fields.description = form.description.trim();
    if (form.whatsappNumber.trim() !== start.whatsappNumber) fields.whatsappNumber = form.whatsappNumber.trim();
    if (form.emergencyContactPerson.trim() !== start.emergencyContactPerson) {
      fields.emergencyContactPerson = form.emergencyContactPerson.trim();
    }
    if (form.emergencyContactNumber.trim() !== start.emergencyContactNumber) {
      fields.emergencyContactNumber = form.emergencyContactNumber.trim();
    }
    if (form.zipCode.trim() !== start.zipCode) fields.zipCode = form.zipCode.trim();
    if (s !== start.startTime || e !== start.endTime) fields.workingHours = { start: s, end: e };
    if (form.pickupService !== start.pickupService) fields.pickupService = form.pickupService;

    if (!Object.keys(fields).length && !photo) {
      setError(t('repairmanMsg.profileEdit.noChange'));
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const res = await repairmanApi.updateProfile(fields, photo || undefined);
      onSaved(res.message || t('repairmanMsg.profileEdit.saved'));
    } catch (err) {
      setError(normalizeApiError(err).message || t('repairmanMsg.profileEdit.failed'));
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const shownPhoto = photo?.uri || rp?.profilePhoto || profile.profileImage;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <KeyboardSafeView style={[styles.screen, { backgroundColor: colors.background }]}>
        <View style={styles.head}>
          <Text style={[styles.title, { color: colors.text }]}>{t('repairmanMsg.profileEdit.title')}</Text>
          <Pressable onPress={onClose} hitSlop={10}>
            <Icon source={closeIcon} size={20} color={colors.text} />
          </Pressable>
        </View>

        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.photoRow}>
            <Avatar uri={shownPhoto} name={rp?.fullName || profile.name} style={styles.avatar} />
            <Button title={t('repairmanMsg.profileEdit.photo')} size="sm" variant="soft" onPress={pickPhoto} />
          </View>

          <Text style={[styles.label, { color: colors.text }]}>{t('repairmanMsg.profileEdit.about')}</Text>
          <TextInput
            value={form.description}
            onChangeText={v => set('description', v)}
            placeholder={t('repairmanMsg.profileEdit.aboutHint')}
            placeholderTextColor={colors.textMuted}
            multiline
            style={[styles.about, { backgroundColor: colors.inputBg, color: colors.text }]}
          />

          <Input
            label={t('repairmanMsg.profileEdit.whatsapp')}
            value={form.whatsappNumber}
            onChangeText={(v: string) => set('whatsappNumber', v)}
            keyboardType="phone-pad"
            style={styles.field}
          />
          <Input
            label={t('repairmanMsg.profileEdit.emergencyPerson')}
            value={form.emergencyContactPerson}
            onChangeText={(v: string) => set('emergencyContactPerson', v)}
            style={styles.field}
          />
          <Input
            label={t('repairmanMsg.profileEdit.emergencyNumber')}
            value={form.emergencyContactNumber}
            onChangeText={(v: string) => set('emergencyContactNumber', v)}
            keyboardType="phone-pad"
            style={styles.field}
          />
          <Input
            label={t('repairmanMsg.profileEdit.zip')}
            value={form.zipCode}
            onChangeText={(v: string) => set('zipCode', v)}
            keyboardType="numeric"
            style={styles.field}
          />

          <View style={styles.timeRow}>
            <Input
              label={t('repairmanMsg.profileEdit.start')}
              value={form.startTime}
              onChangeText={(v: string) => set('startTime', v)}
              placeholder="09:00"
              maxLength={5}
              style={styles.half}
            />
            <Input
              label={t('repairmanMsg.profileEdit.end')}
              value={form.endTime}
              onChangeText={(v: string) => set('endTime', v)}
              placeholder="18:00"
              maxLength={5}
              style={styles.half}
            />
          </View>
          <Text style={[styles.hint, { color: colors.textMuted }]}>{t('repairmanMsg.profileEdit.timeHint')}</Text>

          <View style={styles.switchRow}>
            <Text style={[styles.label, styles.flex, { color: colors.text }]}>
              {t('repairmanMsg.profileEdit.pickup')}
            </Text>
            <Switch
              value={form.pickupService}
              onValueChange={v => set('pickupService', v)}
              trackColor={{ true: colors.primary }}
            />
          </View>

          {error ? <Text style={[styles.error, { color: colors.error }]}>{error}</Text> : null}
          <Text style={[styles.hint, { color: colors.textMuted }]}>{t('repairmanMsg.profileEdit.moreOnWeb')}</Text>

          <Button
            title={t('repairmanMsg.profileEdit.save')}
            onPress={save}
            loading={saving}
            disabled={saving}
            style={styles.save}
          />
        </ScrollView>
      </KeyboardSafeView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 20, paddingTop: 48 },
  title: { fontFamily: fonts.bold, fontSize: 18 },
  body: { paddingHorizontal: 20, paddingBottom: 40 },
  photoRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 18 },
  avatar: { width: 72, height: 72, borderRadius: 36 },
  label: { fontFamily: fonts.bold, fontSize: 14, marginBottom: 8 },
  about: { minHeight: 100, borderRadius: 10, padding: 14, fontFamily: fonts.regular, fontSize: 15, textAlignVertical: 'top', marginBottom: 14 },
  field: { marginBottom: 14 },
  timeRow: { flexDirection: 'row', gap: 12 },
  half: { flex: 1 },
  hint: { fontFamily: fonts.regular, fontSize: 12, marginTop: 6, marginBottom: 10 },
  switchRow: { flexDirection: 'row', alignItems: 'center', marginTop: 8 },
  error: { fontFamily: fonts.regular, fontSize: 13, marginVertical: 8 },
  save: { marginTop: 16 },
});
