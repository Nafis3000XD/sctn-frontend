import { useSearchParams } from 'react-router-dom';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { RefreshCw, X } from 'lucide-react';
import api from '../../lib/axios';
import { correctionError, correctionPath, dateTime, downloadEvidence, statusLabels,
  type CorrectionPage, type CorrectionStatus, type CorrectionSummary } from '../../lib/corrections';

function Status({ status }: { status: CorrectionStatus }) {
  const color = { PENDING_REVIEW: 'bg-warning-500/15', APPROVED: 'bg-success-500/15', REJECTED: 'bg-danger-500/15' }[status];
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold ${color}`}>{statusLabels[status]}</span>;
}

function CorrectionDetails({ id, admin, onClose, onReviewed }: {
  id: string;
  admin: boolean;
  onClose: () => void;
  onReviewed: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [item, setItem] = useState<CorrectionSummary>();
  const [decision, setDecision] = useState<'APPROVED' | 'REJECTED'>();
  const [note, setNote] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api.get<CorrectionSummary>(`${correctionPath(admin)}/${encodeURIComponent(id)}`, { signal: controller.signal })
      .then(({ data }) => setItem(data))
      .catch(error => {
        if (!controller.signal.aborted) setError(correctionError(error, 'Could not load this request.'));
      });
    return () => controller.abort();
  }, [id, admin]);

  const review = async (event: FormEvent) => {
    event.preventDefault();
    if (!decision) return;
    setError('');
    setBusy(true);
    try {
      const { data } = await api.post<CorrectionSummary>(`${correctionPath(true)}/${encodeURIComponent(id)}/review`, { decision, note });
      setItem(data);
      setDecision(undefined);
      onReviewed();
    } catch (err) {
      setError(correctionError(err, 'The review could not be saved. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const download = async () => {
    setError('');
    setDownloading(true);
    try {
      await downloadEvidence(id, admin);
    } catch {
      setError('The supporting document could not be downloaded. Refresh and try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <dialog ref={dialog} aria-labelledby="correction-details-title" onClose={onClose}
      onCancel={event => { if (busy) event.preventDefault(); }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[min(40rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border border-text/20 bg-surface p-4 text-text shadow-2xl backdrop:bg-black/60 sm:p-6">
      <header className="mb-4 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 id="correction-details-title" className="text-xl font-bold">{item?.label ?? 'Correction request'}</h2>
          <p className="break-all text-xs text-text-muted">{id}</p>
        </div>
        <button type="button" className="correction-button" aria-label="Close request details"
          disabled={busy} onClick={() => dialog.current?.close()}><X size={18} /></button>
      </header>
      {!item && !error && <p role="status">Loading request…</p>}
      {item && (
        <div className="space-y-4">
          <Status status={item.status} />
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-text-muted">Citizen reference</dt><dd className="break-all">{item.citizenReference}</dd></div>
            <div><dt className="text-text-muted">Submitted</dt><dd>{dateTime(item.createdAt)}</dd></div>
            <div className="rounded-lg bg-background p-3"><dt className="text-text-muted">Current value at submission</dt><dd className="break-words">{item.originalValue || 'No value recorded'}</dd></div>
            <div className="rounded-lg bg-background p-3"><dt className="text-text-muted">Requested value</dt><dd className="break-words">{item.proposedValue}</dd></div>
            <div className="sm:col-span-2"><dt className="text-text-muted">Reason</dt><dd className="whitespace-pre-wrap break-words">{item.reason}</dd></div>
            {item.reviewedAt && <div><dt className="text-text-muted">Reviewed</dt><dd>{dateTime(item.reviewedAt)}</dd></div>}
            {admin && item.reviewedBy && <div><dt className="text-text-muted">Reviewer account reference</dt><dd className="break-all">{item.reviewedBy}</dd></div>}
            {item.reviewNote && <div className="sm:col-span-2"><dt className="text-text-muted">Reviewer note</dt><dd className="whitespace-pre-wrap break-words">{item.reviewNote}</dd></div>}
          </dl>
          {item.hasEvidence ? <button type="button" className="correction-button" disabled={downloading} onClick={() => void download()}>
            {downloading ? 'Downloading…' : 'Download supporting document'}
          </button> : <p className="text-sm text-text-muted">No supporting document attached.</p>}
          {admin && (
            <section className="space-y-2 rounded-xl border border-text/15 p-3 text-sm">
              <h3 className="font-semibold">System checks at submission</h3>
              <ul className="list-disc space-y-1 pl-5 text-text-muted">
                <li>Active authenticated session and citizen record ownership confirmed.</li>
                <li>{item.verification === 'SIMULATED_DEMO' ? 'Sensitive-field check used simulated demo verification.' : 'Signed-in account verification was sufficient for this field.'}</li>
                <li>Form completeness and format checks passed. No identical pending request was found.</li>
                <li>{item.ipChanged === null ? 'Login IP comparison unavailable.' : item.ipChanged ? 'IP differed from login. Consider this context during review.' : 'IP matched the login session.'}</li>
              </ul>
              <p>Review the evidence and assess the requested change before making a decision.</p>
            </section>
          )}
          {admin && item.status === 'PENDING_REVIEW' && (
            decision ? <form onSubmit={review} className="space-y-3 rounded-xl border border-text/15 p-3">
              <h3 className="font-bold">{decision === 'APPROVED' ? 'Confirm approval' : 'Confirm rejection'}</h3>
              <p className="text-sm text-text-muted">{decision === 'APPROVED' ? 'Approval applies the requested value to the citizen record.' : 'The citizen will see the rejection reason in the portal.'}</p>
              <label className="block space-y-1"><span>{decision === 'REJECTED' ? 'Rejection reason' : 'Note for the citizen (optional)'}</span>
                <textarea value={note} onChange={event => setNote(event.target.value)} className="correction-input" rows={3}
                  required={decision === 'REJECTED'} minLength={decision === 'REJECTED' ? 5 : undefined} maxLength={1500} />
              </label>
              <div className="flex flex-wrap gap-2">
                <button className="correction-primary" disabled={busy}>{busy ? 'Saving…' : decision === 'APPROVED' ? 'Approve and apply' : 'Reject request'}</button>
                <button type="button" className="correction-button" disabled={busy} onClick={() => { setDecision(undefined); setNote(''); setError(''); }}>Cancel</button>
              </div>
            </form> : <div className="flex gap-2">
              <button type="button" className="correction-primary" onClick={() => setDecision('APPROVED')}>Approve</button>
              <button type="button" className="correction-button" onClick={() => setDecision('REJECTED')}>Reject</button>
            </div>
          )}
        </div>
      )}
      {error && <p role="alert" className="mt-3 text-danger-400">{error}</p>}
    </dialog>
  );
}

export default function CorrectionRequests({ admin, onStart, revision = 0 }: { admin: boolean; onStart?: () => void; revision?: number }) {
  const [items, setItems] = useState<CorrectionSummary[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [query, setQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [params, setParams] = useSearchParams();
  const selected = params.get('request');
  const setSelected = (id?: string) => setParams(previous => {
    const next = new URLSearchParams(previous);
    if (id) next.set('request', id);
    else next.delete('request');
    return next;
  }, { replace: true });
  const invalidate = () => setRefresh(value => value + 1);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    api.get<CorrectionPage>(correctionPath(admin), {
      signal: controller.signal, params: { q: activeQuery || undefined, status: status || undefined, sort, page },
    }).then(({ data }) => {
      setItems(data.items);
      setHasMore(data.hasMore);
    }).catch(error => {
      if (!controller.signal.aborted) setError(correctionError(error, 'Could not load correction requests. Try refreshing.'));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [admin, activeQuery, status, sort, page, refresh, revision]);

  return (
    <section className="glass-card space-y-5 rounded-2xl p-3 sm:p-6">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold sm:text-2xl">{admin ? 'Citizen Information Correction Requests' : 'My Correction Requests'}</h1>
          <p className="mt-1 text-sm text-text-muted">{admin ? 'Review proposed changes and supporting documents.' : 'Track administrative decisions on your submitted corrections.'}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="correction-button gap-2" onClick={invalidate} disabled={loading}><RefreshCw size={16} /> Refresh</button>
          {onStart && <button type="button" className="correction-primary" onClick={onStart}>Start a correction</button>}
        </div>
      </header>
      <div className="flex flex-wrap items-end gap-3 text-sm">
        {admin && (
          <>
            <form className="flex max-w-full items-end gap-2" onSubmit={event => { event.preventDefault(); setPage(1); setActiveQuery(query.trim()); }}>
              <label className="block min-w-0 space-y-1">
                <span>Request ID or citizen reference</span>
                <input className="correction-input" maxLength={80} value={query} onChange={event => setQuery(event.target.value)} />
              </label>
              <button className="correction-button">Search</button>
            </form>
            <label className="block space-y-1">
              <span>Status</span>
              <select className="correction-input" value={status} onChange={event => { setPage(1); setStatus(event.target.value); }}>
                <option value="">All statuses</option>
                {Object.entries(statusLabels).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
              </select>
            </label>
          </>
        )}
        <label className="block space-y-1">
          <span>Sort</span>
          <select className="correction-input" value={sort} onChange={event => { setPage(1); setSort(event.target.value); }}>
            <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
          </select>
        </label>
      </div>
      {loading ? <p role="status">Loading correction requests…</p> : error ? <p role="alert" className="text-danger-400">{error}</p> : items.length === 0 ? (
        <p className="text-text-muted">{page === 1 ? 'No correction requests found.' : 'No requests on this page.'}</p>
      ) : (
        <ul className="space-y-3">
          {items.map(item => (
            <li key={item.id} className="grid items-start gap-3 rounded-xl border border-text/15 bg-background/50 p-3 lg:grid-cols-[1fr_auto]">
              <div className="min-w-0 space-y-2 text-sm">
                <div className="flex flex-wrap items-center gap-2"><h2 className="font-semibold">{item.label}</h2><Status status={item.status} /></div>
                <p className="break-all text-xs text-text-muted">{item.id}</p>
                {admin && <dl className="grid grid-cols-1 gap-2 break-words sm:grid-cols-3">
                  <div><dt className="text-text-muted">Citizen reference</dt><dd>{item.citizenReference}</dd></div>
                  <div><dt className="text-text-muted">Current at submission</dt><dd>{item.originalValue || 'None recorded'}</dd></div>
                  <div><dt className="text-text-muted">Requested</dt><dd>{item.proposedValue}</dd></div>
                </dl>}
                <p className="text-xs text-text-muted">Submitted {dateTime(item.createdAt)} · Updated {dateTime(item.updatedAt)}</p>
              </div>
              <button type="button" className="correction-button w-fit text-sm"
                aria-label={`${admin ? 'Review' : 'View'} ${item.label} request ${item.id}`}
                onClick={() => setSelected(item.id)}>{admin ? 'Review request' : 'View details'}</button>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || hasMore) && <nav aria-label="Correction request pages" className="flex flex-wrap items-center gap-3 text-sm">
        <button className="correction-button" disabled={page === 1 || loading} onClick={() => setPage(value => value - 1)}>Previous</button>
        <span>Page {page}</span>
        <button className="correction-button" disabled={!hasMore || loading} onClick={() => setPage(value => value + 1)}>Next</button>
      </nav>}
      {selected && <CorrectionDetails key={selected} id={selected} admin={admin} onClose={() => setSelected(undefined)} onReviewed={invalidate} />}
    </section>
  );
}
