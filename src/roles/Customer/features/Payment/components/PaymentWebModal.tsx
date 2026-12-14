import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { useTranslation } from 'react-i18next';

import ConfirmModal from '@/components/ConfirmModal';
import KeyboardSafeView from '@/components/KeyboardSafeView';
import ErrorState from '@/components/states/ErrorState';
import { useTheme } from '@/theme/ThemeContext';
import { fonts } from '@/theme/fonts';

interface Props<T> {
  url: string; // Iyzico hosted checkout page; empty = closed
  read: (url: string) => T | null; // recognises the page the server sends the customer back to
  onFinish: (result: T | null) => void;
}

// Card details and 3D Secure live inside this page only. Nothing typed here is read by the app.
export default function PaymentWebModal<T>({ url, read, onFinish }: Props<T>) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [leaving, setLeaving] = useState(false);
  const [failed, setFailed] = useState(false);
  const done = useRef(false);

  useEffect(() => {
    if (url) {
      done.current = false;
      setFailed(false);
      setLeaving(false);
    }
  }, [url]);

  const finish = (result: T | null) => {
    if (done.current) return;
    done.current = true;
    setLeaving(false);
    onFinish(result);
  };

  // true = let the web view load it
  const allow = (target: string) => {
    const result = read(target);
    if (result) {
      finish(result);
      return false;
    }
    if (/^(https?|about|data|blob):/i.test(target)) return true;
    // bank apps used for 3D Secure open through their own links
    Linking.openURL(target).catch(() => {});
    return false;
  };

  return (
    <Modal visible={Boolean(url)} animationType="slide" onRequestClose={() => setLeaving(true)}>
      <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
        <View style={[styles.header, { borderBottomColor: colors.border }]}>
          <Text style={[styles.title, { color: colors.text }]} numberOfLines={1}>
            {t('flow.pay.pageTitle')}
          </Text>
          <Pressable onPress={() => setLeaving(true)} hitSlop={12}>
            <Text style={[styles.close, { color: colors.primary }]}>{t('common.cancel')}</Text>
          </Pressable>
        </View>
        <KeyboardSafeView>
          <View style={[styles.screen, { paddingBottom: insets.bottom }]}>
            {failed ? (
              <ErrorState fullScreen error={t('flow.pay.pageFailed')} onRetry={() => finish(null)} />
            ) : url ? (
              <WebView
                source={{ uri: url }}
                originWhitelist={['*']}
                onShouldStartLoadWithRequest={request => allow(request.url)}
                onNavigationStateChange={state => {
                  const result = read(state.url);
                  if (result) finish(result);
                }}
                onError={event => {
                  // the website we are sent back to may be unreachable: its address is still the answer
                  const result = read(event.nativeEvent.url);
                  if (result) finish(result);
                  else setFailed(true);
                }}
                javaScriptEnabled
                domStorageEnabled
                thirdPartyCookiesEnabled
                sharedCookiesEnabled
                setSupportMultipleWindows={false}
                startInLoadingState
                renderLoading={() => (
                  <ActivityIndicator size="large" color={colors.primary} style={styles.loading} />
                )}
              />
            ) : null}
          </View>
        </KeyboardSafeView>
      </View>
      <ConfirmModal
        visible={leaving}
        title={t('flow.pay.leaveTitle')}
        message={t('flow.pay.leaveBody')}
        confirmText={t('flow.pay.leave')}
        cancelText={t('flow.pay.stay')}
        onConfirm={() => finish(null)}
        onCancel={() => setLeaving(false)}
      />
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  header: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1 },
  title: { flex: 1, fontFamily: fonts.bold, fontSize: 16 },
  close: { fontFamily: fonts.bold, fontSize: 14 },
  loading: { ...StyleSheet.absoluteFill },
});
