import { useState, type FormEvent } from 'react';
import api from '../../lib/axios';
import { correctionError, correctionPath, type CorrectionField, type CorrectionSummary } from '../../lib/corrections';

interface Preview {
  label: string;
  confirmation: string;
  originalValue: string | null;
  proposedValue: string;
  reason: string;
  hasEvidence: boolean;
}

export default function CorrectionForm({ field, citizenReference, onSubmitted }: {
  field: CorrectionField;
  citizenReference: string;
  onSubmitted: (request: CorrectionSummary) => void;
}) {
  const [value, setValue] = useState('');
  const [reason, setReason] = useState('');
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<Preview>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    if (file && file.size > 2 * 1024 * 1024) {
      setError('Supporting documents must be 2 MB or smaller.');
      return;
    }
    setPending(true);
    const form = new FormData();
    form.append('field', field.field);
    form.append('proposedValue', value);
    form.append('reason', reason);
    if (file) form.append('evidence', file);
    try {
      if (preview) {
        form.append('confirmation', preview.confirmation);
        const { data } = await api.post<CorrectionSummary>(correctionPath(false), form);
        onSubmitted(data);
      } else {
        const { data } = await api.post<Preview>(`${correctionPath(false)}/preview`, form);
        setPreview(data);
      }
    } catch (err) {
      setError(correctionError(err, 'The correction could not be saved. Check your connection and try again.'));
    } finally {
      setPending(false);
    }
  };

  return (
    <form className="space-y-3 border-t border-text/15 pt-3" onSubmit={submit}>
      <h3 className="font-semibold">{preview ? 'Confirm correction' : `${field.label} correction`}</h3>
      <dl className="grid grid-cols-1 gap-1 text-sm break-words">
        <dt className="text-text-muted">Citizen reference</dt><dd>{citizenReference}</dd>
        <dt className="text-text-muted">Current value</dt><dd>{(preview ? preview.originalValue : field.currentValue) || 'No value recorded'}</dd>
      </dl>
      {preview ? (
        <>
          <dl className="space-y-1 text-sm break-words">
            <dt className="text-text-muted">Requested value</dt><dd>{preview.proposedValue}</dd>
            <dt className="text-text-muted">Reason</dt><dd className="whitespace-pre-wrap">{preview.reason}</dd>
            <dt className="text-text-muted">Supporting document</dt><dd>{preview.hasEvidence ? 'Attached' : 'None attached'}</dd>
          </dl>
          <p className="text-sm text-text-muted">The form passed initial completeness and format checks. An administrator will assess the request and any evidence.</p>
        </>
      ) : (
        <>
          <label className="block space-y-1">
            <span>Requested {field.label.toLowerCase()}</span>
            <input className="correction-input" value={value} onChange={event => setValue(event.target.value)}
              type={field.kind === 'date' ? 'date' : 'text'} min={field.kind === 'date' ? '1900-01-01' : undefined}
              maxLength={field.kind === 'address' ? 400 : field.kind === 'identifier' ? 30 : 150} required />
          </label>
          <label className="block space-y-1">
            <span>Reason for correction</span>
            <textarea className="correction-input" value={reason} onChange={event => setReason(event.target.value)}
              required minLength={5} maxLength={1500} rows={3} />
          </label>
          <label className="block space-y-1">
            <span>Supporting document (optional)</span>
            <input className="correction-input text-xs" type="file" accept="application/pdf,image/jpeg,image/png"
              onChange={event => setFile(event.target.files?.[0])} />
            <span className="text-xs text-text-muted">{file?.name || 'PDF, JPG or PNG, up to 2 MB'}</span>
          </label>
        </>
      )}
      {error && <p className="text-danger-400" role="alert">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button className="correction-primary" disabled={pending}>
          {pending ? 'Checking…' : preview ? 'Confirm and submit' : 'Review correction'}
        </button>
        {preview && <button type="button" className="correction-button" disabled={pending} onClick={() => { setPreview(undefined); setError(''); }}>Edit form</button>}
      </div>
    </form>
  );
}
