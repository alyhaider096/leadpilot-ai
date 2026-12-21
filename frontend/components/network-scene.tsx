const people = [
  { initials: "AK", role: "Founder", className: "person-a" },
  { initials: "SM", role: "Marketing", className: "person-b" },
  { initials: "JR", role: "Operations", className: "person-c" },
  { initials: "NL", role: "Director", className: "person-d" },
  { initials: "DP", role: "Partnerships", className: "person-e" },
];

export function NetworkScene({ compact = false }: { compact?: boolean }) {
  return <div className={`network-scene${compact ? " network-scene-compact" : ""}`} aria-label="Animated network of business contacts">
    <div className="network-grid" aria-hidden="true" />
    <div className="network-halo halo-one" aria-hidden="true" /><div className="network-halo halo-two" aria-hidden="true" />
    <svg className="network-lines" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true"><path d="M158 414 C300 380 310 236 500 300 S740 230 850 158" /><path d="M160 416 C335 525 620 516 820 430" /><path d="M500 300 C552 187 690 128 850 158" /><circle cx="500" cy="300" r="5" /><circle cx="158" cy="414" r="4" /><circle cx="850" cy="158" r="4" /><circle cx="820" cy="430" r="4" /></svg>
    <div className="network-core"><span className="network-core-mark">◉</span><small>LEADPILOT</small><strong>One connected pipeline</strong><span className="network-core-status"><i /> Research in motion</span></div>
    {people.map((person) => <div className={`network-person ${person.className}`} key={person.initials}><span className="network-avatar">{person.initials}</span><span><strong>{person.role}</strong><small>Business contact</small></span><i /></div>)}
    <div className="network-signal signal-one">Company discovered <span>↗</span></div><div className="network-signal signal-two">Conversation opened <span>↗</span></div>
    <div className="network-caption"><span>DISCOVER</span><i /><span>QUALIFY</span><i /><span>CONNECT</span></div>
  </div>;
}
