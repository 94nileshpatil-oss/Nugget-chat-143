export type PrivateCaptureTriggerType =
  | 'keyboard-shortcut'
  | 'system-share'
  | 'screen-capture'
  | 'multi-touch-gesture'
  | 'native-screenshot'
  | 'app-switch-blur'
  | 'clipboard-copy';

export interface PrivateCaptureTriggerDetail {
  type: PrivateCaptureTriggerType;
  reason: string;
  timestampMs: number;
}

export const PRIVATE_SECURITY_TRIGGER_EVENT = 'nugget:private-room-security-trigger';

export function emitPrivateSecurityTrigger(
  type: PrivateCaptureTriggerType,
  reason: string
): void {
  if (typeof window === 'undefined') return;
  const detail: PrivateCaptureTriggerDetail = {
    type,
    reason,
    timestampMs: Date.now(),
  };
  window.dispatchEvent(new CustomEvent<PrivateCaptureTriggerDetail>(PRIVATE_SECURITY_TRIGGER_EVENT, { detail }));
}

export function detectScreenshotKeyboardTrigger(event: KeyboardEvent): {
  triggered: boolean;
  shouldPreventDefault: boolean;
  reason: string;
} {
  const key = (event.key || '').toLowerCase();
  const code = (event.code || '').toLowerCase();

  // Hardware PrintScreen (Windows / Linux / ChromeOS)
  if (event.key === 'PrintScreen' || code === 'printscreen' || key === 'snapshot') {
    return {
      triggered: true,
      shouldPreventDefault: true,
      reason: 'Print Screen key detected — Private stage temporarily obfuscated.',
    };
  }

  // macOS Screenshot shortcuts: Cmd+Shift+3 / 4 / 5 / 6
  if (event.metaKey && event.shiftKey && ['3', '4', '5', '6'].includes(key)) {
    return {
      triggered: true,
      shouldPreventDefault: false,
      reason: 'macOS screenshot shortcut detected — Private stage temporarily obfuscated.',
    };
  }

  // Windows Snipping Tool / Game Bar / Browser Screen Capture shortcuts
  if (
    (event.metaKey && event.shiftKey && key === 's') ||
    (event.metaKey && event.altKey && key === 'r') ||
    (event.ctrlKey && event.shiftKey && ['s', '5', 'f5'].includes(key)) ||
    ((event.metaKey || event.ctrlKey) && key === 'p')
  ) {
    return {
      triggered: true,
      shouldPreventDefault: key === 'p' || (event.ctrlKey && event.shiftKey && key === 's'),
      reason: 'Capture or print shortcut detected — Private stage temporarily obfuscated.',
    };
  }

  // ChromeOS Show Windows / Screenshot key (F13 / LaunchOverview)
  if (key === 'f13' || (event.ctrlKey && code === 'f5')) {
    return {
      triggered: true,
      shouldPreventDefault: false,
      reason: 'Screen capture shortcut detected — Private stage temporarily obfuscated.',
    };
  }

  return {
    triggered: false,
    shouldPreventDefault: false,
    reason: '',
  };
}
