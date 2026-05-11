type ConfirmDialogProps = {
  isOpen: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: "danger" | "default";
  isProcessing?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function ConfirmDialog({
  isOpen,
  title,
  message,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  tone = "default",
  isProcessing = false,
  onCancel,
  onConfirm
}: ConfirmDialogProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <div className="dialog-backdrop" role="presentation">
      <div
        aria-describedby="confirm-dialog-description"
        aria-labelledby="confirm-dialog-title"
        aria-modal="true"
        className="dialog-card"
        role="dialog"
      >
        <div className="dialog-copy">
          <p className="eyebrow">Please Confirm</p>
          <h3 id="confirm-dialog-title">{title}</h3>
          <p className="muted-text" id="confirm-dialog-description">
            {message}
          </p>
        </div>

        <div className="dialog-actions">
          <button className="ghost-button" disabled={isProcessing} onClick={onCancel} type="button">
            {cancelLabel}
          </button>
          <button
            className={tone === "danger" ? "ghost-button danger-button" : "primary-button"}
            disabled={isProcessing}
            onClick={onConfirm}
            type="button"
          >
            {isProcessing ? "Working..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
