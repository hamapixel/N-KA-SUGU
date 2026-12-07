import { ClipboardList, House, MessagesSquare, UserRound } from 'lucide-react';
import './BottomNav.css';

export default function BottomNav({ profile = false, requests = false }: { profile?: boolean; requests?: boolean }) {
  return (
    <nav className="bottom-nav" aria-label="Navigation principale">
      <div className="bottom-nav-inner">
        <a className={profile || requests ? 'nav-item' : 'nav-item active'} href="/" aria-current={profile || requests ? undefined : 'page'}><House size={22} aria-hidden="true" /><span>Accueil</span></a>
        <a href="/demandes" className={requests ? 'nav-item active' : 'nav-item'} aria-current={requests ? 'page' : undefined}><ClipboardList size={22} aria-hidden="true" /><span>Demandes</span></a>
        <button className="nav-item" type="button" disabled title="Messages bientôt disponibles"><MessagesSquare size={22} aria-hidden="true" /><span>Messages</span></button>
        <a href="/profil" className={profile ? 'nav-item active' : 'nav-item'} aria-current={profile ? 'page' : undefined}><UserRound size={22} aria-hidden="true" /><span>Profil</span></a>
      </div>
    </nav>
  );
}
