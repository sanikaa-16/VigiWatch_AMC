/**
 * Purely decorative background graphic for the Overview header — an
 * abstract wing-like sweep in brand red at low opacity, echoing the
 * Vigilant Technologies mark without reproducing it (no logo asset file is
 * available in the project to render directly). aria-hidden and
 * pointer-events-none: it carries no information, so it must never be
 * announced or intercept clicks/keyboard focus.
 */
export function BrandFlourish() {
  return (
    <svg
      viewBox="0 0 520 200"
      preserveAspectRatio="xMaxYMid meet"
      className="pointer-events-none absolute -top-6 right-0 h-[160px] w-[420px] text-brand-primary sm:h-[200px] sm:w-[520px]"
      aria-hidden="true"
    >
      <path d="M10,165 C140,150 260,95 510,20" stroke="currentColor" strokeWidth="46" strokeLinecap="round" opacity="0.08" fill="none" />
      <path d="M40,178 C170,155 280,110 510,55" stroke="currentColor" strokeWidth="30" strokeLinecap="round" opacity="0.12" fill="none" />
      <path d="M80,190 C190,168 290,132 510,90" stroke="currentColor" strokeWidth="16" strokeLinecap="round" opacity="0.16" fill="none" />
    </svg>
  );
}
