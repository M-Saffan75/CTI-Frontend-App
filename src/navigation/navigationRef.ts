import { createNavigationContainerRef } from '@react-navigation/native';

export const navigationRef = createNavigationContainerRef<any>();

// A tapped push opens the Notifications screen; if the app is still starting, it waits until the navigator is ready
let pendingOpen = false;

export function openNotifications() {
  if (navigationRef.isReady()) {
    pendingOpen = false;
    navigationRef.navigate('Notifications');
  } else {
    pendingOpen = true;
  }
}

export function flushPendingNotificationOpen() {
  if (pendingOpen) openNotifications();
}
