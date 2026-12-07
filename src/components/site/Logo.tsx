export function Logo({ size = 40, url }: { size?: number; url?: string }) {
  if (url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt="logo" width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />;
  }
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-label="BERMOODA">
      <defs>
        <linearGradient id="lg1" x1="8" y1="56" x2="56" y2="8">
          <stop stopColor="#6d28d9" />
          <stop offset="1" stopColor="#d946ef" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="31" fill="#0b0818" stroke="url(#lg1)" strokeWidth="1.5" />
      <path d="M32 11 52 47H12L32 11Z" stroke="url(#lg1)" strokeWidth="5" strokeLinejoin="round" />
      <path d="M32 27 41 43H23l9-16Z" fill="url(#lg1)" />
    </svg>
  );
}
