"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export function TechnicianUserMenu({ name }: { name: string }) {
  const router = useRouter();
  const [isSigningOut, setIsSigningOut] = useState(false);

  async function handleSignOut() {
    setIsSigningOut(true);
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/technician/login");
    router.refresh();
  }

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm font-medium text-zinc-700">{name}</span>
      <button
        type="button"
        onClick={handleSignOut}
        disabled={isSigningOut}
        className="rounded-md px-2 py-1 text-sm font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-60"
      >
        {isSigningOut ? "Signing out..." : "Log out"}
      </button>
    </div>
  );
}
