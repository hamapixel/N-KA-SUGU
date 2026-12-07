export default function MarketIllustration() {
  return (
    <svg className="market-illustration" viewBox="0 0 120 120" aria-hidden="true" focusable="false">
      <circle cx="60" cy="60" r="55" fill="#fff" opacity=".065" />
      <circle cx="60" cy="60" r="42" fill="#fff" opacity=".07" />
      <path d="M28 52h64L81 91H39z" fill="#F5CB69" stroke="#F5CB69" strokeLinejoin="round" strokeWidth="3" />
      <path d="M42 52V38a18 18 0 0 1 36 0v14" stroke="#F5CB69" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M48 62v19m12-19v19m12-19v19" stroke="#075840" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M17 26v12m-6-6h12m77-19v12m-6-6h12" stroke="#F5CB69" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
