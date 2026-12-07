import { ClipboardList, House, MessagesSquare, UserRound } from 'lucide-react';
import './BottomNav.css';

export default function BottomNav({ profile = false }: { profile?: boolean }) {
  return (
    <nav className="bottom-nav" aria-label="Navigation principale">
      <div className="bottom-nav-inner">
        <a className={profile ? 'nav-item' : 'nav-item active'} href="/" aria-current={profile ? undefined : 'page'}><House size={22} aria-hidden="true" /><span>Accueil</span></a>
        <button className="nav-item" type="button" disabled title="Demandes bientôt disponibles"><ClipboardList size={22} aria-hidden="true" /><span>Demandes</span></button>
        <button className="nav-item" type="button" disabled title="Messages bientôt disponibles"><MessagesSquare size={22} aria-hidden="true" /><span>Messages</span></button>
        <a href="/profil" className={profile ? 'nav-item active' : 'nav-item'} aria-current={profile ? 'page' : undefined}><UserRound size={22} aria-hidden="true" /><span>Profil</span></a>
      </div>
    </nav>
  );
}
