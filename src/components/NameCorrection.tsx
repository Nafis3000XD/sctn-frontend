import { useEffect, useState, type FormEvent } from 'react';
import { browserSupportsWebAuthn, startAuthentication, startRegistration,
  type PublicKeyCredentialCreationOptionsJSON, type PublicKeyCredentialRequestOptionsJSON } from '@simplewebauthn/browser';
import { Link } from 'react-router-dom';
import api from '../lib/axios';
import { correctionError, isNameCorrectionIntent, type NameAttempt, type NameRequest } from '../lib/nameCorrections';

const endpoint = '/citizen/name-corrections/attempts';
const input = 'w-full rounded-lg border border-white/15 bg-background px-3 py-2';
const button = 'rounded-lg border border-primary-500/30 bg-primary-600/20 px-3 py-2 text-sm text-primary-300 disabled:opacity-50';
const label = 'block space-y-1 text-sm';

export default function NameCorrection({ autoStart, bangla, onSupport, onTrack }: {
  autoStart: boolean; bangla: boolean; onSupport: () => void; onTrack: () => void;
}) {
  const [attempt, setAttempt] = useState<NameAttempt>();
  const [busy, setBusy] = useState(autoStart);
  const [error, setError] = useState('');
  const [intent, setIntent] = useState('');
  const [enrollment, setEnrollment] = useState(false);
  const [enrolled, setEnrolled] = useState(false);
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [reason, setReason] = useState('');
  const [request, setRequest] = useState<NameRequest>();
  const text = (english: string, bn: string) => bangla ? bn : english;

  useEffect(() => {
    if (!autoStart) return;
    let active = true;
    api.post<NameAttempt>(endpoint).then(({ data }) => {
      if (active) setAttempt(data);
    }).catch(err => {
      if (active) setError(correctionError(err, 'Could not start the correction.').data?.message ?? '');
    }).finally(() => {
      if (active) setBusy(false);
    });
    return () => { active = false; };
  }, [autoStart]);

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (err) {
      const response = correctionError(err, 'Could not complete the step. Try again or contact Support.');
      if (response.data?.attempt) setAttempt(response.data.attempt);
      if (response.status === 410) setAttempt(undefined);
      setError(response.data?.message ?? 'Could not complete the step.');
    } finally {
      setBusy(false);
    }
  }

  function begin(event?: FormEvent) {
    event?.preventDefault();
    if (event && !isNameCorrectionIntent(intent)) {
      setError(text('Enter a name spelling correction or use the direct action.', 'নামের বানান সংশোধনের অনুরোধ লিখুন অথবা নিচের বোতামটি ব্যবহার করুন।'));
      return;
    }
    void run(async () => {
      const { data } = await api.post<NameAttempt>(endpoint);
      setAttempt(data);
    });
  }

  function confirmPassword(event: FormEvent) {
    event.preventDefault();
    const value = password;
    setPassword('');
    void run(async () => {
      if (enrollment) {
        const { data: optionsJSON } = await api.post<PublicKeyCredentialCreationOptionsJSON>(
          '/citizen/correction-passkeys/options', { password: value }
        );
        const response = await startRegistration({ optionsJSON });
        await api.post('/citizen/correction-passkeys/verify', response);
        setEnrollment(false);
        setEnrolled(true);
        return;
      }
      const { data } = await api.post<NameAttempt>(endpoint + '/' + attempt?.id + '/password', { password: value });
      setAttempt(data);
    });
  }

  function confirmDevice() {
    if (!attempt) return;
    void run(async () => {
      const path = endpoint + '/' + attempt.id + '/passkey';
      const { data: optionsJSON } = await api.post<PublicKeyCredentialRequestOptionsJSON>(path + '/options');
      const response = await startAuthentication({ optionsJSON });
      const { data } = await api.post<NameAttempt>(path + '/verify', response);
      setAttempt(data);
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!attempt) return;
    void run(async () => {
      const { data } = await api.post<NameRequest>(endpoint + '/' + attempt.id + '/submit', { proposedName: name, reason });
      setRequest(data);
      setName('');
      setReason('');
    });
  }

  return (
    <section className="space-y-4 p-4">
      <h5 className="font-semibold">{text('Name spelling correction', 'নামের বানান সংশোধন')}</h5>
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {enrolled && !attempt && <p role="status" className="text-sm text-success">{text('Passkey enrolled.', 'পাসকি নিবন্ধিত হয়েছে।')}</p>}
      {request ? (
        <div className="space-y-2" role="status">
          <p>{text('Request submitted for review.', 'অনুরোধ পর্যালোচনার জন্য জমা হয়েছে।')}</p>
          <p className="break-all text-sm">{text('Request ID', 'অনুরোধ আইডি')} {request.id}</p>
          <Link to="/citizen/changes" onClick={onTrack} className="text-primary-400 underline">{text('Track requests', 'অনুরোধের অবস্থা দেখুন')}</Link>
        </div>
      ) : !attempt && !enrollment ? (
        <div className="space-y-3">
          <form className="space-y-2" onSubmit={begin}>
            <label className={label}>
              <span>{text('How can we help?', 'কীভাবে সাহায্য করতে পারি?')}</span>
              <input className={input} value={intent} onChange={event => setIntent(event.target.value)} maxLength={300}
                placeholder="আমার নামে বানান ভুল আছে" required />
            </label>
            <button className={button} disabled={busy}>{text('Continue', 'এগিয়ে যান')}</button>
          </form>
          <button type="button" className={button} onClick={() => begin()} disabled={busy}>
            {text('Request a name correction', 'নাম সংশোধনের অনুরোধ করুন')}
          </button>
          {browserSupportsWebAuthn() && (
            <button type="button" className="block text-sm text-primary-400 underline" disabled={busy}
              onClick={() => { setError(''); setEnrollment(true); }}>
              {text('Set up a passkey', 'পাসকি সেট আপ করুন')}
            </button>
          )}
        </div>
      ) : enrollment || attempt?.step === 'PASSWORD' ? (
        <form className="space-y-3" onSubmit={confirmPassword}>
          <label className={label}>
            <span>{text('Current password', 'বর্তমান পাসওয়ার্ড')}</span>
            <input className={input} type="password" autoComplete="current-password" required
              value={password} onChange={event => setPassword(event.target.value)} />
          </label>
          <button className={button} disabled={busy}>{enrollment
            ? text('Verify and enroll passkey', 'যাচাই করে পাসকি নিবন্ধন করুন')
            : text('Verify password', 'পাসওয়ার্ড যাচাই করুন')}</button>
          {enrollment && <button type="button" className="ml-3 text-sm" disabled={busy}
            onClick={() => { setPassword(''); setEnrollment(false); }}>{text('Cancel', 'বাতিল')}</button>}
        </form>
      ) : attempt?.step === 'PASSKEY' ? (
        attempt.passkeyAvailable && browserSupportsWebAuthn() ? (
          <button type="button" className={button} disabled={busy} onClick={confirmDevice}>
            {text('Verify with passkey', 'পাসকি দিয়ে যাচাই করুন')}
          </button>
        ) : <p className="text-sm">{text('An enrolled passkey is unavailable. Use assisted verification.',
          'নিবন্ধিত পাসকি পাওয়া যাচ্ছে না। সহায়তাপ্রাপ্ত যাচাই ব্যবহার করুন।')}</p>
      ) : attempt?.step === 'FORM' ? (
        <form className="space-y-3" onSubmit={submit}>
          {attempt.deviceVerified && <p className="text-sm text-success">{text('Device verification passed.', 'ডিভাইস যাচাই সফল হয়েছে।')}</p>}
          <label className={label}>
            <span>{text('Current name', 'বর্তমান নাম')}</span>
            <input className={input} readOnly value={attempt.currentName ?? ''} />
          </label>
          <label className={label}>
            <span>{text('Proposed name', 'প্রস্তাবিত নাম')}</span>
            <input className={input} value={name} onChange={event => setName(event.target.value)} required maxLength={120} />
          </label>
          <label className={label}>
            <span>{text('Reason for correction', 'সংশোধনের কারণ')}</span>
            <textarea className={input} value={reason} onChange={event => setReason(event.target.value)} required minLength={5} maxLength={1000} />
          </label>
          <button className={button} disabled={busy}>{text('Submit for review', 'পর্যালোচনার জন্য জমা দিন')}</button>
        </form>
      ) : (
        <button type="button" className={button} onClick={() => begin()} disabled={busy}>{text('Restart verification', 'আবার যাচাই করুন')}</button>
      )}
      {attempt?.risk === 'HIGH' && !request && (
        <button type="button" className="text-sm text-primary-400 underline" onClick={onSupport}>
          {text('Request assisted verification', 'সহায়তাপ্রাপ্ত যাচাইয়ের অনুরোধ করুন')}
        </button>
      )}
    </section>
  );
}

