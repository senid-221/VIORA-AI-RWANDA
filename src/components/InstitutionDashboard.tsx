import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowLeft, BadgeCheck, Building2, CheckCircle2, ChevronRight, ClipboardList, GraduationCap, Hospital, LogOut, MapPin, Plus, Search, ShieldCheck, Stethoscope, Users, X } from "lucide-react";

type Institution = { id: string; institution_name: string; facility_type: string; license_number: string; district: string; address: string; phone: string; status: string; };
type Doctor = { id: string; full_name: string; specialty: string; qualifications: string; education: string; registration_number: string; phone: string; status: string; };
const inputClass = "mt-2 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-3 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-teal-500 focus:ring-4 focus:ring-teal-500/10";
const labelClass = "text-xs font-semibold tracking-wide text-slate-600";
const cardClass = "rounded-2xl border border-slate-100 bg-white shadow-[0_8px_28px_rgba(22,48,58,0.045)]";

export function InstitutionDashboard() {
  const [institution, setInstitution] = useState<Institution | null>(null);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showDoctorForm, setShowDoctorForm] = useState(false);
  const [query, setQuery] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/institution", { credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load institution dashboard");
      setInstitution(data.institution);
      setDoctors(data.doctors || []);
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function submitForm(event: React.FormEvent<HTMLFormElement>, endpoint: string, body: Record<string, string>) {
    event.preventDefault(); setError(""); setSuccess(""); setSaving(true);
    try {
      const response = await fetch(endpoint, { method: "POST", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to save information");
      if (data.institution) { setInstitution(data.institution); setDoctors(data.doctors || []); }
      if (data.doctor) setDoctors((old) => [data.doctor, ...old]);
      setSuccess(endpoint.endsWith("/register") ? "Institution registration submitted. Your facility is awaiting verification." : "Doctor registered. The profile is awaiting professional verification.");
      setShowDoctorForm(false);
    } catch (e) { setError(e instanceof Error ? e.message : "Something went wrong"); }
    finally { setSaving(false); }
  }
  const filtered = doctors.filter((d) => [d.full_name, d.specialty, d.registration_number].join(" ").toLowerCase().includes(query.toLowerCase()));

  if (loading) return <div className="grid min-h-dvh place-items-center bg-[#f3f7f8] text-sm font-semibold text-slate-500">Loading institution workspace…</div>;

  if (!institution) return (
    <main className="min-h-dvh bg-[radial-gradient(ellipse_at_top_left,rgba(36,177,181,.15),transparent_36%),#f3f7f8] px-4 py-8 sm:px-6">
      <div className="mx-auto max-w-3xl">
        <button onClick={() => window.location.assign("/")} className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-500 hover:text-slate-900"><ArrowLeft size={16}/> Back to Viora</button>
        <section className={cardClass + " overflow-hidden"}>
          <div className="bg-[#0c3542] px-6 py-8 text-white sm:px-9">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10"><Hospital size={24} className="text-teal-200"/></div>
            <p className="text-xs font-bold uppercase tracking-[.18em] text-teal-200">Healthcare partner registration</p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Register your institution</h1>
            <p className="mt-2 max-w-xl text-sm leading-6 text-white/65">Create your facility workspace. Once registered, your team can add doctors and submit their professional details for verification.</p>
          </div>
          <form onSubmit={(e) => {
            const f = new FormData(e.currentTarget);
            void submitForm(e, "/api/institution/register", {
              institutionName: String(f.get("institutionName") || ""), facilityType: String(f.get("facilityType") || ""),
              licenseNumber: String(f.get("licenseNumber") || ""), district: String(f.get("district") || ""),
              address: String(f.get("address") || ""), phone: String(f.get("phone") || ""),
            });
          }} className="grid gap-5 p-6 sm:grid-cols-2 sm:p-9">
            <label className={labelClass}>Institution / hospital name<input required name="institutionName" className={inputClass} placeholder="e.g. Kigali Health Centre"/></label>
            <label className={labelClass}>Facility type<select required name="facilityType" className={inputClass}><option value="">Select type</option><option>Hospital</option><option>Health Centre</option><option>Clinic</option><option>Specialized Clinic</option><option>Polyclinic</option></select></label>
            <label className={labelClass}>Facility license / registration number<input required name="licenseNumber" className={inputClass} placeholder="Official facility registration ID"/></label>
            <label className={labelClass}>District<input required name="district" className={inputClass} placeholder="e.g. Gasabo"/></label>
            <label className={labelClass}>Full address<input required name="address" className={inputClass} placeholder="Sector, cell, street"/></label>
            <label className={labelClass}>Official phone number<input required name="phone" type="tel" className={inputClass} placeholder="+250 7XX XXX XXX"/></label>
            {error && <p role="alert" className="sm:col-span-2 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
            <div className="sm:col-span-2 flex flex-col-reverse gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:justify-between">
              <p className="max-w-md text-xs leading-5 text-slate-400">Registration is reviewed before the institution and its doctors are listed publicly.</p>
              <button disabled={saving} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0c5967] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-teal-900/10 transition hover:bg-[#094653] disabled:opacity-50">{saving ? "Submitting…" : "Submit registration"}<ChevronRight size={16}/></button>
            </div>
          </form>
        </section>
      </div>
    </main>
  );

  return (
    <main className="min-h-dvh bg-[#f3f7f8] text-[#18333e]">
      <header className="sticky top-0 z-20 border-b border-slate-200/80 bg-white/90 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-7">
          <div className="flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#e3f5f4] text-[#087f83]"><Activity size={21}/></div><div><p className="text-sm font-extrabold tracking-tight">VIORA <span className="text-teal-700">PARTNER</span></p><p className="text-[10px] font-medium text-slate-400">Healthcare institution workspace</p></div></div>
          <div className="flex items-center gap-2"><span className="hidden text-xs font-semibold text-slate-500 sm:block">{institution.institution_name}</span><button onClick={() => window.location.assign("/")} className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50" title="Back to patient app"><ArrowLeft size={17}/></button><button onClick={() => { void fetch("/api/auth/logout", { method: "POST", credentials: "include" }).then(() => window.location.assign("/")); }} className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-50" title="Sign out"><LogOut size={17}/></button></div>
        </div>
      </header>
      <div className="mx-auto max-w-7xl px-4 py-7 sm:px-7 sm:py-10">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div><p className="text-xs font-bold uppercase tracking-[.18em] text-teal-700">Institution overview</p><h1 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-[34px]">Good day, {institution.institution_name}</h1><p className="mt-2 text-sm text-slate-500">Manage your facility profile and the medical professionals on your team.</p></div>
          <span className={`inline-flex w-fit items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ${institution.status === "verified" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}><span className="h-2 w-2 rounded-full bg-current"/>{institution.status === "verified" ? "Verified institution" : "Verification pending"}</span>
        </div>
        {error && <p role="alert" className="mt-5 rounded-xl bg-rose-50 p-3 text-sm text-rose-700">{error}</p>}
        {success && <p role="status" className="mt-5 rounded-xl bg-emerald-50 p-3 text-sm text-emerald-800">{success}</p>}
        <section className="mt-7 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Registered doctors", value: doctors.length, icon: Users, hint: "Team profiles" },
            { label: "Verified doctors", value: doctors.filter((d) => d.status === "verified").length, icon: BadgeCheck, hint: "Approved professionals" },
            { label: "Under review", value: doctors.filter((d) => d.status === "pending_review").length, icon: ClipboardList, hint: "Awaiting verification" },
            { label: "Facility status", value: institution.status === "verified" ? "Verified" : "Pending", icon: ShieldCheck, hint: "Institution review" },
          ].map((item) => <article key={item.label} className={cardClass + " p-5"}><div className="flex items-center justify-between"><span className="text-xs font-semibold text-slate-500">{item.label}</span><span className="grid h-9 w-9 place-items-center rounded-xl bg-[#eaf7f6] text-[#168b8d]"><item.icon size={18}/></span></div><p className="mt-4 text-2xl font-extrabold tracking-tight">{item.value}</p><p className="mt-1 text-[11px] text-slate-400">{item.hint}</p></article>)}
        </section>
        <section className="mt-7 grid gap-5 lg:grid-cols-[1fr_320px]">
          <div className={cardClass + " min-w-0 p-5 sm:p-6"}>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div><h2 className="text-lg font-extrabold">Doctors & specialists</h2><p className="mt-1 text-xs text-slate-500">Add and manage your facility's medical team.</p></div><button onClick={() => setShowDoctorForm(true)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#0c5967] px-4 py-3 text-xs font-bold text-white transition hover:bg-[#094653]"><Plus size={16}/> Register a doctor</button></div>
            <div className="relative mt-5"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by doctor, specialty or registration number" className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-9 pr-3 text-xs outline-none focus:border-teal-500"/></div>
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[680px] text-left"><thead><tr className="border-b border-slate-100 text-[10px] uppercase tracking-wider text-slate-400"><th className="px-3 py-3">Doctor</th><th className="px-3 py-3">Specialty / qualification</th><th className="px-3 py-3">Professional ID</th><th className="px-3 py-3">Phone</th><th className="px-3 py-3">Status</th></tr></thead><tbody>
              {filtered.map((d) => <tr key={d.id} className="border-b border-slate-50 last:border-0"><td className="px-3 py-4"><p className="text-xs font-bold">{d.full_name}</p><p className="mt-1 text-[10px] text-slate-400">{d.education}</p></td><td className="px-3 py-4"><p className="text-xs font-semibold">{d.specialty}</p><p className="mt-1 text-[10px] text-slate-400">{d.qualifications}</p></td><td className="px-3 py-4 text-xs text-slate-600">{d.registration_number}</td><td className="px-3 py-4 text-xs text-slate-600">{d.phone}</td><td className="px-3 py-4"><span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${d.status === "verified" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{d.status === "verified" ? "Verified" : "Pending review"}</span></td></tr>)}
              {filtered.length === 0 && <tr><td colSpan={5} className="px-3 py-12 text-center text-xs text-slate-400">No doctors registered yet. Select “Register a doctor” to add your first team member.</td></tr>}
              </tbody></table>
            </div>
          </div>
          <aside className="space-y-4">
            <div className={cardClass + " p-5"}><div className="flex items-center gap-2"><Building2 size={17} className="text-teal-700"/><h3 className="text-sm font-bold">Facility profile</h3></div><p className="mt-4 text-sm font-extrabold">{institution.institution_name}</p><p className="mt-1 text-xs text-slate-500">{institution.facility_type} · {institution.license_number}</p><p className="mt-4 flex items-start gap-2 text-xs leading-5 text-slate-500"><MapPin size={14} className="mt-0.5 shrink-0"/>{institution.address}, {institution.district}</p><p className="mt-3 text-xs text-slate-500">{institution.phone}</p></div>
            <div className="rounded-2xl border border-teal-100 bg-[#eaf7f6] p-5"><div className="flex items-center gap-2 text-teal-800"><ShieldCheck size={18}/><p className="text-sm font-bold">Verification process</p></div><p className="mt-3 text-xs leading-6 text-teal-900/70">Your facility and every doctor's professional credentials are reviewed before their profiles can appear in patient search results. Keep registration numbers and education details accurate.</p></div>
          </aside>
        </section>
      </div>
      {showDoctorForm && <div className="fixed inset-0 z-40 flex items-end justify-center bg-[#092d38]/55 p-0 backdrop-blur-sm sm:items-center sm:p-5"><section role="dialog" aria-modal="true" aria-labelledby="doctor-form-title" className="max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-t-[26px] bg-white p-5 shadow-2xl sm:rounded-[26px] sm:p-7"><div className="flex items-start justify-between"><div><p className="text-[10px] font-bold uppercase tracking-[.18em] text-teal-700">Medical team</p><h2 id="doctor-form-title" className="mt-1 text-xl font-extrabold">Register a doctor</h2><p className="mt-1 text-xs text-slate-500">Enter the doctor's official professional details.</p></div><button onClick={() => setShowDoctorForm(false)} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"><X size={18}/></button></div>
        <form onSubmit={(e) => { const f = new FormData(e.currentTarget); void submitForm(e, "/api/institution/doctors", { fullName: String(f.get("fullName") || ""), specialty: String(f.get("specialty") || ""), qualifications: String(f.get("qualifications") || ""), education: String(f.get("education") || ""), registrationNumber: String(f.get("registrationNumber") || ""), phone: String(f.get("phone") || "") }); }} className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className={labelClass}>Doctor's full names<input required name="fullName" className={inputClass} placeholder="First, middle and last name"/></label>
          <label className={labelClass}>Specialty / area of expertise<input required name="specialty" className={inputClass} placeholder="e.g. General practitioner"/></label>
          <label className={labelClass}>Professional qualifications<input required name="qualifications" className={inputClass} placeholder="e.g. MBBS, MD, MSc"/></label>
          <label className={labelClass}>Education / institutions attended<input required name="education" className={inputClass} placeholder="University and medical school"/></label>
          <label className={labelClass}>Professional registration number<input required name="registrationNumber" className={inputClass} placeholder="Medical council / license ID"/></label>
          <label className={labelClass}>Doctor's phone number<input required type="tel" name="phone" className={inputClass} placeholder="+250 7XX XXX XXX"/></label>
          <div className="sm:col-span-2 flex flex-col-reverse justify-end gap-3 border-t border-slate-100 pt-5 sm:flex-row"><button type="button" onClick={() => setShowDoctorForm(false)} className="rounded-xl border border-slate-200 px-5 py-3 text-xs font-bold text-slate-600">Cancel</button><button disabled={saving} className="rounded-xl bg-[#0c5967] px-6 py-3 text-xs font-bold text-white disabled:opacity-50">{saving ? "Saving…" : "Submit doctor for review"}</button></div>
        </form>
      </section></div>}
    </main>
  );
}
