import { useRef } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';

import Button from '@/components/Button';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';

interface Props {
  visible: boolean;
  canDeleteForEveryone: boolean; // the server also limits it to the sender and a short time
  onDelete: (scope: 'me' | 'everyone') => void;
  onClose: () => void;
}

export default function MessageActions({ visible, canDeleteForEveryone, onDelete, onClose }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  // keep the buttons as they were while the sheet fades away
  const everyone = useRef(canDeleteForEveryone);
  if (visible) everyone.current = canDeleteForEveryone;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={[styles.overlay, { backgroundColor: colors.backdrop }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <View style={[styles.sheet, { backgroundColor: colors.surface, paddingBottom: insets.bottom + 16 }]}>
          <Text style={[styles.title, { color: colors.text }]}>{t('flow.chat.deleteTitle')}</Text>
          {everyone.current ? (
            <Button title={t('flow.chat.deleteForEveryone')} onPress={() => onDelete('everyone')} />
          ) : null}
          <Button title={t('flow.chat.deleteForMe')} variant="outline" onPress={() => onDelete('me')} />
          <Button title={t('common.cancel')} variant="soft" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 16, gap: 10 },
  title: { fontFamily: fonts.bold, fontSize: 16, textAlign: 'center' },
});
