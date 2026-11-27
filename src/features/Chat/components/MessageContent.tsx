import { Image, Linking, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { ChatMessageItem } from '@/services/chatApi';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';
import { formatDuration } from '../utils/chatRules';

// The body of one chat message other than a quotation: text, deleted, picture, voice, video or file
export default function MessageContent({
  message,
  onOpenFailed,
  onLongPress,
}: {
  message: ChatMessageItem;
  onOpenFailed: () => void;
  onLongPress?: () => void;
}) {
  const { t } = useTranslation();
  const { colors } = useTheme();

  if (message.deletedForEveryone) {
    return <Text style={[styles.deleted, { color: colors.textMuted }]}>{t('flow.chat.deleted')}</Text>;
  }

  const url = message.mediaUrl || '';
  const open = () => {
    Linking.openURL(url).catch(onOpenFailed);
  };
  const name = message.fileName || '';
  const isImage =
    Boolean(url) &&
    (message.messageType === 'image' || Boolean(message.thumbnailUrl) || /\.(jpe?g|png|webp|gif|heic)(\?|$)/i.test(url));
  const kind =
    message.messageType === 'voice' ? 'voice' : message.messageType === 'video' ? 'video' : 'file';

  return (
    <View style={styles.wrap}>
      {message.replyTo?.content ? (
        <View style={[styles.reply, { borderLeftColor: colors.primary, backgroundColor: colors.surfaceAlt }]}>
          <Text style={[styles.replyText, { color: colors.textMuted }]} numberOfLines={2}>
            {message.replyTo.content}
          </Text>
        </View>
      ) : null}
      {url ? (
        isImage ? (
          <TouchableOpacity activeOpacity={0.85} onPress={open} onLongPress={onLongPress}>
            <Image source={{ uri: message.thumbnailUrl || url }} style={[styles.image, { backgroundColor: colors.surfaceAlt }]} />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity activeOpacity={0.7} onPress={open} onLongPress={onLongPress}>
            <Text style={[styles.file, { color: colors.primary }]}>
              {kind === 'voice'
                ? `▶  ${t('flow.chat.voice')}  ${formatDuration(message.duration)}`
                : `${t(`flow.chat.${kind}`)}${name ? `: ${name}` : ''}`}
            </Text>
          </TouchableOpacity>
        )
      ) : null}
      {message.content ? <Text style={[styles.text, { color: colors.text }]}>{message.content}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 6 },
  text: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 21 },
  deleted: { fontFamily: fonts.regular, fontSize: 13, fontStyle: 'italic' },
  reply: { borderLeftWidth: 3, borderRadius: 6, paddingHorizontal: 8, paddingVertical: 4 },
  replyText: { fontFamily: fonts.regular, fontSize: 12 },
  image: { width: 200, height: 200, borderRadius: 10 },
  file: { fontFamily: fonts.bold, fontSize: 13, paddingVertical: 4 },
});
