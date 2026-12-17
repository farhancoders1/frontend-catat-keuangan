import { Button } from "./button";
import { Modal } from "./modal";

export function ConfirmDialog({ open, title, description, confirmLabel, loading, onConfirm, onClose }: {
  open: boolean; title: string; description: string; confirmLabel: string; loading?: boolean;
  onConfirm: () => void; onClose: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title}>
      <p className="text-sm text-slate-600">{description}</p>
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Batal</Button>
        <Button variant="danger" loading={loading} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </Modal>
  );
}
