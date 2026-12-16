import { useEffect, useId, useRef, useState } from 'react'

/**
 * The signed-in account in the header: a round button with the e-mail's initial that opens a small
 * panel with the full address and Sign out. Keeps the header narrow enough for phones. A guest (MVP guest
 * mode) has no Sign out: their sheets live only in this browser's guest account.
 */
export function AccountMenu({ email, onSignOut, guest = false }: { email: string; onSignOut: () => void; guest?: boolean }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return undefined
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const name = guest ? 'Guest' : email
  const initial = (name.trim()[0] ?? '?').toUpperCase()
  return (
    <div className="account-menu" ref={rootRef}>
      <button
        ref={buttonRef}
        type="button"
        className="account-button"
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={`Account: ${name}`}
        title={name}
        onClick={() => setOpen((o) => !o)}
      >
        {initial}
      </button>
      {open && (
        <div id={panelId} className="account-panel card" role="group" aria-label="Account">
          {guest ? (
            <p className="account-email">Guest in this browser</p>
          ) : (
            <>
              <p className="account-label">Signed in as</p>
              <p className="account-email">{email}</p>
              <button
                type="button"
                className="btn-sm"
                onClick={() => {
                  setOpen(false)
                  onSignOut()
                }}
              >
                Sign out
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )
}
