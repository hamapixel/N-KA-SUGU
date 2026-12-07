import { Moon, ShoppingBasket, Sun } from 'lucide-react';
import type { Theme } from '../../lib/theme';
import './Header.css';

export default function Header({ theme, onToggleTheme }: { theme: Theme; onToggleTheme: () => void }) {
  return (
    <header className="header">
      <div className="header-inner">
        <a href="/" className="brand" aria-label="N'KA SUGU, accueil">
          <span className="brand-mark"><ShoppingBasket size={24} aria-hidden="true" /></span>
          <span>N'KA SUGU</span>
        </a>
        <button type="button" className="icon-button" onClick={onToggleTheme} aria-label={theme === 'dark' ? 'Activer le mode clair' : 'Activer le mode sombre'}>
          {theme === 'dark' ? <Sun size={21} aria-hidden="true" /> : <Moon size={21} aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}
