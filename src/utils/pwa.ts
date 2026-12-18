export function isStandaloneMode(
  matchMediaStandalone: boolean,
  navigatorStandalone?: boolean
): boolean {
  return Boolean(matchMediaStandalone || navigatorStandalone === true);
}

export function isIOSOrIPadOS(
  userAgent: string,
  platform: string,
  maxTouchPoints: number
): boolean {
  const ua = userAgent.toLowerCase();
  const isLegacyIOS = /iphone|ipad|ipod/.test(ua);
  const isModernIPadOS = platform === 'MacIntel' && maxTouchPoints > 1;
  return isLegacyIOS || isModernIPadOS;
}

export function shouldSuppressContextMenu(
  targetTagName: string,
  isContentEditable = false
): boolean {
  if (isContentEditable) return false;
  const tag = targetTagName.toUpperCase();
  return tag !== 'INPUT' && tag !== 'TEXTAREA';
}

export function installNativeIPadGuards(
  win: Window = window,
  doc: Document = document
): () => void {
  const preventGesture = (e: Event) => {
    e.preventDefault();
  };

  const handleContextMenu = (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;
    if (shouldSuppressContextMenu(target.tagName, target.isContentEditable)) {
      e.preventDefault();
    }
  };

  // Block Safari's outer-page pinch zoom while PointerEvents still drive canvas zoom
  win.addEventListener('gesturestart', preventGesture, { passive: false });
  win.addEventListener('gesturechange', preventGesture, { passive: false });
  win.addEventListener('gestureend', preventGesture, { passive: false });
  doc.addEventListener('contextmenu', handleContextMenu);

  return () => {
    win.removeEventListener('gesturestart', preventGesture);
    win.removeEventListener('gesturechange', preventGesture);
    win.removeEventListener('gestureend', preventGesture);
    doc.removeEventListener('contextmenu', handleContextMenu);
  };
}
