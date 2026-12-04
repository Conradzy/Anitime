'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import Script from 'next/script';
import { useRouter } from 'next/navigation';
import styles from './GoogleSignIn.module.css';

type CodeClient = { requestCode: () => void };
type GoogleApi = { accounts: { oauth2: {
  initCodeClient: (options: {
    client_id: string; scope: string; ux_mode: 'popup'; state: string;
    include_granted_scopes: boolean; select_account: boolean;
    callback: (response: { code?: string; state?: string; error?: string }) => void;
    error_callback: (error: { type: string }) => void;
  }) => CodeClient;
} } };
type NextStep = { step: 'link' | 'register'; email: string; name: string; credential: string };

export default function GoogleSignIn({ mode, initialRole, keepSignedIn }: { mode: 'login' | 'register'; initialRole: 'SELLER' | 'BUYER'; keepSignedIn: boolean }) {
  const router = useRouter();
  const codeClient = useRef<CodeClient | null>(null);
  const [opening, setOpening] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const inFlight = useRef(false);
  const nonce = useRef('');
  const handler = useRef<(credential: string) => void>(() => {});
  const [loaded, setLoaded] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [next, setNext] = useState<NextStep | null>(null);
  const [retry, setRetry] = useState(0);

  async function authenticate(credential: string, extra: object = {}, isCode = false) {
    if (inFlight.current) return;
    inFlight.current = true; setBusy(true); setError('');
    try {
      const response = await fetch('/api/auth/google', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...(isCode ? { code: credential } : { credential }), nonce: nonce.current, keepSignedIn, ...extra }) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Google sign-in failed. Please try again.');
      if (result.success) { router.replace(result.role === 'BUYER' ? '/seller-home' : '/dashboard'); router.refresh(); }
      else setNext({ step: result.step, email: result.email, name: result.name, credential: result.credential });
    } catch (err) { setError(err instanceof Error ? err.message : 'Could not connect. Please try again.'); }
    finally { inFlight.current = false; setBusy(false); }
  }
  useEffect(() => { handler.current = code => void authenticate(code, {}, true); });
  useEffect(() => {
    if (!loaded) return;
    const controller = new AbortController();
    async function initialize() {
      try {
        const response = await fetch('/api/auth/google', { cache: 'no-store', signal: controller.signal });
        const config = await response.json();
        if (!response.ok) throw new Error(config.error || 'Google sign-in is unavailable.');
        const google = (window as Window & { google?: GoogleApi }).google;
        if (controller.signal.aborted || !google) return;
        nonce.current = config.nonce;
        codeClient.current = google.accounts.oauth2.initCodeClient({
          client_id: config.clientId, scope: 'openid email profile', ux_mode: 'popup',
          state: config.nonce, include_granted_scopes: false, select_account: true,
          callback: result => {
            if (controller.signal.aborted) return;
            setOpening(false);
            if (result.error || !result.code || result.state !== config.nonce) {
              setError('Google sign-in was not completed. Please try again.');
              return;
            }
            handler.current(result.code);
          },
          error_callback: error => {
            if (controller.signal.aborted) return;
            setOpening(false);
            setError(error.type === 'popup_failed_to_open'
              ? 'Allow popups for AniTime, then try Google again.'
              : 'Google sign-in was closed. You can try again.');
          },
        });
        setReady(true);
      } catch (err) { if (!controller.signal.aborted) setError(err instanceof Error ? err.message : 'Unable to load Google sign-in.'); }
    }
    void initialize();
    return () => { controller.abort(); codeClient.current = null; };
  }, [loaded, mode, retry]);
  useEffect(() => {
    if (!next) return;
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, [next]);

  function restart() { setNext(null); setError(''); setReady(false); setRetry(value => value + 1); }

  return <div className={styles.root}>
    <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={() => setLoaded(true)} onError={() => setError('Google could not load. Check your connection or use email and password.')} />
    <button type="button" className={`${styles.googleButton} ${mode === 'register' ? styles.registerButton : ''}`}
      disabled={busy || opening || !ready} aria-busy={busy || opening}
      onClick={() => {
        if (!codeClient.current) return;
        setError(''); setOpening(true);
        try { codeClient.current.requestCode(); }
        catch { setOpening(false); setError('Google could not open. Please try again.'); }
      }}>
      <svg className={styles.googleLogo} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
        <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
        <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
        <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24s.92 7.54 2.56 10.78l7.97-6.19z" />
        <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.92 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
      </svg>
      <span>{opening ? 'Opening Google…' : mode === 'login' ? 'Sign in with Google' : 'Sign up with Google'}</span>
    </button>
    {!ready && !error && <small>Loading Google sign-in…</small>}
    {busy && <small role="status">Checking your Google account…</small>}
    {error && !next && <div role="alert" className={styles.error}>{error}<button type="button" onClick={restart}>Try again</button></div>}
    {next && createPortal(<dialog ref={dialog} className={styles.dialog} aria-labelledby="google-title" onCancel={event => { if (busy) event.preventDefault(); else setNext(null); }}>
      <form onSubmit={event => {
        event.preventDefault(); event.stopPropagation();
        const data = new FormData(event.currentTarget);
        void authenticate(next.credential, next.step === 'link' ? { password: data.get('password') } : {
          registration: { fullname: data.get('fullname'), businessname: data.get('businessname'), role: data.get('role'), products: data.getAll('products'), agreeTerms: data.get('agreeTerms') === 'on' },
        });
      }}>
        <h2 id="google-title">{next.step === 'link' ? 'Link your AniTime account' : 'Finish creating your account'}</h2>
        <p>{next.email}</p>
        {next.step === 'link' ? <>
          <p>Enter your existing AniTime password once to connect this Google account.</p>
          <label>AniTime password<input autoFocus name="password" type="password" autoComplete="current-password" required maxLength={256} /></label>
        </> : <>
          <label>Full name<input autoFocus name="fullname" defaultValue={next.name} autoComplete="name" required maxLength={120} /></label>
          <label>Business name (optional)<input name="businessname" autoComplete="organization" maxLength={160} /></label>
          <label>Account type<select name="role" defaultValue={initialRole}><option value="SELLER">Seller</option><option value="BUYER">Buyer</option></select></label>
          <fieldset><legend>Produce you sell or buy</legend>{['Coconut', 'Pineapple', 'Corn', 'Banana', 'Mango'].map(crop => <label className={styles.check} key={crop}><input type="checkbox" name="products" value={crop} />{crop}</label>)}</fieldset>
          <label className={styles.check}><input name="agreeTerms" type="checkbox" required />I agree to AniTime’s terms and privacy policy.</label>
        </>}
        {error && <p role="alert" className={styles.error}>{error}</p>}
        <div className={styles.actions}><button type="button" disabled={busy} onClick={restart}>Cancel</button><button type="submit" disabled={busy}>{busy ? 'Please wait…' : next.step === 'link' ? 'Link and sign in' : 'Create account'}</button></div>
      </form>
    </dialog>, document.body)}
  </div>;
}
