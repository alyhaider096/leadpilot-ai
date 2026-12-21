"use client";

import { useEffect, useState } from "react";

export function LandingIntro() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || sessionStorage.getItem("leadpilot-intro-seen")) return;
    setVisible(true);
    const timer = window.setTimeout(() => { setVisible(false); sessionStorage.setItem("leadpilot-intro-seen", "1"); }, 1350);
    return () => window.clearTimeout(timer);
  }, []);
  if (!visible) return null;
  return <div className="landing-intro" role="status" aria-live="polite"><div className="intro-lines" aria-hidden="true"><i /><i /><i /></div><span>◉</span><strong>LEADPILOT<span>AI</span></strong><small>CONNECTING THE POSSIBILITIES</small><div className="intro-progress" aria-hidden="true"><i /></div></div>;
}
