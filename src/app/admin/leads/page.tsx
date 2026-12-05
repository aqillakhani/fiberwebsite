import type { Metadata } from "next";

import { LeadRowActions } from "@/components/admin/lead-row-actions";
import { CLOSER_SUGGESTIONS_ID, LeadStatusEditor } from "@/components/admin/lead-status-editor";
import { TEAM_MEMBERS } from "@/lib/constants";
import { autopayChoice, customerNotes, formatLeadNumber } from "@/lib/leads/lead-record";
import { countLeadsByView, knownCloserNames, listLeads, LEADS_PAGE_SIZE, soldByCloser, type LeadListItem } from "@/lib/leads/list-leads";
import { LEAD_VIEW_LABELS, LEAD_VIEWS, parseLeadView, searchFilter, type LeadView } from "@/lib/leads/lead-views";
import { cn } from "@/lib/utils";
import { ISP_LABELS, SPEED_LABELS, type LeadIsp, type PreferredSpeed } from "@/lib/validations/lead-schema";

const CHANNEL_LABELS: Record<string, string> = { web: "web", rep: "rep", meta_form: "Facebook form" };

export const metadata: Metadata = { title: "Leads | FiberFastUSA admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const SUPABASE_TABLE_URL = "https://supabase.com/dashboard/project/ufpltthmbejponbuocek/editor";
const COLUMN_COUNT = 12;

interface AdminLeadsPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

/** Owner-only inbound leads, split into tabs by status. Auth is enforced in middleware (HTTP Basic). */
export default async function AdminLeadsPage({ searchParams }: AdminLeadsPageProps) {
  const params = await searchParams;
  const view = parseLeadView(params.view);
  const searchText = typeof params.q === "string" ? params.q : "";
  const [leads, counts, scoreboard, closerNames] = await Promise.all([
    listLeads(view, searchFilter(searchText)),
    countLeadsByView(),
    soldByCloser(),
    knownCloserNames(),
  ]);
  const suggestions = [...new Set([...TEAM_MEMBERS.map((member) => member.name), ...closerNames])].sort();

  return (
    <main className="bg-white min-h-screen text-gray-900">
      <div className="mx-auto max-w-[1600px] px-4 py-8 sm:px-6">
        <header className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">Inbound leads</h1>
            <p className="text-sm text-gray-600">
              Set the status and who closed it right in the row; it saves as you go. Archive what you don&apos;t need; delete forever from the Archived tab.
            </p>
          </div>
          <nav className="flex gap-3 text-sm font-semibold">
            <a href="/admin/leads.csv" className="rounded-lg border border-gray-300 px-3 py-2 hover:bg-gray-50">
              Download CSV
            </a>
            <a href={SUPABASE_TABLE_URL} target="_blank" rel="noreferrer" className="rounded-lg border border-gray-300 px-3 py-2 hover:bg-gray-50">
              Open in Supabase
            </a>
          </nav>
        </header>

        <ViewTabs current={view} counts={counts} searchText={searchText} />
        <SearchBox view={view} searchText={searchText} />
        {view === "sold" && <SoldScoreboard rows={scoreboard} />}

        <datalist id={CLOSER_SUGGESTIONS_ID}>
          {suggestions.map((name) => (
            <option key={name} value={name} />
          ))}
        </datalist>

        <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
          <table className="w-full min-w-[1100px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                {["#", "Received", "Name", "Phone", "Email", "Address", "Wants", "Speed", "Map says", "Channel / rep", "Status / closed by", "Consent"].map((label) => (
                  <th key={label} className="px-3 py-2 font-semibold">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {leads.map((lead) => (
                <LeadRow key={lead.id} lead={lead} />
              ))}
              {leads.length === 0 && (
                <tr>
                  <td colSpan={COLUMN_COUNT} className="px-3 py-8 text-center text-gray-500">
                    {searchText ? "No leads match that search." : "No leads here."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        {leads.length === LEADS_PAGE_SIZE && (
          <p className="mt-3 text-xs text-gray-500">Showing the newest {LEADS_PAGE_SIZE}. Search to find older leads, or download the CSV.</p>
        )}
      </div>
    </main>
  );
}

function viewHref(view: LeadView, searchText: string): string {
  const query = new URLSearchParams({ view });
  if (searchText) query.set("q", searchText);
  return `/admin/leads?${query.toString()}`;
}

function ViewTabs({ current, counts, searchText }: { current: LeadView; counts: Record<LeadView, number | null>; searchText: string }) {
  return (
    <nav aria-label="Lead tabs" className="mb-3 flex flex-wrap gap-2">
      {LEAD_VIEWS.map((view) => (
        <a
          key={view}
          href={viewHref(view, searchText)}
          aria-current={view === current ? "page" : undefined}
          className={cn(
            "rounded-full border px-3 py-1.5 text-sm font-semibold transition-colors",
            view === current ? "border-fiber-blue bg-fiber-blue text-white" : "border-gray-300 text-gray-700 hover:bg-gray-50"
          )}
        >
          {LEAD_VIEW_LABELS[view]}
          <span className={cn("ml-1.5 text-xs", view === current ? "text-blue-100" : "text-gray-500")}>{counts[view] ?? "?"}</span>
        </a>
      ))}
    </nav>
  );
}

function SearchBox({ view, searchText }: { view: LeadView; searchText: string }) {
  return (
    <form action="/admin/leads" method="get" className="mb-4 flex max-w-xl gap-2">
      <input type="hidden" name="view" value={view} />
      <input
        name="q"
        defaultValue={searchText}
        placeholder="Search name, phone, email, address, city, or rep"
        aria-label="Search leads"
        className="h-10 flex-1 rounded-lg border border-gray-300 px-3 text-sm"
      />
      <button type="submit" className="h-10 rounded-lg bg-fiber-blue px-4 text-sm font-semibold text-white hover:bg-blue-800">
        Search
      </button>
      {searchText && (
        <a href={viewHref(view, "")} className="flex h-10 items-center px-2 text-sm text-gray-600 hover:underline">
          Clear
        </a>
      )}
    </form>
  );
}

function SoldScoreboard({ rows }: { rows: Array<{ closer: string; sold: number }> }) {
  if (rows.length === 0) return null;
  return (
    <section aria-label="Sales by rep" className="mb-4 flex flex-wrap gap-2">
      {rows.map((row) => (
        <div key={row.closer} className="rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm">
          <span className="font-semibold text-gray-900">{row.closer}</span>
          <span className="ml-2 font-bold text-green-800">{row.sold} sold</span>
        </div>
      ))}
    </section>
  );
}

function LeadRow({ lead }: { lead: LeadListItem }) {
  const name = lead.first_name ? `${lead.first_name} ${lead.last_name ?? ""}`.trim() : lead.full_name;
  const mapIsp = lead.serviceability?.isp ? ` — ${labelIsp(lead.serviceability.isp)}` : "";
  return (
    <tr className="align-top">
      <td className="px-3 py-2 font-mono font-semibold text-gray-900">{formatLeadNumber(lead.lead_number)}</td>
      <td className="px-3 py-2 whitespace-nowrap text-gray-700">{formatWhen(lead.created_at)}</td>
      <td className="px-3 py-2 font-semibold text-gray-900">
        {name}
        {lead.date_of_birth && <div className="text-xs font-normal text-gray-500">DOB {lead.date_of_birth}</div>}
        {autopayChoice(lead) && <div className="text-xs font-normal text-gray-500">Autopay: {autopayChoice(lead)}</div>}
        {customerNotes(lead) && (
          <div className="mt-1 max-w-[16rem] whitespace-pre-wrap rounded bg-blue-50 px-2 py-1 text-xs font-normal text-gray-800">Note: {customerNotes(lead)}</div>
        )}
      </td>
      <td className="px-3 py-2 whitespace-nowrap">
        <a href={`tel:+1${lead.phone}`} className="text-fiber-blue hover:underline">
          {formatPhone(lead.phone)}
        </a>
        {lead.contact_preference === "text" && (
          <div className="mt-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800">Prefers text first</div>
        )}
      </td>
      <td className="px-3 py-2 text-gray-700">{lead.email ?? "—"}</td>
      <td className="px-3 py-2 text-gray-700">
        {lead.service_address}
        <div className="text-xs text-gray-500">
          {lead.city}, {lead.state} {lead.zip}
        </div>
      </td>
      <td className="px-3 py-2 text-gray-900">{labelIsp(lead.isp_declared)}</td>
      <td className="px-3 py-2 text-gray-700">{labelSpeed(lead.preferred_speed)}</td>
      <td className="px-3 py-2 text-gray-700">
        {(lead.serviceability_status ?? "unknown").replace("_", " ")}
        {mapIsp}
      </td>
      <td className="px-3 py-2 text-gray-700">
        {CHANNEL_LABELS[lead.lead_channel] ?? lead.lead_channel}
        {lead.rep_slug && <div className="text-xs text-gray-500">{lead.rep_slug}</div>}
        {lead.utm_campaign && <div className="text-xs text-gray-500">{lead.utm_campaign}</div>}
        {lead.utm_content && <div className="text-xs text-gray-500">{lead.utm_content}</div>}
      </td>
      <td className="px-3 py-2">
        <LeadStatusEditor leadId={lead.id} status={lead.status} closerName={lead.closer_name} closerNote={lead.closer_note} />
        <LeadRowActions leadId={lead.id} leadLabel={formatLeadNumber(lead.lead_number)} isArchived={Boolean(lead.archived_at)} />
      </td>
      <td className="px-3 py-2 text-xs text-gray-500">
        {lead.consent_contact ? `yes · ${lead.consent_text_version ?? ""}` : "no"}
      </td>
    </tr>
  );
}

function labelIsp(isp: string | null | undefined): string {
  if (!isp) return "—";
  return isp in ISP_LABELS ? ISP_LABELS[isp as LeadIsp] : isp;
}

function labelSpeed(speed: string | null | undefined): string {
  if (!speed) return "—";
  return speed in SPEED_LABELS ? SPEED_LABELS[speed as PreferredSpeed] : speed;
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("en-US", { timeZone: "America/Chicago", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function formatPhone(digits: string): string {
  return digits.length === 10 ? `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}` : digits;
}
