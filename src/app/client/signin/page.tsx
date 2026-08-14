import { Suspense } from "react";
import { ClientSignInForm } from "@/components/client-portal/client-signin-form";

export default function ClientSignInPage() {
  return (
    <Suspense>
      <ClientSignInForm />
    </Suspense>
  );
}
