const IcBagSimple = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 8h12l1 12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2L6 8Z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </svg>
);

const IcBolt = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
    <path d="M13 2 3 14h7l-1 8 11-14h-8l1-6Z" />
  </svg>
);

export const IcChevron = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 6 15 12 9 18" />
  </svg>
);

export function UberEatsButton({ href = "https://www.ubereats.com/au/store/bagel-days/TODO", full, icon: Icon = IcBagSimple }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`delivery-btn delivery-btn-ubereats${full ? " btn-block" : ""}`}
    >
      <Icon />
      <span>Uber <strong>Eats</strong></span>
      <IcChevron />
    </a>
  );
}

// DoorDash isn't live yet: the button renders disabled with a "Coming Soon"
// note. To turn it on, pass the store's real href and comingSoon={false}
// (or flip the default below).
export function DoorDashButton({ href = "https://www.doordash.com/store/bagel-days-TODO", full, icon: Icon = IcBolt, comingSoon = true }) {
  const className = `delivery-btn delivery-btn-doordash${full ? " btn-block" : ""}`;
  if (comingSoon) {
    return (
      <button type="button" className={`${className} is-coming-soon`} disabled>
        <Icon />
        <span>DoorDash</span>
        <span className="delivery-btn-soon">Coming Soon</span>
      </button>
    );
  }
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      <Icon />
      <span>DoorDash</span>
      <IcChevron />
    </a>
  );
}
