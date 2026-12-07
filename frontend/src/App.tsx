import { useState } from 'react';
import Header from './components/layout/Header';
import BottomNav from './components/layout/BottomNav';
import HomePage from './features/home/HomePage';
import AccountScreen from './features/auth/AccountScreen';
import { initialTheme, type Theme } from './lib/theme';

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => initialTheme());
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  const admin = path === '/administration';
  const profile = path === '/profil' || path === '/boutique';
  const shop = path === '/boutique';
  const requests = path === '/demandes';
  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try { localStorage.setItem('nkasugu-theme', next); } catch { /* storage may be disabled */ }
  }
  return (
    <div className="app" data-theme={theme}>
      <Header theme={theme} onToggleTheme={toggleTheme} admin={admin} />
      {admin || profile || requests ? <AccountScreen admin={admin} shop={shop} requests={requests} /> : <HomePage />}
      {!admin && <BottomNav profile={profile} requests={requests} />}
    </div>
  );
}
