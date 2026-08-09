"use client";

import React from "react"

interface Props {
    children: React.ReactNode;
}

/**
 * Extension point for app-wide client providers (theming, query client, etc).
 * Previously wrapped ClerkProvider — Supabase auth needs no provider here
 * since session state is read via src/hooks/use-supabase-user.ts and the
 * server-side workspace context in src/lib/workspace.ts.
 */
const Providers = ({ children }: Props) => {
    return <>{children}</>;
};

export default Providers
