import { Logo, Stripe } from "@/components/shell/logo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm overflow-hidden rounded-xl border bg-card">
        <Stripe />
        <div className="p-6 md:p-8">
          <Logo className="mb-6 text-foreground" />
          {children}
        </div>
      </div>
    </main>
  );
}
