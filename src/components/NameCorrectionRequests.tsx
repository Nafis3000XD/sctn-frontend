import { useCallback, useEffect, useState, type FormEvent } from 'react';
import api from '../lib/axios';
import {
  correctionError, reasonLabels, type CorrectionDecision, type NameQueue, type NameRequest, type NameVerification
} from '../lib/nameCorrections';

const button = 'rounded-lg border border-white/15 px-3 py-2 text-sm hover:bg-white/10 disabled:opacity-50';
const statuses = {
  PENDING: 'Awaiting review',
  NEEDS_INFORMATION: 'More information requested',
  APPROVED: 'Approved — awaiting source update',
  REJECTED: 'Rejected'
};
const eventLabels: Record<string, string> = {
  SUBMITTED: 'Submitted',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  NEEDS_INFORMATION: 'More information requested',
  INFORMATION_PROVIDED: 'Information provided'
};
const date = (value: string) => new Date(value).toLocaleString();

function Verification({ attempt }: { attempt: NameVerification }) {
  return (
    <div className="space-y-1 text-sm">
      <p>{attempt.riskReasons.map(reason => reasonLabels[reason] ?? reason).join(', ') || 'No additional risk signals'}</p>
      <p>{attempt.passwordAt ? 'Password verified ' + date(attempt.passwordAt) : 'No password recheck recorded'}</p>
      {attempt.deviceVerifiedAt && <p>Device verification passed at {date(attempt.deviceVerifiedAt)}</p>}
    </div>
  );
}

function RequestCard({ request, admin, onChange }: {
  request: NameRequest; admin: boolean; onChange: () => Promise<void>;
}) {
  const [reason, setReason] = useState('');
  const [decision, setDecision] = useState<CorrectionDecision>('APPROVED');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const canRespond = admin ? request.status === 'PENDING' : request.status === 'NEEDS_INFORMATION';

  async function respond(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      if (admin) await api.post('/admin/name-corrections/' + request.id + '/decision', { decision, reason });
      else await api.post('/citizen/name-corrections/' + request.id + '/information', { reason });
      setReason('');
      await onChange();
    } catch (err) {
      setError(correctionError(err, 'Could not save the response.').data?.message ?? '');
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="space-y-3 rounded-xl border border-white/10 bg-surface/50 p-4">
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-semibold">{request.currentName} → {request.proposedName}</h3>
          <p className="break-all text-xs text-text-muted">Request ID {request.id}</p>
        </div>
        <span className="text-sm font-semibold">{request.status === 'APPROVED' && request.appliedAt ? 'Applied' : statuses[request.status]}</span>
      </header>
      {request.attempt && (
        <>
          <p className={request.attempt.risk === 'HIGH' ? 'font-semibold text-warning' : 'text-sm'}>
            {request.attempt.risk} risk{request.attempt.flag ? ' · Security flag' : ''}
          </p>
          <Verification attempt={request.attempt} />
        </>
      )}
      <p className="whitespace-pre-wrap break-words text-sm">{request.reason}</p>
      <details className="text-sm">
        <summary className="cursor-pointer">Request history</summary>
        <ul className="mt-2 space-y-2">
          {request.events.map((event, index) => (
            <li key={event.createdAt + '-' + index} className="border-l border-white/20 pl-3">
              <p>{eventLabels[event.action] ?? event.action} · {date(event.createdAt)}</p>
              {event.actorId && <p className="break-all text-xs text-text-muted">Actor {event.actorId}</p>}
              {event.action !== 'SUBMITTED' && <p className="whitespace-pre-wrap break-words">{event.reason}</p>}
            </li>
          ))}
        </ul>
      </details>
      {canRespond && (
        <form className="space-y-3" onSubmit={respond}>
          {admin && (
            <label className="block text-sm">
              Decision
              <select className="mt-1 block rounded-lg border border-white/15 bg-background p-2" value={decision}
                onChange={event => setDecision(event.target.value as CorrectionDecision)}>
                <option value="APPROVED">Approve</option>
                <option value="REJECTED">Reject</option>
                <option value="NEEDS_INFORMATION">Request more information</option>
              </select>
            </label>
          )}
          <label className="block text-sm">
            {admin ? 'Reason for decision' : 'Additional information'}
            <textarea className="mt-1 block w-full rounded-lg border border-white/15 bg-background p-2"
              value={reason} onChange={event => setReason(event.target.value)} minLength={5} maxLength={1000} required />
          </label>
          {error && <p role="alert" className="text-sm text-danger">{error}</p>}
          <button className={button} disabled={busy}>{admin ? 'Record decision' : 'Send information'}</button>
        </form>
      )}
    </article>
  );
}

export default function NameCorrectionRequests({ admin = false, openCorrection }: {
  admin?: boolean; openCorrection?: () => void;
}) {
  const [queue, setQueue] = useState<NameQueue>();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      if (admin) {
        const { data } = await api.get<NameQueue>('/admin/name-corrections');
        setQueue(data);
      } else {
        const { data } = await api.get<NameRequest[]>('/citizen/name-corrections');
        setQueue({ requests: data, incompleteFlags: [] });
      }
      setError('');
    } catch (err) {
      setError(correctionError(err, 'Could not load name corrections.').data?.message ?? '');
    } finally {
      setLoading(false);
    }
  }, [admin]);

  useEffect(() => { void load(); }, [load]);

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Name spelling corrections</h2>
        <div className="flex flex-wrap gap-2">
          {openCorrection && <button type="button" className={button} onClick={openCorrection}>Request a name correction</button>}
          <button type="button" className={button} onClick={() => { void load(); }}>Refresh name corrections</button>
        </div>
      </header>
      {error && <p role="alert" className="text-danger">{error}</p>}
      {loading && <p role="status">Loading name corrections…</p>}
      {queue?.requests.length === 0 && <p className="text-sm text-text-muted">No submitted name corrections.</p>}
      {queue?.requests.map(request => <RequestCard key={request.id} request={request} admin={admin} onChange={load} />)}
      {!!queue?.incompleteFlags.length && (
        <section className="space-y-2">
          <h3 className="font-semibold">Incomplete high-risk attempts</h3>
          {queue.incompleteFlags.map(({ attempt, createdAt, expired }) => (
            <article key={attempt.id} className="space-y-2 rounded-lg border border-warning/25 p-3">
              <p className="break-all text-sm">Attempt {attempt.id} · Flagged {date(createdAt)}</p>
              <p className="text-sm text-warning">{expired ? 'Expired' : 'Awaiting verification'}</p>
              <Verification attempt={attempt} />
            </article>
          ))}
        </section>
      )}
    </section>
  );
}

