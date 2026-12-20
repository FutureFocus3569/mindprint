import { Logo } from "@/components/Logo";

export default function OrderLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-[720px] items-center px-5 py-5 sm:px-8">
        <Logo />
      </header>
      {children}
    </div>
  );
}
