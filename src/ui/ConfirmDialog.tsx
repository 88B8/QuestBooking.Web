import { useEffect, useRef } from 'react'

export function ConfirmDialog({ title, description, confirm, busy, onClose, onConfirm }: {
  title: string; description: string; confirm: string; busy: boolean
  onClose: () => void; onConfirm: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => { dialog?.close() }
  }, [])
  return (
    <dialog ref={ref} className="confirm-dialog" onCancel={event => {
      event.preventDefault()
      if (!busy) onClose()
    }} aria-labelledby="confirm-title">
      <h2 id="confirm-title">{title}</h2>
      <p>{description}</p>
      <div className="button-row">
        <button type="button" className="button button-outline" autoFocus onClick={onClose} disabled={busy}>Назад</button>
        <button type="button" className="button button-primary" onClick={onConfirm} disabled={busy}>
          {busy ? 'Выполняем…' : confirm}
        </button>
      </div>
    </dialog>
  )
}
