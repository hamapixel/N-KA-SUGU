import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

export default function PasswordInput({ id, value, onChange, newPassword = false }: { id: string; value: string; onChange: (value: string) => void; newPassword?: boolean }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="auth-input password-input">
      <input id={id} type={visible ? 'text' : 'password'} value={value} onChange={e => onChange(e.target.value)} autoComplete={newPassword ? 'new-password' : 'current-password'} required maxLength={128} minLength={newPassword ? 12 : undefined} />
      <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}>{visible ? <EyeOff size={20} /> : <Eye size={20} />}</button>
    </div>
  );
}
