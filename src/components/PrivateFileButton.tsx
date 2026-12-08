import { useState, type ReactNode } from 'react';
import api from '../lib/axios';

export default function PrivateFileButton({ path, className, title, children, onPreview, previewInTab }: {
  path: string;
  className: string;
  title?: string;
  children: ReactNode;
  previewInTab?: boolean;
  onPreview?: (url: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const open = async () => {
    const tab = previewInTab ? window.open('about:blank', '_blank') : null;
    if (tab) tab.opener = null;
    setBusy(true);
    setError(false);
    try {
      const { data, headers } = await api.get<Blob>(path, { responseType: 'blob' });
      const url = URL.createObjectURL(data);
      if (onPreview) {
        onPreview(url);
        return;
      }
      if (tab) {
        tab.location.replace(url);
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
        return;
      }
      const link = document.createElement('a');
      link.href = url;
      link.download = String(headers['content-disposition'] ?? '').match(/filename="([\w.-]+)"/)?.[1] ?? 'document';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      tab?.close();
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className="inline-flex min-w-0 flex-col gap-1">
      <button type="button" title={title} aria-label={title} className={className} disabled={busy} onClick={() => void open()}>
        {busy ? 'Loading…' : children}
      </button>
      {error && <span role="alert" className="text-xs text-danger-400">File unavailable.</span>}
    </span>
  );
}
