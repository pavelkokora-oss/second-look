"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

/** Opens a guest session so people can start without creating an account. */
export function GuestStart() {
  const router = useRouter();
  const started = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    authClient.signIn.anonymous().then((res) => {
      if (res.error) setError(res.error.message ?? "Could not start a guest session");
      else router.refresh();
    });
  }, [router]);

  return (
    <div className="flex flex-1 items-center justify-center p-8 text-muted">
      {error ?? "Preparing your private workspace…"}
    </div>
  );
}
