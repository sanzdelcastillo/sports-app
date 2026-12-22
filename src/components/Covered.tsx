import type { ReactNode } from 'react'

/** Stands in for something that would give a result away, with a way past it for a fan who doesn't mind. */
export function Covered({ title, body, action, onShow, children }: { title: string; body: string; action: string; onShow: () => void; children?: ReactNode }) {
  return (
    <div className="card covered">
      <strong>{title}</strong>
      <p>{body}</p>
      {children}
      <button type="button" className="cta secondary" onClick={onShow}>
        {action}
      </button>
    </div>
  )
}
