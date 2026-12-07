import { useState, type FormEvent } from 'react';
import { ArrowLeft, ChevronRight, ClipboardList, LockKeyhole, LogOut, Phone, ShieldCheck, Store, UserRound, Pencil } from 'lucide-react';
import { authApi, type User } from './authApi';
import PasswordInput from './PasswordInput';
import './AuthPage.css';
import './ProfilePage.css';

type Panel = 'overview' | 'identity' | 'password';

export default function ProfilePage({ user, onUser, onLogout }: { user: User; onUser: (user: User) => void; onLogout: () => void }) {
  const [panel, setPanel] = useState<Panel>('overview');
  const [name, setName] = useState(user.name);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const admin = user.role === 'admin';
  const merchant = user.role === 'merchant';
  const Icon = admin ? ShieldCheck : merchant ? Store : UserRound;
  const role = admin ? 'Superadmin' : merchant ? 'Commerçant' : 'Client';

  function open(next: Panel) {
    setName(user.name);
    setOldPassword('');
    setNewPassword('');
    setError('');
    setMessage('');
    setPanel(next);
  }

  async function run(action: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setError(''); setMessage('');
    try { await action(); }
    catch (err) { setError(err instanceof Error ? err.message : 'Une erreur est survenue.'); }
    finally { setBusy(false); }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      const updated = await authApi.profile(name);
      onUser(updated);
      setName(updated.name);
      setPanel('overview');
      setMessage('Profil enregistré.');
    });
  }

  function password(event: FormEvent) {
    event.preventDefault();
    void run(async () => {
      await authApi.password(oldPassword, newPassword);
      setOldPassword(''); setNewPassword('');
      setPanel('overview');
      setMessage('Mot de passe modifié.');
    });
  }

  return (
    <main className="account-page profile-page">
      {panel === 'overview' ? <a href="/" className="account-back"><ArrowLeft size={19} /> Accueil</a> :
        <button className="account-back profile-back" type="button" disabled={busy} onClick={() => open('overview')}><ArrowLeft size={19}/> Mon profil</button>}
      <header className="profile-hero">
        <span className="profile-avatar"><Icon size={32} aria-hidden="true"/></span>
        <div className="profile-heading">
          <span className="profile-kicker">{admin ? 'Administration' : 'Mon profil'}</span>
          <h1>{user.name || role}</h1>
          <span className="profile-role">{role}</span>
        </div>
      </header>
      {message && <p className="account-success" role="status">{message}</p>}
      {error && <p className="account-error" role="alert">{error}</p>}
      {panel === 'overview' ? <>
        {!admin && <section className="profile-section" aria-labelledby="profile-activity">
          <h2 id="profile-activity">Mon espace</h2>
          <div className="profile-menu">
            {merchant && <a className="profile-row" href="/boutique">
              <span className="profile-icon"><Store size={22}/></span>
              <span className="profile-row-copy"><strong>Ma boutique</strong><small>Activité et dossier</small></span><ChevronRight size={19}/>
            </a>}
            <a className="profile-row" href="/demandes">
              <span className="profile-icon"><ClipboardList size={22}/></span>
              <span className="profile-row-copy"><strong>{merchant ? 'Demandes reçues' : 'Mes demandes'}</strong></span><ChevronRight size={19}/>
            </a>
          </div>
        </section>}
        <section className="profile-section" aria-labelledby="profile-account">
          <h2 id="profile-account">Mon compte</h2>
          <div className="profile-menu">
            <div className="profile-row profile-static">
              <span className="profile-icon"><Phone size={21}/></span>
              <span className="profile-row-copy"><strong>{user.phone}</strong><small>{user.phone_verified ? 'Numéro vérifié' : 'Numéro non vérifié'}</small></span>
            </div>
            {!admin && <>
              <button className="profile-row" type="button" disabled={busy} onClick={() => open('identity')}>
                <span className="profile-icon"><Pencil size={21}/></span><span className="profile-row-copy"><strong>Modifier mon profil</strong></span><ChevronRight size={19}/>
              </button>
              <button className="profile-row" type="button" disabled={busy} onClick={() => open('password')}>
                <span className="profile-icon"><LockKeyhole size={21}/></span><span className="profile-row-copy"><strong>Mot de passe</strong></span><ChevronRight size={19}/>
              </button>
            </>}
          </div>
        </section>
        <button type="button" className="profile-signout" disabled={busy} onClick={() => void run(async () => { await authApi.logout(); onLogout(); })}><LogOut size={20}/> Déconnexion</button>
      </> : panel === 'identity' ? (
        <section className="profile-section">
          <h2>Modifier mon profil</h2>
          <form className="account-form profile-editor" onSubmit={save}>
            <label className="field">Nom complet<input className="auth-input" autoComplete="name" value={name} onChange={e => setName(e.target.value)} minLength={2} maxLength={100} required disabled={busy}/></label>
            <button className="primary-action" type="submit" disabled={busy || name.trim() === user.name}>Enregistrer</button>
            <button className="text-action" type="button" disabled={busy} onClick={() => open('overview')}>Annuler</button>
          </form>
        </section>
      ) : (
        <section className="profile-section">
          <h2>Modifier le mot de passe</h2>
          <form className="account-form profile-editor" onSubmit={password}>
            <fieldset disabled={busy}>
              <div className="field"><label htmlFor="old-password">Mot de passe actuel</label><PasswordInput id="old-password" value={oldPassword} onChange={setOldPassword}/></div>
              <div className="field"><label htmlFor="new-password">Nouveau mot de passe</label><PasswordInput id="new-password" value={newPassword} onChange={setNewPassword} newPassword/></div>
              <small>12 caractères minimum.</small>
            </fieldset>
            <button className="primary-action" type="submit" disabled={busy}>Modifier</button>
            <button className="text-action" type="button" disabled={busy} onClick={() => open('overview')}>Annuler</button>
          </form>
        </section>
      )}
    </main>
  );
}
