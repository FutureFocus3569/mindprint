import { SiteHeader } from "@/components/SiteHeader";
import { SiteFooter } from "@/components/SiteFooter";
import { MobileTabBar } from "@/components/MobileTabBar";
import { ParentShell } from "@/components/parent/ParentSite";
import { SITE } from "@/lib/site";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  // While the product is a parenting community, the public site wears its plain look.
  if (!SITE.mindprint) return <ParentShell>{children}</ParentShell>;
  return (
    <div className="flex min-h-full flex-1 flex-col pb-20 md:pb-0">
      <SiteHeader />
      <div id="main" className="flex-1">
        {children}
      </div>
      <SiteFooter />
      <MobileTabBar />
    </div>
  );
}
