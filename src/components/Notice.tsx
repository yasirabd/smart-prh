import type { ReactNode } from "react";
import { Card } from "./Card";

export function Notice({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <Card className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="text-[48px] font-semibold tracking-tight">{title}</p>
      {children && <div className="mt-4 max-w-[720px] text-[20px] text-muted">{children}</div>}
    </Card>
  );
}

export function NotConfigured() {
  return (
    <Notice title="Supabase is not configured">
      Set <code>NEXT_PUBLIC_SUPABASE_URL</code> and <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code>, or open{" "}
      <a className="font-semibold text-accent" href="?demo=1">demo mode</a>.
    </Notice>
  );
}
