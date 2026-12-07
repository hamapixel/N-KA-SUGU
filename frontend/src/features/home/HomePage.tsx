import { useState } from 'react';
import { Camera, MapPin, Mic, Search } from 'lucide-react';
import { categories } from './categories';
import MarketIllustration from './MarketIllustration';
import { storePrefill } from '../requests/prefill';
import './HomePage.css';

export default function HomePage() {
  const [category, setCategory] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  function startRequest(title:string, selectedCategory:string){storePrefill(title,selectedCategory);window.location.assign('/demandes');}

  return (
    <main className="home" id="main">
      <section className="hero" aria-labelledby="home-title">
        <div className="hero-heading">
          <div className="hero-copy">
            <p className="market-location"><MapPin size={15} aria-hidden="true" /> Bamako, Mali</p>
            <h1 id="home-title">Que recherches-tu ?</h1>
            <p className="hero-tagline">Le marché vient à toi.</p>
          </div>
          <MarketIllustration />
        </div>
        <form className="search" onSubmit={(event) => { event.preventDefault(); if(query.trim())startRequest(query,category||''); }}>
          <button type="submit" aria-label="Rechercher"><Search size={21} aria-hidden="true" /></button>
          <label className="sr-only" htmlFor="search">Article recherché</label>
          <input id="search" value={query} maxLength={160} onChange={(e) => { setQuery(e.target.value); }} placeholder="Rechercher un article..." required />
          <button disabled type="button" title="Photo bientôt disponible" aria-label="Recherche par photo, bientôt disponible"><Camera size={21} aria-hidden="true" /></button>
          <button disabled type="button" title="Vocal bientôt disponible" aria-label="Recherche vocale, bientôt disponible"><Mic size={21} aria-hidden="true" /></button>
        </form>
      </section>
      <section aria-labelledby="categories-title">
        <h2 id="categories-title">Explorer les catégories</h2>
        <div className="categories">
          {categories.map(({ id, name, Icon }) => (
            <button type="button" className={`category category--${id}`} key={id} aria-pressed={category === id} onClick={() => {setCategory(id);startRequest(query,id);}}>
              <span className="category-icon"><Icon size={25} strokeWidth={1.8} aria-hidden="true" /></span>
              <span>{name}</span>
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
