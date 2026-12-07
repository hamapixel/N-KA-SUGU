import { useState } from 'react';
import { Camera, Mic, Search } from 'lucide-react';
import { categories } from './categories';
import './HomePage.css';

export default function HomePage() {
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState(false);
  return (
    <main className="home" id="main">
      <section className="hero" aria-labelledby="home-title">
        <p className="eyebrow">MON MARCHÉ</p>
        <h1 id="home-title">Que recherches-tu ?</h1>
        <form className="search" onSubmit={(event) => { event.preventDefault(); setPreview(Boolean(query.trim())); }}>
          <label className="sr-only" htmlFor="search">Article recherché</label>
          <input id="search" value={query} maxLength={160} onChange={(e) => { setQuery(e.target.value); setPreview(false); }} placeholder="Ex. pièce de moto" required />
          <button type="submit" aria-label="Prévisualiser la recherche"><Search size={23} aria-hidden="true" /></button>
        </form>
        <div className="search-tools">
          <button disabled type="button"><Camera size={22} aria-hidden="true" /> Photo</button>
          <button disabled type="button"><Mic size={22} aria-hidden="true" /> Vocal</button>
        </div>
      </section>
      <section aria-labelledby="categories-title">
        <h2 id="categories-title">Catégories</h2>
        <div className="categories">
          {categories.map(({ id, name, Icon }) => (
            <button type="button" className="category" key={id} aria-pressed={category === id} onClick={() => setCategory(category === id ? null : id)}>
              <span className="category-icon"><Icon size={25} strokeWidth={1.7} aria-hidden="true" /></span>
              <span>{name}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="preview" aria-live="polite">
        <h2>Aperçu P01</h2>
        {preview && <p>Recherche : <strong>{query.trim()}</strong></p>}
        {category && <p>Catégorie : <strong>{categories.find((item) => item.id === category)?.name}</strong></p>}
        <p>Les demandes seront disponibles en P04. Photo et vocal en P07.</p>
      </section>
    </main>
  );
}
