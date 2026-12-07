import { useState } from 'react';
import Header from './components/layout/Header';
import BottomNav from './components/layout/BottomNav';
import HomePage from './features/home/HomePage';
import { initialTheme, type Theme } from './lib/theme';

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => initialTheme());
  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try { localStorage.setItem('nkasugu-theme', next); } catch { /* storage may be disabled */ }
  }
  return (
    <div className="app" data-theme={theme}>
      <Header theme={theme} onToggleTheme={toggleTheme} />
      <HomePage />
      <BottomNav />
    </div>
  );
}
