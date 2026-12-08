"use client";

// Induscope was written for react-router (HashRouter). This shim gives its pages the same three
// hooks and components on top of the Next.js app router, and maps its old paths onto Noonshift's.

import NextLink from "next/link";
import { useParams as useNextParams, useRouter } from "next/navigation";
import type { ComponentProps } from "react";

const ROUTE_MAP: Record<string, string> = {
  "/": "/hotspots",
  "/developer": "/carbon-api",
};

export const mapPath = (to: string) => ROUTE_MAP[to] ?? to;

type LinkProps = Omit<ComponentProps<typeof NextLink>, "href"> & { to: string };

export function Link({ to, ...rest }: LinkProps) {
  return <NextLink href={mapPath(to)} {...rest} />;
}

export function useNavigate() {
  const router = useRouter();
  return (to: string) => router.push(mapPath(to));
}

export function useParams<T extends Record<string, string>>(): Partial<T> {
  return (useNextParams() ?? {}) as Partial<T>;
}
