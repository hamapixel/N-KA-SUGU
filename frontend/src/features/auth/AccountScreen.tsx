import { useEffect, useState } from 'react';
import { authApi, type User } from './authApi';
import AuthPage from './AuthPage';
import ProfilePage from './ProfilePage';

export default function AccountScreen({ admin = false }: { admin?: boolean }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true); setError('');
    authApi.me(admin).then(value => { if (active) setUser(value); }).catch(() => { if (active) setError('Connexion indisponible.'); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [admin, retry]);

  if (loading) return <main className="account-page account-loading" role="status">Chargement…</main>;
  if (error) return <main className="account-page account-loading"><p role="alert">{error}</p><button className="primary-action" onClick={() => setRetry(value => value + 1)}>Réessayer</button></main>;
  return user ? <ProfilePage key={user.id} user={user} onUser={setUser} onLogout={() => setUser(null)} /> : <AuthPage admin={admin} onAuthenticated={setUser} />;
}
