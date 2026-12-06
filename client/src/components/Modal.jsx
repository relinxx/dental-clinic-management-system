import { useEffect, useRef } from "react";

export default function Modal({ isOpen, title, onClose, children, maxWidth = 560 }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (isOpen && !dialog.open) {
      dialog.showModal();
    } else if (!isOpen && dialog.open) {
      dialog.close();
    }
  }, [isOpen]);

  function handleBackdropClick(e) {
    if (e.target === dialogRef.current) {
      onClose();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="modal-dialog"
      style={{ maxWidth: `${maxWidth}px` }}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={handleBackdropClick}
      aria-labelledby="modal-heading"
    >
      {isOpen ? (
        <div className="modal-surface">
          <div className="modal-header">
            <h2 id="modal-heading">{title}</h2>
            <button
              type="button"
              className="icon-close-btn"
              onClick={onClose}
              aria-label="Close modal"
            >
              ×
            </button>
          </div>
          <div className="modal-body">{children}</div>
        </div>
      ) : null}
    </dialog>
  );
}
