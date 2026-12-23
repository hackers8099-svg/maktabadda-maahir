import { Capacitor } from '@capacitor/core';

// Where the app runs: 'web' (website), 'android' (Play Store app) or 'ios' (App Store app).
export const platform = () => Capacitor.getPlatform();
export const isNative = () => Capacitor.isNativePlatform();

// Website: mobile money and cards.
const WEB_METHODS = [
  { id: 'evc', n: 'EVC Plus', c: '#00a651', s: 'EVC', kind: 'mobile' },
  { id: 'zaad', n: 'Zaad', c: '#0072bc', s: 'Z', kind: 'mobile' },
  { id: 'sahal', n: 'Sahal', c: '#f28c1e', s: 'S', kind: 'mobile' },
  { id: 'edahab', n: 'eDahab', c: '#c9971a', s: 'eD', kind: 'mobile' },
  { id: 'card', n: 'Visa / Master', c: '#1a1f71', s: '💳', kind: 'card' },
  { id: 'wallet', n: 'Apple / Google Pay', c: '#111', s: '⌁', kind: 'wallet' },
];

// Google Play and the App Store require their own billing for digital books
// sold inside the app, so the native apps show only the store.
export function paymentMethods() {
  if (!isNative()) return WEB_METHODS;
  const ios = platform() === 'ios';
  return [{ id: 'store', n: ios ? 'App Store' : 'Google Play', c: ios ? '#0a84ff' : '#01875f', s: ios ? '' : '▶', kind: 'store' }];
}

// The payment itself happens on the server: createOrder() in server/src/actions.php.
