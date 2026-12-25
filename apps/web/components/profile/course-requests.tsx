"use client";

import { Search } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { newRequestKey } from "@semms/api";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FooterBar, Group, Row, RowValue } from "@/components/ui/list";

type Option = { offering_id: string; code: string; title: string; level: string; semester: string; period: string };
type RequestRow = { id: string; code: string; title: string; status: string; created_at: string };

export function CourseRequests() {
  const [search, setSearch] = useState(""); const [options, setOptions] = useState<Option[]>([]); const [requests, setRequests] = useState<RequestRow[]>([]);
  const [selected, setSelected] = useState<string[]>([]); const [busy, setBusy] = useState(false); const [message, setMessage] = useState<string | null>(null);
  const load = useCallback(async (signal?: AbortSignal) => { const { data, error } = await getBrowserSupabase().rpc("get_student_course_request_options_v1", { p_search: search }).abortSignal(signal ?? new AbortController().signal); if (signal?.aborted) return; if (!error) { const x = data as { courses?: Option[]; requests?: RequestRow[] }; setOptions(x.courses ?? []); setRequests(x.requests ?? []); } }, [search]);
  useEffect(() => {
    const controller = new AbortController();
    queueMicrotask(() => {
      if (!controller.signal.aborted) void load(controller.signal);
    });
    return () => controller.abort();
  }, [load]);
  async function submit() { if (!selected.length) return; setBusy(true); setMessage(null); const { error } = await getBrowserSupabase().rpc("create_student_course_requests_v1", { p_offering_ids: selected, p_request_key: newRequestKey() }); setBusy(false); if (error) setMessage(error.message); else { setSelected([]); setMessage("Course request sent for admin approval."); await load(); } }
  return <>
    <Group title="Add a course" note="Choose up to three courses offered in your department. An administrator approves them.">
      <label className="search-line"><span className="sr-only">Search available courses</span><Search size={18} aria-hidden /><Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search by code or title" type="search" /></label>
      {options.map(o => <label key={o.offering_id} className="row check-row">
        <span className="row-copy"><span className="row-title">{o.title}</span><span className="row-sub">{[o.code, o.level, o.semester, o.period].filter(Boolean).join(", ")}</span></span>
        <input type="checkbox" className="check-box" checked={selected.includes(o.offering_id)} disabled={!selected.includes(o.offering_id) && selected.length >= 3} onChange={() => setSelected(s => s.includes(o.offering_id) ? s.filter(x => x !== o.offering_id) : [...s, o.offering_id])} />
      </label>)}
      {!options.length ? <p className="group-note">No additional published courses are available.</p> : null}
    </Group>
    {requests.length ? <Group title="Your requests">{requests.map(r => <Row key={r.id} title={r.title} sub={r.code} trail={<RowValue><span className="capitalize">{r.status}</span></RowValue>} />)}</Group> : null}
    {message ? <p role="status" className="screen-note">{message}</p> : null}
    <FooterBar><Button onClick={() => void submit()} loading={busy} disabled={!selected.length}>{selected.length ? `Request ${selected.length} ${selected.length === 1 ? "course" : "courses"}` : "Request courses"}</Button></FooterBar>
  </>;
}
