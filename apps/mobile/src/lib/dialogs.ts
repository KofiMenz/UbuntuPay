import { Alert, Platform } from 'react-native';

const browser = globalThis as unknown as {
  alert?: (message: string) => void;
  confirm?: (message: string) => boolean;
};

function run(action?: () => void | Promise<void>) {
  void action?.();
}

export function showInfo(title: string, message: string) {
  if (Platform.OS === 'web') {
    browser.alert?.(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}

export function showConfirm(input: {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void | Promise<void>;
}) {
  if (Platform.OS === 'web') {
    if (browser.confirm?.(`${input.title}\n\n${input.message}`)) run(input.onConfirm);
    return;
  }
  Alert.alert(input.title, input.message, [
    { text: input.cancelLabel ?? 'Cancel', style: 'cancel' },
    {
      text: input.confirmLabel ?? 'Confirm',
      style: input.destructive ? 'destructive' : 'default',
      onPress: () => run(input.onConfirm),
    },
  ]);
}
