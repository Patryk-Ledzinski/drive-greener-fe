import { useId, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { errorKey, type Operation } from '../i18n/errors'
import { useFormats } from '../i18n/useFormats'

export function Section({ id, title, description, children }: {
  id: string; title: string; description: string; children: ReactNode
}) {
  return <section className="panel" aria-labelledby={id}>
    <h2 id={id}>{title}</h2>
    <p className="muted section-description">{description}</p>
    {children}
  </section>
}

export function Message({ children }: { children: ReactNode }) {
  return <p className="message" role="status">{children}</p>
}

export function ErrorMessage({ operation, error, retry }: {
  operation: Operation; error: unknown; retry?: () => void
}) {
  const { t } = useTranslation()
  return <div className="message error" role="alert">
    <span>{t(errorKey(operation, error))}</span>
    {retry && <button className="secondary" type="button" onClick={retry}>{t('common.retry')}</button>}
  </div>
}

export function DurationPicker({ hours, onChange }: { hours: number; onChange: (hours: number) => void }) {
  const { t } = useTranslation()
  const format = useFormats()
  const name = useId()
  return <fieldset>
    <legend>{t('common.duration')}</legend>
    <div className="duration-grid">
      {[1, 2, 3, 4, 5, 6].map(value =>
        <label className="duration" key={value}>
          <input type="radio" name={name} checked={hours === value} onChange={() => onChange(value)} />
          <span>{format.hours(value)}</span>
        </label>,
      )}
    </div>
  </fieldset>
}
