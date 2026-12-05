"use client";

import { useState, useTransition } from "react";
import { Archive, ArchiveRestore, Loader2, Trash2 } from "lucide-react";

import { deleteLeadForever, setLeadArchived } from "@/actions/manage-lead";

interface LeadRowActionsProps {
  leadId: string;
  leadLabel: string;
  isArchived: boolean;
}

const BUTTON_CLASS =
  "inline-flex h-7 items-center gap-1 rounded-md border px-2 text-[11px] font-semibold transition-colors disabled:opacity-50";

/** Archive / restore every lead; "Delete forever" only on archived ones, behind a confirm. */
export function LeadRowActions({ leadId, leadLabel, isArchived }: LeadRowActionsProps) {
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const run = (action: () => Promise<{ success: true } | { success: false; error: string }>) => {
    startTransition(async () => {
      setError(null);
      const outcome = await action();
      if (!outcome.success) setError(outcome.error);
    });
  };

  const handleDelete = () => {
    if (!window.confirm(`Delete ${leadLabel} forever? This can't be undone.`)) return;
    run(() => deleteLeadForever({ leadId }));
  };

  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        disabled={isPending}
        onClick={() => run(() => setLeadArchived({ leadId, archived: !isArchived }))}
        className={`${BUTTON_CLASS} border-gray-300 text-gray-700 hover:bg-gray-50`}
      >
        {isArchived ? <ArchiveRestore className="size-3" aria-hidden /> : <Archive className="size-3" aria-hidden />}
        {isArchived ? "Restore" : "Archive"}
      </button>
      {isArchived && (
        <button type="button" disabled={isPending} onClick={handleDelete} className={`${BUTTON_CLASS} border-red-200 text-red-700 hover:bg-red-50`}>
          <Trash2 className="size-3" aria-hidden />
          Delete forever
        </button>
      )}
      {isPending && <Loader2 className="size-3 animate-spin text-gray-500" aria-hidden />}
      {error && <span className="text-[11px] text-fiber-red">{error}</span>}
    </div>
  );
}
