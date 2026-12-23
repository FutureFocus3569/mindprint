
import { VisitPing } from "@/components/audience/VisitPing";

/** The community app wears its own look, separate from the rest of the site. */
export default function CommunityLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="overlap-app">
      <div aria-hidden="true" className="fixed inset-0 -z-10 bg-[var(--page)]" />
      <VisitPing />
      {children}
    </div>
  );
}
