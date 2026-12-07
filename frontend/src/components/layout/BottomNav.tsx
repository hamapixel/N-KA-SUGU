import { ClipboardList, House, MessagesSquare, UserRound } from 'lucide-react';
import './BottomNav.css';

export default function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="Navigation principale">
      <div className="bottom-nav-inner">
        <a className="nav-item active" href="/" aria-current="page"><House size={22} aria-hidden="true" /><span>Accueil</span></a>
        <button className="nav-item" type="button" disabled title="Demandes bientôt disponibles"><ClipboardList size={22} aria-hidden="true" /><span>Demandes</span></button>
        <button className="nav-item" type="button" disabled title="Messages bientôt disponibles"><MessagesSquare size={22} aria-hidden="true" /><span>Messages</span></button>
        <button className="nav-item" type="button" disabled title="Profil bientôt disponible"><UserRound size={22} aria-hidden="true" /><span>Profil</span></button>
      </div>
    </nav>
  );
}
