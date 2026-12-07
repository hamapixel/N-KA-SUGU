import { useState, type FormEvent } from 'react';
import { ArrowLeft, LogOut, ShieldCheck, Store, UserRound } from 'lucide-react';
import { authApi, type User } from './authApi';
import PasswordInput from './PasswordInput';
import './AuthPage.css';

export default function ProfilePage({ user, onUser, onLogout }: { user: User; onUser: (user: User) => void; onLogout: () => void }) {
  const [name, setName] = useState(user.name);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError(''); setMessage('');
    try { await action(); } catch (err) { setError(err instanceof Error ? err.message : 'Une erreur est survenue.'); }
    finally { setBusy(false); }
  }
  function save(event: FormEvent) { event.preventDefault(); void run(async () => { onUser(await authApi.profile(name)); setMessage('Profil enregistré.'); }); }
  function password(event: FormEvent) { event.preventDefault(); void run(async () => { await authApi.password(oldPassword, newPassword); setOldPassword(''); setNewPassword(''); setShowPassword(false); setMessage('Mot de passe modifié.'); }); }
  const Icon = user.role === 'admin' ? ShieldCheck : user.role === 'merchant' ? Store : UserRound;
  return (
    <main className="account-page">
      <a href="/" className="account-back"><ArrowLeft size={19} /> Accueil</a>
      <section className="account-card" aria-labelledby="profile-title">
        <div className="account-emblem"><Icon size={32} /></div>
        <h1 id="profile-title">{user.role === 'admin' ? 'Administration' : 'Mon profil'}</h1>
        <span className="role-chip">{user.role === 'admin' ? 'Superadmin' : user.role === 'merchant' ? 'Commerçant' : 'Client'}</span>
        {user.role !== 'admin' ? <>
          {user.role === 'merchant' && <a className="primary-action" style={{textDecoration:'none'}} href="/boutique"><Store size={20}/> Ma boutique</a>}
          <form className="account-form" onSubmit={save}>
            <label className="field">Nom complet<input className="auth-input" value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={100} required /></label>
            <label className="field">Téléphone<input className="auth-input" value={user.phone} readOnly /></label>
            {!user.phone_verified && <small>Numéro non vérifié.</small>}
            <button className="primary-action" type="submit" disabled={busy}>Enregistrer</button>
          </form>
          <button className="text-action" disabled={busy} onClick={() => setShowPassword(!showPassword)} type="button">{showPassword ? 'Annuler' : 'Modifier le mot de passe'}</button>
          {showPassword && <form className="account-form" onSubmit={password}>
            <div className="field"><label htmlFor="old-password">Mot de passe actuel</label><PasswordInput id="old-password" value={oldPassword} onChange={setOldPassword}/></div>
            <div className="field"><label htmlFor="new-password">Nouveau mot de passe</label><PasswordInput id="new-password" value={newPassword} onChange={setNewPassword} newPassword/></div>
            <button className="primary-action" type="submit" disabled={busy}>Modifier</button>
          </form>}
        </> : <p className="account-meta">{user.name} · {user.phone}</p>}
        {message && <p className="account-success" role="status">{message}</p>}
        {error && <p className="account-error" role="alert">{error}</p>}
        <button type="button" className="logout-action" disabled={busy} onClick={() => void run(async () => { await authApi.logout(); onLogout(); })}><LogOut size={19} /> Déconnexion</button>
      </section>
    </main>
  );
}
