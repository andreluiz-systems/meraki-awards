import { useScreenLock } from '../core/screenLock.js'

/** Aviso mostrado enquanto o telão está ocupado com uma animação de sorteio. */
export function ScreenLockNotice() {
  const locked = useScreenLock((s) => s.locked)
  if (!locked) return null
  return (
    <div className="notice warn">
      O telão está mostrando um sorteio. Os botões que trocam a tela voltam assim que a animação terminar.
    </div>
  )
}

export function Toggle({ checked, onChange, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className={`toggle ${checked ? 'on' : ''}`}
      onClick={() => onChange(!checked)}
    >
      <span className="toggle-knob" />
    </button>
  )
}

export function Field({ label, children, hint }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

export function OptionRow({ title, sub, children }) {
  return (
    <div className="option-row">
      <div>
        <div className="option-title">{title}</div>
        <div className="option-sub">{sub}</div>
      </div>
      <div className="option-control">{children}</div>
    </div>
  )
}

export function Card({ title, children, className = '', actions }) {
  return (
    <section className={`card ${className}`}>
      {(title || actions) && (
        <header className="card-head">
          {title && <h2>{title}</h2>}
          {actions}
        </header>
      )}
      {children}
    </section>
  )
}

export function Notice({ kind = 'info', children }) {
  if (!children) return null
  return <div className={`notice ${kind}`}>{children}</div>
}
