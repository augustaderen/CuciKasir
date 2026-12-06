// Ikon mesin cuci buatan sendiri (SVG) karena Lucide tidak punya yang mirip desain.
/** Washing-machine glyph as drawn in the design (outlined body, two dots, half-filled drum). */
export default function Washer({ size = 20, className = '' }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <rect x="4" y="2.5" width="16" height="19" rx="3.2" stroke="currentColor" strokeWidth="2" />
      <circle cx="8" cy="6.4" r="1" fill="currentColor" />
      <circle cx="11.2" cy="6.4" r="1" fill="currentColor" />
      <circle cx="12" cy="14" r="4.4" stroke="currentColor" strokeWidth="1.8" />
      <path d="M8.9 17.1A4.4 4.4 0 0 0 15.1 10.9z" fill="currentColor" />
    </svg>
  )
}
