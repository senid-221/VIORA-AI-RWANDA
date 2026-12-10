import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarDays, CheckCircle2, ClipboardList, Plus, Search, Stethoscope, UserRound, X } from "lucide-react";

type Doctor = { id: string; full_name: string; specialty: string; status: string };
type Patient = { id: string; patient_number: string; full_name: string; date_of_birth: string | null; gender: string; phone: string; email: string | null; address: string; created_at: string };
type Appointment = { id: string; scheduled_at: string; reason: string; status: string; patient_id: string; patient_number: string; patient_name: string; doctor_id: string; doctor_name: string; specialty: string };
type Visit = { id: string; symptoms: string; diagnosis: string; clinical_notes: string; recorded_at: string; patient_id: string; patient_number: string; patient_name: string; doctor_name: string; specialty: string };
type Section = "patients" | "appointments" | "visits";
type Props = { section: Section; doctors: Doctor[] };

const card = "rounded-xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(15,35,48,.035)]";
const input = "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10";
const label = "text-xs font-semibold text-slate-600";
const button = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#1675b9] px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-[#11649f] disabled:cursor-not-allowed disabled:opacity-50";
const statusTone = (status: string) => status === "Yemejwe" || status === "Yarangiye" || status === "Yageze" ? "bg-emerald-50 text-emerald-700" : status === "Yahagaritswe" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-800";
const dateLabel = (value: string) => new Date(value).toLocaleString("rw-RW", { dateStyle: "medium", timeStyle: "short" });

export function InstitutionClinicalWorkspace({ section, doctors }: Props) {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [visits, setVisits] = useState<Visit[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<"patient" | "appointment" | "visit" | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const response = await fetch("/api/clinical", { credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Ntibyashobotse gufungura amakuru.");
      setPatients(data.patients || []); setAppointments(data.appointments || []); setVisits(data.visits || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Habaye ikibazo."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function submit(event: React.FormEvent<HTMLFormElement>, endpoint: string, body: Record<string, string>, success: string) {
    event.preventDefault(); setSaving(true); setError(""); setNotice("");
    try {
      const response = await fetch(endpoint, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Ntibyashobotse kubika amakuru.");
      setNotice(success); setModal(null); await load();
    } catch (e) { setError(e instanceof Error ? e.message : "Habaye ikibazo."); }
    finally { setSaving(false); }
  }

  async function updateStatus(id: string, status: string) {
    setError(""); setNotice("");
    try {
      const response = await fetch(`/api/clinical/appointments/${encodeURIComponent(id)}/status`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }) });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Ntibyashobotse guhindura gahunda.");
      setAppointments((old) => old.map((a) => a.id === id ? { ...a, status: data.appointment.status } : a));
      setNotice("Imiterere ya gahunda yahinduwe.");
    } catch (e) { setError(e instanceof Error ? e.message : "Habaye ikibazo."); }
  }

  const filteredPatients = useMemo(() => patients.filter((p) => [p.patient_number, p.full_name, p.phone].join(" ").toLowerCase().includes(search.toLowerCase())), [patients, search]);
  const filteredAppointments = useMemo(() => appointments.filter((a) => [a.patient_name, a.patient_number, a.doctor_name, a.reason].join(" ").toLowerCase().includes(search.toLowerCase())), [appointments, search]);
  const filteredVisits = useMemo(() => visits.filter((v) => [v.patient_name, v.patient_number, v.doctor_name, v.diagnosis].join(" ").toLowerCase().includes(search.toLowerCase())), [visits, search]);
  const verifiedDoctors = doctors.filter((d) => d.status === "verified");
  const titles = { patients: "Abarwayi", appointments: "Gahunda zo kwa muganga", visits: "Kwakira abarwayi n'inyandiko z'isuzuma" };
  const descriptions = { patients: "Andika umurwayi mushya kandi ucunge imyirondoro ibitswe muri Neon.", appointments: "Tegura igihe umurwayi azabonana n'umuganga wemejwe.", visits: "Andika ibimenyetso, isuzuma n'inyandiko z'umuganga ku murwayi." };
  const canAdd = section === "patients" || (section === "appointments" && patients.length > 0 && verifiedDoctors.length > 0) || (section === "visits" && patients.length > 0 && verifiedDoctors.length > 0);

  if (loading) return <div className={card + " p-12 text-center text-sm font-semibold text-slate-500"}>Turimo gufungura dosiye z'ubuvuzi…</div>;

  return <div>
    <div className="mb-5 flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
      <div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-sky-700">VIORA EMR / Ubuvuzi</p><h2 className="mt-1 text-xl font-extrabold">{titles[section]}</h2><p className="mt-1 text-xs text-slate-500">{descriptions[section]}</p></div>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Shakisha..." className="w-full rounded-lg border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-xs outline-none focus:border-sky-500 sm:w-56"/></div>
        {canAdd && <button className={button} onClick={() => setModal(section === "patients" ? "patient" : section === "appointments" ? "appointment" : "visit")}><Plus size={15}/>{section === "patients" ? "Andika umurwayi" : section === "appointments" ? "Tegura gahunda" : "Andika isuzuma"}</button>}
      </div>
    </div>
    {error && <p role="alert" className="mb-3 rounded-lg border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
    {notice && <p role="status" className="mb-3 flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-xs text-emerald-800"><CheckCircle2 size={15}/>{notice}</p>}
    {section === "patients" && <section className={card + " overflow-hidden"}>
      <div className="flex items-center justify-between border-b border-slate-100 p-4"><div><h3 className="text-sm font-extrabold">Urutonde rw'abarwayi</h3><p className="mt-1 text-[10px] text-slate-500">{patients.length} banditswe muri iki kigo</p></div><span className="rounded-lg bg-sky-50 p-2 text-sky-700"><UserRound size={18}/></span></div>
      {filteredPatients.length ? <div className="overflow-x-auto"><table className="w-full min-w-[720px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Nimero</th><th className="px-4 py-3">Amazina</th><th className="px-4 py-3">Igitsina</th><th className="px-4 py-3">Telefoni</th><th className="px-4 py-3">Aderesi</th><th className="px-4 py-3">Yanditswe</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredPatients.map((p) => <tr key={p.id} className="hover:bg-slate-50/70"><td className="px-4 py-3 font-bold text-sky-700">{p.patient_number}</td><td className="px-4 py-3 font-semibold text-slate-800">{p.full_name}</td><td className="px-4 py-3 text-slate-600">{p.gender}</td><td className="px-4 py-3 text-slate-600">{p.phone}</td><td className="px-4 py-3 text-slate-600">{p.address}</td><td className="px-4 py-3 text-slate-500">{dateLabel(p.created_at)}</td></tr>)}</tbody></table></div> : <Empty icon="patients" text={patients.length ? "Nta murwayi uhuye n'ibyo washakishije." : "Nta murwayi urandikwa. Kanda 'Andika umurwayi' kugira ngo utangire."}/>}
    </section>}
    {section === "appointments" && <section className={card + " overflow-hidden"}>
      <div className="flex items-center justify-between border-b border-slate-100 p-4"><div><h3 className="text-sm font-extrabold">Gahunda zose</h3><p className="mt-1 text-[10px] text-slate-500">{appointments.length} gahunda zibitswe</p></div><CalendarDays className="text-sky-700" size={19}/></div>
      {filteredAppointments.length ? <div className="overflow-x-auto"><table className="w-full min-w-[850px] text-left text-xs"><thead className="bg-slate-50 text-[10px] uppercase tracking-wide text-slate-500"><tr><th className="px-4 py-3">Umurwayi</th><th className="px-4 py-3">Umuganga</th><th className="px-4 py-3">Impamvu</th><th className="px-4 py-3">Itariki n'isaha</th><th className="px-4 py-3">Imiterere</th><th className="px-4 py-3">Hindura</th></tr></thead><tbody className="divide-y divide-slate-100">{filteredAppointments.map((a) => <tr key={a.id}><td className="px-4 py-3"><p className="font-bold">{a.patient_name}</p><p className="mt-1 text-[10px] text-slate-400">{a.patient_number}</p></td><td className="px-4 py-3"><p className="font-semibold">{a.doctor_name}</p><p className="mt-1 text-[10px] text-slate-400">{a.specialty}</p></td><td className="px-4 py-3 text-slate-600">{a.reason}</td><td className="px-4 py-3 text-slate-600">{dateLabel(a.scheduled_at)}</td><td className="px-4 py-3"><span className={"rounded-full px-2 py-1 text-[10px] font-bold " + statusTone(a.status)}>{a.status}</span></td><td className="px-4 py-3"><select aria-label="Hindura imiterere ya gahunda" value={a.status} onChange={(e) => void updateStatus(a.id, e.target.value)} className="rounded-md border border-slate-200 bg-white px-2 py-1.5 text-[10px]"><option>Yateganyijwe</option><option>Yemejwe</option><option>Yageze</option><option>Yarangiye</option><option>Yahagaritswe</option></select></td></tr>)}</tbody></table></div> : <Empty icon="appointments" text={appointments.length ? "Nta gahunda ibonetse." : "Nta gahunda irategurwa. Banza wandike umurwayi kandi habeho umuganga wemejwe."}/>}
    </section>}
    {section === "visits" && <section className={card + " overflow-hidden"}>
      <div className="flex items-center justify-between border-b border-slate-100 p-4"><div><h3 className="text-sm font-extrabold">Inyandiko z'isuzuma</h3><p className="mt-1 text-[10px] text-slate-500">{visits.length} nyandiko zibitswe</p></div><ClipboardList className="text-sky-700" size={19}/></div>
      {filteredVisits.length ? <div className="divide-y divide-slate-100">{filteredVisits.map((v) => <article key={v.id} className="p-4 sm:p-5"><div className="flex flex-col justify-between gap-2 sm:flex-row"><div><p className="text-xs font-extrabold">{v.patient_name} <span className="ml-1 font-semibold text-sky-700">{v.patient_number}</span></p><p className="mt-1 text-[10px] text-slate-500">{v.doctor_name} · {v.specialty}</p></div><span className="text-[10px] text-slate-400">{dateLabel(v.recorded_at)}</span></div><div className="mt-3 grid gap-3 md:grid-cols-3"><div className="rounded-lg bg-slate-50 p-3"><p className="text-[10px] font-bold text-slate-500">Ibimenyetso</p><p className="mt-1 whitespace-pre-wrap text-xs leading-5">{v.symptoms}</p></div><div className="rounded-lg bg-slate-50 p-3"><p className="text-[10px] font-bold text-slate-500">Isuzuma rya muganga</p><p className="mt-1 whitespace-pre-wrap text-xs leading-5">{v.diagnosis}</p></div><div className="rounded-lg bg-slate-50 p-3"><p className="text-[10px] font-bold text-slate-500">Ibisobanuro by'inyongera</p><p className="mt-1 whitespace-pre-wrap text-xs leading-5">{v.clinical_notes}</p></div></div></article>)})}</div> : <Empty icon="visits" text={visits.length ? "Nta nyandiko ihuye n'ibyo washakishije." : "Nta nyandiko y'isuzuma irandikwa."}/>}
    </section>}
    {section !== "patients" && patients.length === 0 && <p className="mt-3 text-[10px] text-slate-500">Inama: tangira wandika umurwayi mu gice cy'Abarwayi.</p>}
    {section !== "patients" && patients.length > 0 && verifiedDoctors.length === 0 && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">Nta muganga wemejwe uraboneka. Gahunda n'inyandiko z'isuzuma bisaba umuganga wamaze kugenzurwa.</p>}
    {modal && <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0b1822]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"><section role="dialog" aria-modal="true" className="max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"><div className="flex items-start justify-between border-b border-slate-100 px-5 py-4"><div><p className="text-[10px] font-bold uppercase tracking-[.14em] text-sky-700">VIORA EMR / {titles[section]}</p><h3 className="mt-1 text-lg font-extrabold">{modal === "patient" ? "Andika umurwayi mushya" : modal === "appointment" ? "Tegura gahunda nshya" : "Andika ibyavuye mu isuzuma"}</h3></div><button onClick={() => setModal(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18}/></button></div>
      {modal === "patient" && <form onSubmit={(e) => { const f = new FormData(e.currentTarget); void submit(e,"/api/clinical/patients",{fullName:String(f.get("fullName")||""),dateOfBirth:String(f.get("dateOfBirth")||""),gender:String(f.get("gender")||""),phone:String(f.get("phone")||""),email:String(f.get("email")||""),address:String(f.get("address")||"")},"Umurwayi yanditswe neza."); }} className="grid gap-4 p-5 sm:grid-cols-2"><label className={label}>Amazina yose<input required name="fullName" className={input} placeholder="Amazina y'umurwayi"/></label><label className={label}>Itariki y'amavuko<input name="dateOfBirth" type="date" className={input}/></label><label className={label}>Igitsina<select required name="gender" className={input}><option value="">Hitamo</option><option>Gabo</option><option>Gore</option><option>Ikindi</option><option>Ntabwo yagaragaje</option></select></label><label className={label}>Telefoni<input required name="phone" type="tel" className={input} placeholder="+250 7…"/></label><label className={label}>Imeyili<input name="email" type="email" className={input} placeholder="umurwayi@example.com"/></label><label className={label}>Aho atuye<input required name="address" className={input} placeholder="Akarere, umurenge…"/></label><div className="sm:col-span-2 flex justify-end border-t border-slate-100 pt-4"><button disabled={saving} className={button}>{saving ? "Birimo kubikwa…" : "Bika umurwayi"}</button></div></form>}
      {modal === "appointment" && <form onSubmit={(e) => { const f = new FormData(e.currentTarget); void submit(e,"/api/clinical/appointments",{patientId:String(f.get("patientId")||""),doctorId:String(f.get("doctorId")||""),scheduledAt:String(f.get("scheduledAt")||""),reason:String(f.get("reason")||"")},"Gahunda yanditswe neza."); }} className="grid gap-4 p-5 sm:grid-cols-2"><label className={label}>Umurwayi<select required name="patientId" className={input}><option value="">Hitamo umurwayi</option>{patients.map((p)=><option key={p.id} value={p.id}>{p.patient_number} · {p.full_name}</option>)}</select></label><label className={label}>Umuganga wemejwe<select required name="doctorId" className={input}><option value="">Hitamo umuganga</option>{verifiedDoctors.map((d)=><option key={d.id} value={d.id}>{d.full_name} · {d.specialty}</option>)}</select></label><label className={label}>Itariki n'isaha<input required type="datetime-local" name="scheduledAt" min={new Date(Date.now()+60000).toISOString().slice(0,16)} className={input}/></label><label className={label}>Impamvu yo kubonana<input required name="reason" className={input} placeholder="Urugero: Isuzuma rusange"/></label><div className="sm:col-span-2 flex justify-end border-t border-slate-100 pt-4"><button disabled={saving} className={button}>{saving ? "Birimo kubikwa…" : "Bika gahunda"}</button></div></form>}
      {modal === "visit" && <form onSubmit={(e) => { const f = new FormData(e.currentTarget); void submit(e,"/api/clinical/visits",{patientId:String(f.get("patientId")||""),doctorId:String(f.get("doctorId")||""),symptoms:String(f.get("symptoms")||""),diagnosis:String(f.get("diagnosis")||""),clinicalNotes:String(f.get("clinicalNotes")||"")},"Inyandiko y'isuzuma yabitswe."); }} className="grid gap-4 p-5 sm:grid-cols-2"><label className={label}>Umurwayi<select required name="patientId" className={input}><option value="">Hitamo umurwayi</option>{patients.map((p)=><option key={p.id} value={p.id}>{p.patient_number} · {p.full_name}</option>)}</select></label><label className={label}>Umuganga wemejwe<select required name="doctorId" className={input}><option value="">Hitamo umuganga</option>{verifiedDoctors.map((d)=><option key={d.id} value={d.id}>{d.full_name} · {d.specialty}</option>)}</select></label><label className={label+" sm:col-span-2"}>Ibimenyetso umurwayi agaragaza<textarea required name="symptoms" rows={3} className={input}/></label><label className={label+" sm:col-span-2"}>Isuzuma rya muganga<textarea required name="diagnosis" rows={3} className={input}/></label><label className={label+" sm:col-span-2"}>Ibisobanuro n'inama by'inyongera<textarea required name="clinicalNotes" rows={3} className={input}/></label><div className="sm:col-span-2 rounded-lg bg-amber-50 p-3 text-[10px] leading-5 text-amber-800">Andika amakuru ashingiye ku isuzuma ryakozwe n'umuganga ubifitiye uburenganzira. Aya makuru ni ibanga ry'umurwayi.</div><div className="sm:col-span-2 flex justify-end border-t border-slate-100 pt-4"><button disabled={saving} className={button}>{saving ? "Birimo kubikwa…" : "Bika inyandiko"}</button></div></form>}
    </section></div>}
  </div>;
}

function Empty({ text, icon }: { text: string; icon: "patients" | "appointments" | "visits" }) {
  const Icon = icon === "patients" ? UserRound : icon === "appointments" ? CalendarDays : Stethoscope;
  return <div className="px-5 py-14 text-center"><span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-sky-50 text-sky-700"><Icon size={23}/></span><p className="mx-auto mt-3 max-w-md text-xs leading-5 text-slate-500">{text}</p></div>;
}
