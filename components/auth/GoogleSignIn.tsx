"use client";

import { useState } from "react";
import { ProviderButton } from "@/components/ui/provider-button";
import { authClient } from "@/lib/auth-client";

export default function GoogleSignIn({ next }: { next: string }) {
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  const signIn = async () => {
    setPending(true);
    setFailed(false);
    const { error } = await authClient.signIn.social({
      provider: "google",
      callbackURL: next,
      errorCallbackURL: "/sign-in?error=google",
    });
    // on success the browser is already leaving for google
    if (error) {
      setPending(false);
      setFailed(true);
    }
  };

  return (
    <div className="flex flex-col items-center gap-3">
      <ProviderButton provider="google" disabled={pending} aria-busy={pending || undefined} onClick={signIn}>
        {pending ? "Opening Google" : "Continue with Google"}
      </ProviderButton>
      {failed && (
        <p role="alert" className="text-sm text-muted-foreground">
          Google sign in did not open. Try again in a moment.
        </p>
      )}
    </div>
  );
}
