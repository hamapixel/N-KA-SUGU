import { useState, type FormEvent } from 'react';
import { ArrowLeft, ArrowRight, ShieldCheck, ShoppingBasket, Store, UserRound } from 'lucide-react';
import { authApi, type User } from './authApi';
import { localPhone, validPhone } from './phone';
import PasswordInput from './PasswordInput';
import './AuthPage.css';

export default function AuthPage({ admin = false, onAuthenticated }: { admin?: boolean; onAuthenticated: (user: User) => void }) {
  const [register, setRegister] = useState(false);
  const [role, setRole] = useState<'client' | 'merchant'>('client');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [otp, setOtp] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError('');
    if (!validPhone(phone)) { setError('Saisis un numéro de 8 chiffres.'); return; }
    setBusy(true);
    try {
      const credentials = { phone: localPhone(phone), password };
      const user = register && !admin ? await authApi.register({ ...credentials, name, role }) : await authApi.login({ ...credentials, ...(admin ? { otp } : {}) }, admin);
      setPassword('');
      setOtp('');
      onAuthenticated(user);
    } catch (err) { setError(err instanceof Error ? err.message : 'Une erreur est survenue.'); }
    finally { setBusy(false); }
  }

  function switchMode() { setRegister(!register); setError(''); setPassword(''); }

  return (
    <main className="account-page">
      <a className="account-back" href="/"><ArrowLeft size={19} /> Accueil</a>
      <section className="account-card" aria-labelledby="auth-title">
        <div className="account-emblem">{admin ? <ShieldCheck size={32} /> : <ShoppingBasket size={32} />}</div>
        <h1 id="auth-title">{admin ? 'Administration' : register ? 'Créer un compte' : 'Connexion'}</h1>
        {!admin && register && (
          <div className="account-roles" role="group" aria-label="Type de compte">
            <button type="button" disabled={busy} aria-pressed={role === 'client'} onClick={() => setRole('client')}><UserRound size={24} /> Client</button>
            <button type="button" disabled={busy} aria-pressed={role === 'merchant'} onClick={() => setRole('merchant')}><Store size={24} /> Commerçant</button>
          </div>
        )}
        <form className="account-form" onSubmit={submit}>
          {register && !admin && <label className="field">Nom complet<input className="auth-input" autoComplete="name" value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={100} required /></label>}
          <label className="field">Téléphone
            <div className="auth-input phone-input"><span aria-hidden="true">🇲🇱 +223</span><input type="tel" inputMode="tel" autoComplete="username" placeholder="76 12 34 56" value={phone} maxLength={32} onChange={e => setPhone(e.target.value)} required /></div>
          </label>
          <div className="field"><label htmlFor="auth-password">Mot de passe</label><PasswordInput id="auth-password" value={password} onChange={setPassword} newPassword={register && !admin}/></div>
          {register && <small>12 caractères minimum.</small>}
          {admin && <label className="field">Code de sécurité<input className="auth-input" value={otp} onChange={e => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))} autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{6}" required /></label>}
          {error && <p className="account-error" role="alert">{error}</p>}
          <button type="submit" className="primary-action" disabled={busy}>{busy ? 'Patiente…' : register ? 'Créer mon compte' : 'Se connecter'}<ArrowRight size={18} /></button>
        </form>
        {!admin && <button type="button" className="text-action" onClick={switchMode} disabled={busy}>{register ? 'Déjà un compte ? Se connecter' : 'Nouveau ? Créer un compte'}</button>}
      </section>
    </main>
  );
}
