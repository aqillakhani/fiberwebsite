"use client";

import { useCallback, useEffect, useState } from "react";

import type { LeadFormVariant } from "@/lib/validations/lead-schema";
import { readVariantFromSearch, withVariantInUrl } from "./form-variant";
import type { LeadFormMode } from "./use-lead-form";

export interface FormVariantState {
  variant: LeadFormVariant;
  chooseVariant: (next: LeadFormVariant) => void;
}

/**
 * Door mode (canvasser) is always the full rep form. Public pages open on the homeowner form, or on the
 * rep form when the URL asks for it. The first render is the homeowner form on the server; the URL is
 * read after mount so server and client markup match.
 */
export function useFormVariant(mode: LeadFormMode): FormVariantState {
  const [publicVariant, setPublicVariant] = useState<LeadFormVariant>("web");

  useEffect(() => {
    if (mode !== "public") return;
    setPublicVariant(readVariantFromSearch(window.location.search));
  }, [mode]);

  const chooseVariant = useCallback((next: LeadFormVariant) => {
    setPublicVariant(next);
    window.history.replaceState(window.history.state, "", withVariantInUrl(window.location.href, next));
  }, []);

  return { variant: mode === "rep" ? "rep_form" : publicVariant, chooseVariant };
}
