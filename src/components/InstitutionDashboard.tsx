import { useCallback, useEffect, useMemo, useState } from "react";
import { InstitutionClinicalWorkspace } from "./InstitutionClinicalWorkspace";
import {
  Activity, ArrowLeft, BadgeCheck, Bell, Building2, CalendarDays, CheckCircle2,
  ChevronRight, ClipboardList, CreditCard, FileText, FlaskConical, Grid2X2,
  Hospital, LayoutDashboard, LogOut, MapPin, Menu, Pill, Plus, Search,
  Settings, ShieldCheck, Stethoscope, Users, Wallet, X,
} from "lucide-react";

type Institution = { id: string; institution_name: string; facility_type: string; license_number: string; district: string; address: string; phone: string; status: string };
type Doctor = { id: string; full_name: string; specialty: string; qualifications: string; education: string; registration_number: string; phone: string; status: string };
type Section = "dashboard" | "patients" | "doctors" | "appointments" | "visits" | "laboratory" | "pharmacy" | "billing" | "settings";

const navGroups = [
  { title: "AHABANZA", items: [{ id: "dashboard", label: "Incamake", icon: LayoutDashboard }] },
  { title: "UBUVUZI", items: [
    { id: "patients", label: "Abarwayi", icon: Users },
    { id: "doctors", label: "Abaganga", icon: Stethoscope },
    { id: "appointments", label: "Gahunda", icon: CalendarDays },
    { id: "visits", label: "Kwakira abarwayi", icon: ClipboardList },
    { id: "laboratory", label: "Laboratwari", icon: FlaskConical },
    { id: "pharmacy", label: "Farumasi", icon: Pill },
  ] },
  { title: "IMICUNGIRE", items: [
    { id: "billing", label: "Kwishyura", icon: Wallet },
    { id: "settings", label: "Igenamiterere", icon: Settings },
  ] },
] as const;

const card = "rounded-xl border border-slate-200/80 bg-white shadow-[0_2px_10px_rgba(15,35,48,.035)]";
const input = "mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-sky-500 focus:ring-4 focus:ring-sky-500/10";
const label = "text-xs font-semibold text-slate-600";

export function InstitutionDashboard() {
  const [institution, setInstitution] = useState<Institution | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [section, setSection] = useState<Section>("dashboard");
  const [showDoctorForm, setShowDoctorForm] = useState(false);
  const [search, setSearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/institution", { credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Ntibyashobotse gufungura amakuru y'ikigo.");
      setInstitution(data.institution);
      setDoctors(data.doctors || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Habaye ikibazo."); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function submitForm(event: React.FormEvent<HTMLFormElement>, endpoint: string, body: Record<string, string>) {
    event.preventDefault(); setError(""); setNotice(""); setSaving(true);
    try {
      const response = await fetch(endpoint, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Ntibyashobotse kubika amakuru.");
      if (data.institution) { setInstitution(data.institution); setDoctors(data.doctors || []); }
      if (data.doctor) setDoctors((old) => [data.doctor, ...old]);
      setNotice(endpoint.endsWith("/register") ? "Ibisabwa byo kwandikisha ikigo byoherejwe. Dutegereje igenzura." : "Umuganga yongewemo. Dutegereje kugenzura umwirondoro we w'akazi.");
      setShowDoctorForm(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Habaye ikibazo."); }
    finally { setSaving(false); }
  }

  const filtered = useMemo(() => doctors.filter((d) => [d.full_name, d.specialty, d.registration_number].join(" ").toLowerCase().includes(search.toLowerCase())), [doctors, search]);
  const verifiedDoctors = doctors.filter((d) => d.status === "verified").length;
  const pendingDoctors = doctors.filter((d) => d.status !== "verified").length;

  if (loading) return <div className="grid min-h-dvh place-items-center bg-[#f3f6fa] text-sm font-semibold text-slate-500">Turimo gufungura amakuru y'ikigo…</div>;

  if (!institution) return (
    <main className="min-h-dvh bg-[#f3f6fa] px-4 py-8 sm:px-6">
      <section className={card + " mx-auto max-w-3xl overflow-hidden"}>
        <div className="bg-[#10202d] px-6 py-8 text-white sm:px-9">
          <div className="mb-4 grid h-12 w-12 place-items-center rounded-xl bg-sky-500/20 text-sky-300"><Hospital size={25}/></div>
          <p className="text-xs font-bold uppercase tracking-[.16em] text-sky-300">VIORA · Ibigo nderabuzima</p>
          <h1 className="mt-2 text-2xl font-extrabold">Andikisha ikigo cyanyu</h1>
          <p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">Andika amakuru y'ibanze y'ikigo. Nyuma yo kwandikwa, muzashobora kongeramo abaganga no kohereza ibyangombwa byabo ngo bisuzumwe.</p>
        </div>
        <form onSubmit={(e) => { const f = new FormData(e.currentTarget); void submitForm(e, "/api/institution/register", {
          institutionName: String(f.get("institutionName") || ""), facilityType: String(f.get("facilityType") || ""),
          licenseNumber: String(f.get("licenseNumber") || ""), district: String(f.get("district") || ""),
          address: String(f.get("address") || ""), phone: String(f.get("phone") || ""),
        }); }} className="grid gap-4 p-6 sm:grid-cols-2 sm:p-8">
          <label className={label}>Izina ry'ibitaro / ikigo<input required name="institutionName" className={input} placeholder="Urugero: Ibitaro bya Kigali"/></label>
          <label className={label}>Ubwoko bw'ikigo<select required name="facilityType" className={input}><option value="">Hitamo</option><option>Ibitaro</option><option>Ikigo nderabuzima</option><option>Ivuriro</option><option>Ivuriro ryihariye</option><option>Polyclinique</option></select></label>
          <label className={label}>Nimero y'icyemezo cy'ikigo<input required name="licenseNumber" className={input} placeholder="Nimero yemewe"/></label>
          <label className={label}>Akarere<input required name="district" className={input} placeholder="Urugero: Gasabo"/></label>
          <label className={label}>Aderesi yuzuye<input required name="address" className={input} placeholder="Umurenge, akagari…"/></label>
          <label className={label}>Telefoni y'ikigo<input required name="phone" type="tel" className={input} placeholder="+250 7…"/></label>
          {error && <p role="alert" className="sm:col-span-2 rounded-lg bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
          <div className="sm:col-span-2 flex flex-col-reverse justify-between gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center">
            <p className="max-w-md text-xs leading-5 text-slate-500">Ikigo kibanza gusuzumwa mbere y'uko abaganga bacyo bagaragara ku rubuga rw'abarwayi.</p>
            <button disabled={saving} className="rounded-lg bg-[#1675b9] px-5 py-3 text-sm font-bold text-white hover:bg-[#11649f] disabled:opacity-50">{saving ? "Birimo koherezwa…" : "Ohereza ubusabe"} <ChevronRight className="ml-1 inline" size={16}/></button>
          </div>
        </form>
      </section>
    </main>
  );

  const pageTitles: Record<Section, string> = {
    dashboard: "Incamake y'ikigo", patients: "Abarwayi", doctors: "Abaganga", appointments: "Gahunda zo kwa muganga",
    visits: "Kwakira abarwayi", laboratory: "Laboratwari", pharmacy: "Farumasi", billing: "Kwishyura n'inyemezabwishyu", settings: "Igenamiterere",
  };
  const pageDescriptions: Record<Section, string> = {
    dashboard: "Reba uko ibikorwa by'ikigo bihagaze uyu munsi.", patients: "Umwirondoro n'amakuru y'abagana ikigo.", doctors: "Abaganga n'inzobere biyandikishije muri iki kigo.",
    appointments: "Gahunda zo kubonana n'abaganga.", visits: "Kwakira umurwayi no gukurikirana urugendo rwe.", laboratory: "Ibisubizo n'ibizamini bya laboratwari.",
    pharmacy: "Imiti n'ibikorwa bya farumasi.", billing: "Inyemezabwishyu n'ubwishyu bw'abarwayi.", settings: "Amakuru n'imiterere y'ikigo.",
  };

  const placeholderPages: Partial<Record<Section, { title: string; detail: string; icon: typeof Users }>> = {
    patients: { title: "Gucunga abarwayi", detail: "Igice cyo kwandikisha umurwayi no gucunga dosiye ye y'ubuvuzi kizahuzwa na seriveri y'abarwayi. Kugeza ubu nta makuru y'abarwayi abitswe muri iyi sisitemu.", icon: Users },
    appointments: { title: "Gahunda zo kubonana", detail: "Guhuza gahunda z'abarwayi n'abaganga no guhindura uko gahunda ihagaze biracyategurwa.", icon: CalendarDays },
    visits: { title: "Urugendo rw'umurwayi", detail: "Kwakira umurwayi, kumwandikira ibimenyetso n'ibipimo, no kohereza amakuru kwa muganga biracyategurwa.", icon: ClipboardList },
    laboratory: { title: "Ibisubizo bya laboratwari", detail: "Gusaba ibizamini, kwandika ibisubizo no kubihuza na dosiye y'umurwayi biracyategurwa.", icon: FlaskConical },
    pharmacy: { title: "Imicungire ya farumasi", detail: "Kwandika imiti, kubika ingano isigaye no gutanga imiti hakurikijwe inyandiko ya muganga biracyategurwa.", icon: Pill },
    billing: { title: "Inyemezabwishyu", detail: "Kubara serivisi zatanzwe, kwandika ubwishyu no gukora inyemezabwishyu biracyategurwa. Nta mafaranga yishyuwe abitswe muri iyi verisiyo.", icon: CreditCard },
    settings: { title: "Igenamiterere ry'ikigo", detail: "Hano hazabikwa amakuru y'ikigo, abakozi bafite uburenganzira n'ibindi bipimo by'imikorere.", icon: Settings },
  };

  return (
    <main className="min-h-dvh bg-[#f3f6fa] text-[#172533]">
      <div className="flex min-h-dvh">
        {sidebarOpen && <button aria-label="Funga menu" onClick={() => setSidebarOpen(false)} className="fixed inset-0 z-30 bg-black/40 lg:hidden"/>}
        <aside className={`fixed inset-y-0 left-0 z-40 flex w-[248px] flex-col bg-[#101820] text-white transition-transform lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}`}>
          <div className="flex h-[68px] items-center justify-between border-b border-white/10 px-5">
            <div className="flex items-center gap-2.5"><span className="grid h-8 w-8 place-items-center rounded-lg bg-sky-500 text-white"><Activity size={19}/></span><div><p className="text-sm font-extrabold tracking-wide">VIORA <span className="text-sky-400">EMR</span></p><p className="text-[9px] text-slate-400">Sisitemu y'ikigo nderabuzima</p></div></div>
            <button onClick={() => setSidebarOpen(false)} className="rounded-md p-1 text-slate-400 hover:bg-white/10 lg:hidden"><X size={17}/></button>
          </div>
          <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
            {navGroups.map((group) => <div key={group.title}><p className="mb-2 px-3 text-[10px] font-bold tracking-[.14em] text-slate-500">{group.title}</p><div className="space-y-1">{group.items.map((item) => { const Icon = item.icon; const active = section === item.id; return <button key={item.id} onClick={() => { setSection(item.id as Section); setSidebarOpen(false); setError(""); setNotice(""); }} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-xs font-semibold transition ${active ? "bg-[#1675b9] text-white shadow-md shadow-sky-950/20" : "text-slate-300 hover:bg-white/7 hover:text-white"}`}><Icon size={16}/>{item.label}{active && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-white"/>}</button>; })}</div></div>)}
          </nav>
          <div className="border-t border-white/10 p-4"><p className="truncate text-xs font-bold text-white">{institution.institution_name}</p><p className="mt-1 text-[10px] text-slate-400">{institution.district}, Rwanda</p><button onClick={() => { void fetch("/api/auth/logout", { method: "POST", credentials: "include" }).then(() => window.location.assign("/")); }} className="mt-3 flex items-center gap-2 text-xs text-slate-400 hover:text-white"><LogOut size={14}/> Sohoka</button></div>
        </aside>

        <section className="min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-7">
            <div className="flex min-w-0 items-center gap-3"><button onClick={() => setSidebarOpen(true)} className="rounded-lg border border-slate-200 p-2 text-slate-600 lg:hidden"><Menu size={18}/></button><div className="relative hidden w-64 md:block"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={15}/><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Shakisha..." className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs outline-none focus:border-sky-500"/></div><div className="min-w-0 md:hidden"><p className="truncate text-xs font-bold">{institution.institution_name}</p><p className="text-[10px] text-slate-400">VIORA EMR</p></div></div>
            <div className="flex items-center gap-2"><span className={`hidden rounded-full px-3 py-1.5 text-[10px] font-bold sm:inline-flex ${institution.status === "verified" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>{institution.status === "verified" ? "Ikigo cyagenzuwe" : "Kitegereje igenzura"}</span><button className="relative rounded-lg border border-slate-200 p-2 text-slate-500"><Bell size={16}/><i className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-rose-500"/></button><button onClick={() => window.location.assign("/")} className="rounded-lg border border-slate-200 p-2 text-slate-500" title="Subira kuri VIORA"><ArrowLeft size={16}/></button></div>
          </header>

          <div className="mx-auto max-w-[1500px] px-4 py-6 sm:px-7 sm:py-8">
            <div className="mb-6 flex flex-col justify-between gap-3 sm:flex-row sm:items-end"><div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-sky-700">VIORA EMR / {institution.institution_name}</p><h1 className="mt-1 text-2xl font-extrabold tracking-tight">{pageTitles[section]}</h1><p className="mt-1 text-xs text-slate-500">{pageDescriptions[section]}</p></div>{section === "doctors" && <button onClick={() => setShowDoctorForm(true)} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1675b9] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#11649f]"><Plus size={16}/> Andika umuganga</button>}</div>
            {error && <p role="alert" className="mb-4 rounded-lg border border-rose-100 bg-rose-50 p-3 text-xs text-rose-700">{error}</p>}
            {notice && <p role="status" className="mb-4 flex items-center gap-2 rounded-lg border border-emerald-100 bg-emerald-50 p-3 text-xs text-emerald-800"><CheckCircle2 size={15}/>{notice}</p>}

            {section === "dashboard" && <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {[
                  { title: "Abaganga bose", value: doctors.length, note: "Abiyandikishije", icon: Stethoscope, tone: "bg-sky-50 text-sky-700" },
                  { title: "Abaganga bemejwe", value: verifiedDoctors, note: "Bamaze kugenzurwa", icon: BadgeCheck, tone: "bg-emerald-50 text-emerald-700" },
                  { title: "Bategereje igenzura", value: pendingDoctors, note: "Ibyangombwa bisuzumwa", icon: ClipboardList, tone: "bg-amber-50 text-amber-700" },
                  { title: "Imiterere y'ikigo", value: institution.status === "verified" ? "Byemejwe" : "Bitegereje", note: "Igenzura ry'ikigo", icon: ShieldCheck, tone: "bg-violet-50 text-violet-700" },
                ].map((item) => { const Icon = item.icon; return <article key={item.title} className={card + " p-4"}><div className="flex items-center justify-between"><p className="text-xs font-semibold text-slate-500">{item.title}</p><span className={`grid h-9 w-9 place-items-center rounded-lg ${item.tone}`}><Icon size={18}/></span></div><p className="mt-3 text-2xl font-extrabold tabular-nums">{item.value}</p><p className="mt-1 text-[10px] text-slate-400">{item.note}</p></article>; })}
              </div>
              <div className="mt-4 grid gap-4 xl:grid-cols-[1.3fr_.7fr]">
                <section className={card + " p-5"}><div className="flex items-center justify-between"><div><h2 className="text-sm font-extrabold">Abaganga baheruka kwiyandikisha</h2><p className="mt-1 text-[11px] text-slate-500">Urutonde rw'abaganga bo muri iki kigo.</p></div><button onClick={() => setSection("doctors")} className="text-xs font-bold text-sky-700">Reba bose <ChevronRight className="inline" size={14}/></button></div>{doctors.length ? <div className="mt-4 divide-y divide-slate-100">{doctors.slice(0,5).map((d) => <div key={d.id} className="flex items-center gap-3 py-3"><span className="grid h-9 w-9 place-items-center rounded-full bg-sky-50 text-xs font-extrabold text-sky-700">{d.full_name.split(" ").map((n) => n[0]).slice(0,2).join("").toUpperCase()}</span><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold">{d.full_name}</p><p className="mt-0.5 text-[10px] text-slate-500">{d.specialty}</p></div><span className={`rounded-full px-2 py-1 text-[9px] font-bold ${d.status === "verified" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{d.status === "verified" ? "Yemejwe" : "Irasuzumwa"}</span></div>)}</div> : <div className="py-10 text-center text-xs text-slate-400">Nta muganga uriyandikisha. Kanda kuri “Abaganga” kugira ngo wongere uwa mbere.</div>}</section>
                <section className={card + " p-5"}><div className="flex items-center gap-2"><Building2 className="text-sky-700" size={18}/><h2 className="text-sm font-extrabold">Amakuru y'ikigo</h2></div><p className="mt-4 text-sm font-extrabold">{institution.institution_name}</p><p className="mt-1 text-xs text-slate-500">{institution.facility_type} · {institution.license_number}</p><p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500"><MapPin size={14} className="mt-0.5 shrink-0"/>{institution.address}, {institution.district}</p><p className="mt-3 text-xs text-slate-500">{institution.phone}</p><div className="mt-5 rounded-lg bg-sky-50 p-3 text-[11px] leading-5 text-sky-900"><ShieldCheck className="mr-1 inline" size={14}/> Ibyangombwa by'ikigo n'abaganga bigomba kugenzurwa mbere yo gutangira kubigaragaza ku barwayi.</div></section>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[{label:"Abarwayi",icon:Users,id:"patients" as Section},{label:"Gahunda",icon:CalendarDays,id:"appointments" as Section},{label:"Laboratwari",icon:FlaskConical,id:"laboratory" as Section},{label:"Inyemezabwishyu",icon:FileText,id:"billing" as Section}].map((item) => {const Icon=item.icon;return <button key={item.id} onClick={() => setSection(item.id)} className={card+" flex items-center gap-3 p-4 text-left transition hover:-translate-y-0.5 hover:border-sky-200"}><span className="grid h-10 w-10 place-items-center rounded-lg bg-sky-50 text-sky-700"><Icon size={19}/></span><span className="text-xs font-bold">{item.label}</span><ChevronRight className="ml-auto text-slate-400" size={16}/></button>;})}</div>
            </>}

            {section === "doctors" && <section className={card + " p-4 sm:p-5"}><div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center"><div><h2 className="text-sm font-extrabold">Urutonde rw'abaganga</h2><p className="mt-1 text-[11px] text-slate-500">{doctors.length} biyandikishije · amakuru ava muri konti y'ikigo</p></div><div className="relative w-full sm:max-w-xs"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={search} onChange={(e)=>setSearch(e.target.value)} placeholder="Shakisha umuganga…" className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-xs outline-none focus:border-sky-500"/></div></div><div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{filtered.map((d)=> <article key={d.id} className="rounded-xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:shadow-md"><div className="flex items-start justify-between"><span className="rounded-md bg-sky-50 px-2 py-1 text-[10px] font-bold text-sky-700">#{d.registration_number}</span><span className={`h-2.5 w-2.5 rounded-full ${d.status==="verified"?"bg-emerald-500":"bg-amber-500"}`}/></div><div className="mt-4 flex flex-col items-center text-center"><span className="grid h-14 w-14 place-items-center rounded-full bg-sky-50 text-lg font-extrabold text-sky-700">{d.full_name.split(" ").map((n)=>n[0]).slice(0,2).join("").toUpperCase()}</span><h3 className="mt-2 text-sm font-extrabold">{d.full_name}</h3><p className="mt-1 text-xs text-slate-500">{d.specialty}</p></div><div className="mt-4 grid grid-cols-2 divide-x divide-slate-200 rounded-lg border border-slate-200 py-2 text-center"><div><p className="text-[10px] text-slate-400">Impamyabumenyi</p><p className="mt-1 text-[10px] font-bold">{d.qualifications}</p></div><div><p className="text-[10px] text-slate-400">Imiterere</p><p className="mt-1 text-[10px] font-bold">{d.status==="verified"?"Yemejwe":"Irasuzumwa"}</p></div></div><p className="mt-3 text-[11px] text-slate-500">{d.phone}</p><p className="mt-1 text-[10px] text-slate-400">{d.education}</p></article>)}{filtered.length===0 && <div className="col-span-full py-12 text-center text-xs text-slate-400">{doctors.length===0?"Nta muganga urandikwa. Kanda “Andika umuganga” kugira ngo utangire.":"Nta muganga uhuye n'ibyo washakishije."}</div>}</div></section>}

            {(section === "patients" || section === "appointments" || section === "visits") && <InstitutionClinicalWorkspace section={section} doctors={doctors}/>}
            {placeholderPages[section] && section !== "patients" && section !== "appointments" && section !== "visits" && (() => { const item=placeholderPages[section]!; const Icon=item.icon; return <section className={card+" mx-auto max-w-3xl p-6 sm:p-10"}><div className="mx-auto grid h-14 w-14 place-items-center rounded-xl bg-sky-50 text-sky-700"><Icon size={26}/></div><h2 className="mt-4 text-center text-lg font-extrabold">{item.title}</h2><p className="mx-auto mt-2 max-w-xl text-center text-sm leading-6 text-slate-500">{item.detail}</p><div className="mx-auto mt-5 w-fit rounded-full bg-amber-50 px-3 py-1.5 text-[10px] font-bold text-amber-800">Iki gice kiracyategurwa</div><div className="mt-6 rounded-lg border border-slate-100 bg-slate-50 p-4 text-center text-[11px] leading-5 text-slate-500">Iki gice ntikirabika amakuru muri sisitemu.</div></section>; })()}
          </div>
          <footer className="border-t border-slate-200 bg-white px-4 py-4 text-center text-[10px] text-slate-400">© 2026 VIORA AI Rwanda · Sisitemu y'ubuzima n'ibigo nderabuzima</footer>
        </section>
      </div>

      {showDoctorForm && <div className="fixed inset-0 z-50 flex items-end justify-center bg-[#0b1822]/55 p-0 backdrop-blur-sm sm:items-center sm:p-4"><section role="dialog" aria-modal="true" aria-labelledby="doctor-form-title" className="max-h-[94dvh] w-full max-w-3xl overflow-y-auto rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"><div className="flex items-start justify-between border-b border-slate-100 px-5 py-4 sm:px-7"><div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-sky-700">Abaganga / kwiyandikisha</p><h2 id="doctor-form-title" className="mt-1 text-lg font-extrabold">Andika umuganga mushya</h2><p className="mt-1 text-xs text-slate-500">Uzuza amakuru y'umwuga n'ibyangombwa by'umuganga.</p></div><button onClick={()=>setShowDoctorForm(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"><X size={18}/></button></div><form onSubmit={(e)=>{const f=new FormData(e.currentTarget);void submitForm(e,"/api/institution/doctors",{fullName:String(f.get("fullName")||""),specialty:String(f.get("specialty")||""),qualifications:String(f.get("qualifications")||""),education:String(f.get("education")||""),registrationNumber:String(f.get("registrationNumber")||""),phone:String(f.get("phone")||"")});}} className="grid gap-4 p-5 sm:grid-cols-2 sm:p-7"><label className={label}>Amazina yose<input required name="fullName" className={input} placeholder="Amazina y'umuganga"/></label><label className={label}>Icyiciro cy'ubuganga<input required name="specialty" className={input} placeholder="Urugero: Muganga rusange"/></label><label className={label}>Impamyabumenyi<input required name="qualifications" className={input} placeholder="Urugero: MD, MSc…"/></label><label className={label}>Amashuri yize<input required name="education" className={input} placeholder="Kaminuza n'amashuri y'ubuvuzi"/></label><label className={label}>Nimero y'uruhushya rw'umwuga<input required name="registrationNumber" className={input} placeholder="Nimero yo kwiyandikisha mu mwuga"/></label><label className={label}>Telefoni<input required type="tel" name="phone" className={input} placeholder="+250 7…"/></label><div className="sm:col-span-2 flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 sm:flex-row"><button type="button" onClick={()=>setShowDoctorForm(false)} className="rounded-lg border border-slate-200 px-5 py-2.5 text-xs font-bold text-slate-600">Hagarika</button><button disabled={saving} className="rounded-lg bg-[#1675b9] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#11649f] disabled:opacity-50">{saving?"Birimo kubikwa…":"Bika umuganga"}</button></div></form></section></div>}
    </main>
  );
}
