/** Remounts on every portal navigation, so each page enters with a quick clip + fade (see .al-ptrans). */
export default function PortalTemplate({ children }: { children: React.ReactNode }) {
  return <div className="al-ptrans">{children}</div>;
}
