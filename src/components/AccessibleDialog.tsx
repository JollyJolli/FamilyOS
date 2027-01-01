import { useEffect, useId, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

export function AccessibleDialog({ title, closeLabel, onClose, children, wide = false }: {
  title: string; closeLabel: string; onClose: () => void; children: ReactNode; wide?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const node = dialog.current;
    const trigger = document.activeElement;
    if (!node) return;
    node.showModal();
    return () => {
      node.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true });
    };
  }, []);
  return <dialog ref={dialog} className={'help-dialog preferences-dialog' + (wide ? ' directory-dialog' : '')}
    aria-labelledby={titleId} onCancel={event => { event.preventDefault(); onClose(); }}>
    <div className="help-top">
      <h2 id={titleId}>{title}</h2>
      <button className="icon-button" type="button" aria-label={closeLabel} onClick={onClose}><X size={18} /></button>
    </div>
    {children}
  </dialog>;
}
