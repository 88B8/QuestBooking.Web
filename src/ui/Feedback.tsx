import type { ReactNode } from 'react'

export function Notice({ title, children, action, error = false }: {
  title: string; children?: ReactNode; action?: ReactNode; error?: boolean
}) {
  return (
    <div className={'notice' + (error ? ' notice-error' : '')} role={error ? 'alert' : 'status'}>
      <h3>{title}</h3>
      {children && <div className="notice-copy">{children}</div>}
      {action}
    </div>
  )
}

export function ErrorMessage({ children }: { children: ReactNode }) {
  return <p className="form-error" role="alert">{children}</p>
}
