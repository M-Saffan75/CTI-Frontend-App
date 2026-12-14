import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import fcmService from '@/services/fcmService';
import { navigationRef, openNotifications } from '@/navigation/navigationRef';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';

// A push that arrives while the app is open is not shown by Android, so show it here
const SHOW_MS = 4500;
const HIDE_ON = ['Notifications', 'ChatDetail'];

export default function PushBanner() {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState<{ title: string; body: string } | null>(null);
  const slide = useRef(new Animated.Value(-140)).current;
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = () => {
    if (timer.current) clearTimeout(timer.current);
    Animated.timing(slide, { toValue: -140, duration: 200, useNativeDriver: true }).start(() => setMsg(null));
  };

  useEffect(
    () =>
      fcmService.onMessageReceived(message => {
        const title = message.notification?.title || '';
        const body = message.notification?.body || '';
        if (!title && !body) return;
        if (HIDE_ON.includes(navigationRef.getCurrentRoute()?.name || '')) return;
        setMsg({ title, body });
        slide.setValue(-140);
        Animated.timing(slide, { toValue: 0, duration: 220, useNativeDriver: true }).start();
        if (timer.current) clearTimeout(timer.current);
        timer.current = setTimeout(hide, SHOW_MS);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  if (!msg) return null;
  return (
    <Animated.View
      style={[
        styles.wrap,
        { top: insets.top + 8, backgroundColor: colors.surface, borderColor: colors.border, transform: [{ translateY: slide }] },
      ]}>
      <Pressable
        onPress={() => {
          hide();
          openNotifications();
        }}>
        {msg.title ? <Text numberOfLines={1} style={[styles.title, { color: colors.text }]}>{msg.title}</Text> : null}
        {msg.body ? <Text numberOfLines={2} style={[styles.body, { color: colors.textMuted }]}>{msg.body}</Text> : null}
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  title: { fontFamily: fonts.bold, fontSize: 14 },
  body: { fontFamily: fonts.regular, fontSize: 13, marginTop: 2 },
});
