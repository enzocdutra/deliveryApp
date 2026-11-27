import { useEffect, useRef } from 'react';

export function useStoreDialog(isOpen) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!isOpen || !dialog) return;
    const trigger = document.activeElement;
    dialog.showModal();
    let disposed = false;
    let clean;
    if (dialog.closest('.storefront-redesign') && window.matchMedia('(prefers-reduced-motion: no-preference)').matches) {
      import('../storefront/motion').then(({ mountDialogMotion }) => {
        if (!disposed && dialog.open) clean = mountDialogMotion(dialog);
      }).catch(() => {});
    }
    return () => {
      disposed = true;
      clean?.();
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, [isOpen]);
  return ref;
}

