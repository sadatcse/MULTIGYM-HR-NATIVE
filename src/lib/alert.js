import { Alert as NativeAlert, Platform } from 'react-native';

// Drop-in for react-native's Alert. react-native-web's Alert.alert is a no-op,
// so on the web preview confirmations (Sign out, Withdraw, Complete) never
// showed and their buttons never ran. On web this falls back to the
// browser's confirm()/alert(); on phones it is the native dialog.
function webAlert(title, message, buttons) {
  const text = [title, message].filter(Boolean).join('\n\n');
  const list = Array.isArray(buttons) ? buttons : [];
  const cancel = list.find((b) => b.style === 'cancel');
  const actions = list.filter((b) => b.style !== 'cancel');

  if (actions.length === 0 || (actions.length === 1 && !cancel)) {
    globalThis.alert?.(text);
    actions[0]?.onPress?.();
    return;
  }
  // Two-choice dialog: OK runs the (last) action button, Cancel the cancel button.
  if (globalThis.confirm?.(text)) actions[actions.length - 1]?.onPress?.();
  else cancel?.onPress?.();
}

export const Alert = {
  alert: (title, message, buttons, options) =>
    Platform.OS === 'web' ? webAlert(title, message, buttons) : NativeAlert.alert(title, message, buttons, options),
};
