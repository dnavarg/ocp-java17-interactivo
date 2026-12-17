import { useEffect, useId, useRef } from 'react';

/**
 * Accessible native modal confirmation dialog.
 * Follows Modern Web Guidance: <dialog> + showModal(), closedby="any" + fallback,
 * autofocus on safe action, and returnValue cleanup on close.
 */
export default function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  onConfirm,
  onCancel,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Progressive fallback for browsers without native closedby="any" (e.g. Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return undefined;

    const isOutside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e) => {
      pressedOutside = isOutside(e);
    };
    const onUp = (e) => {
      if (pressedOutside && isOutside(e)) {
        dialog.close('');
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    const result = dialog.returnValue;
    dialog.returnValue = '';
    if (result === 'confirm') {
      onConfirm();
    } else {
      onCancel();
    }
  };

  return (
    <dialog
      ref={dialogRef}
      className="confirm-dialog"
      closedby="any"
      aria-labelledby={titleId}
      aria-describedby={descId}
      onClose={handleClose}
    >
      <h1 id={titleId} className="confirm-dialog-title">
        {title}
      </h1>
      <p id={descId} className="confirm-dialog-msg">
        {message}
      </p>
      <form method="dialog" className="confirm-dialog-actions">
        <button type="submit" value="cancel" className="btn-ghost" autoFocus>
          {cancelLabel}
        </button>
        <button type="submit" value="confirm" className="btn-danger">
          {confirmLabel}
        </button>
      </form>
    </dialog>
  );
}
