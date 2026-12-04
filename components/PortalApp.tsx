"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  addTicket, classifyIssue, getTickets, seedDemoTickets, updateTicket,
  CATEGORIES, STATUS_FLOW, STATUS_LABELS,
  type Ticket, type Status,
} from "../lib/tickets";

/* ================= REPORT FORM ================= */
function ReportForm({ onDone }: { onDone: (t: Ticket) => void }) {
  const [desc, setDesc] = useState("");
  const [location, setLocation] = useState("");
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [photo, setPhoto] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [locating, setLocating] = useState(false);
  const [ai, setAi] = useState<ReturnType<typeof classifyIssue> | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [submitted, setSubmitted] = useState<Ticket | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const useMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setLocating(false);
      },
      () => setLocating(false),
      { timeout: 8000 }
    );
  };

  const onFile = (f?: File | null) => {
    if (!f) return;
    setFileName(f.name);
    const reader = new FileReader();
    reader.onload = () => setPhoto(reader.result as string);
    reader.readAsDataURL(f);
  };

  const runAnalysis = () => {
    if (!desc.trim()) return;
    setAnalyzing(true);
    // Simulate vision-model latency
    setTimeout(() => {
      setAi(classifyIssue(desc, fileName));
      setAnalyzing(false);
    }, 1400);
  };

  const submit = () => {
    if (!ai) return;
    const cat = CATEGORIES.find((c) => c.id === ai.category)!;
    const t = addTicket({
      category: ai.category,
      department: ai.department,
      severity: ai.severity,
      confidence: ai.confidence,
      description: desc,
      location: location || (coords ? `${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}` : "Unknown"),
      lat: coords?.lat,
      lng: coords?.lng,
      photo: photo || undefined,
      slaHours: ai.slaHours,
    });
    setSubmitted(t);
    onDone(t);
  };

  if (submitted) {
    return (
      <div className="card" style={{ maxWidth: 640, margin: "0 auto", textAlign: "center", padding: 50 }}>
        <div style={{ fontSize: 56 }}>🎉</div>
        <h2 style={{ margin: "14px 0 8px" }}>Ticket Submitted!</h2>
        <p style={{ color: "var(--muted)" }}>
          Your reference ID is <strong style={{ color: "var(--accent)" }}>{submitted.id}</strong>.
          Routed to <strong>{submitted.department}</strong> with a {submitted.slaHours}h SLA.
        </p>
        <button className="btn btn-primary" style={{ marginTop: 24 }} onClick={() => {
          setSubmitted(null); setDesc(""); setLocation(""); setPhoto(null); setFileName(""); setAi(null); setCoords(null);
        }}>
          Report Another Issue
        </button>
      </div>
    );
  }

  return (
    <div className="form-grid">
      <div className="form-col">
        <div className="field">
          <label>Describe the issue *</label>
          <textarea
            className="input"
            placeholder="e.g. There's a large pothole on the road near the bus stop, water is accumulating…"
            value={desc}
            onChange={(e) => { setDesc(e.target.value); setAi(null); }}
          />
        </div>

        <div className="field">
          <label>Location</label>
          <div style={{ display: "flex", gap: 10 }}>
            <input
              className="input"
              placeholder="e.g. MG Road, Sector 12"
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              style={{ flex: 1 }}
            />
            <button className="btn btn-ghost" onClick={useMyLocation} disabled={locating}>
              {locating ? "📍 Locating…" : "📍 Use GPS"}
            </button>
          </div>
          {coords && (
            <p style={{ fontSize: 12, color: "var(--green)", marginTop: 8 }}>
              ✓ GPS captured: {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </p>
          )}
        </div>

        <div className="field">
          <label>Photo evidence</label>
          <div
            className="dropzone"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add("drag"); }}
            onDragLeave={(e) => e.currentTarget.classList.remove("drag")}
            onDrop={(e) => { e.preventDefault(); e.currentTarget.classList.remove("drag"); onFile(e.dataTransfer.files?.[0]); }}
          >
            <input
              ref={fileRef} type="file" accept="image/*" hidden
              onChange={(e) => onFile(e.target.files?.[0])}
            />
            {photo ? (
              <>
                <img src={photo} alt="upload preview" />
                <p style={{ marginTop: 10, color: "var(--accent)" }}>✓ {fileName} — click to replace</p>
              </>
            ) : (
              <>
                <div className="dz-icon">📸</div>
                <p><strong>Click or drag</strong> a photo here</p>
                <p style={{ fontSize: 12, marginTop: 6 }}>JPG / PNG — our AI will analyze it</p>
              </>
            )}
          </div>
        </div>

        <button className="btn btn-primary" onClick={runAnalysis} disabled={!desc.trim() || analyzing} style={{ justifyContent: "center" }}>
          {analyzing ? "🔍 AI analyzing…" : "🤖 Analyze with AI"}
        </button>
      </div>

      <div className="form-col">
        {ai ? (
          <div className="ai-result">
            <h4>⚡ AI Vision Analysis</h4>
            <div className="ai-row"><span>Category</span><span className="badge badge-dept">{CATEGORIES.find(c => c.id === ai.category)?.icon} {CATEGORIES.find(c => c.id === ai.category)?.label}</span></div>
            <div className="ai-row"><span>Routed to</span><strong>{ai.department}</strong></div>
            <div className="ai-row">
              <span>Severity</span>
              <span className={`badge badge-${ai.severity}`}>{ai.severity.toUpperCase()}</span>
            </div>
            <div className="ai-row">
              <span>Confidence</span>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <div className="conf-bar"><div className="conf-fill" style={{ width: `${ai.confidence}%` }} /></div>
                <strong>{ai.confidence}%</strong>
              </div>
            </div>
            <div className="ai-row"><span>SLA target</span><strong>{ai.slaHours} hours</strong></div>
            <button className="btn btn-primary" style={{ width: "100%", justifyContent: "center", marginTop: 18 }} onClick={submit}>
              Submit Ticket →
            </button>
          </div>
        ) : (
          <div className="card" style={{ flex: 1, display: "grid", placeItems: "center", textAlign: "center", color: "var(--muted)", minHeight: 300 }}>
            <div>
              <div style={{ fontSize: 48, marginBottom: 14 }}>🤖</div>
              <p style={{ maxWidth: 280 }}>
                Describe the issue and click <strong style={{ color: "var(--text)" }}>Analyze with AI</strong>.
                Our vision model will categorize severity and route it to the right department.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* ================= TRACKER ================= */
function Tracker({ tickets }: { tickets: Ticket[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | Status>("all");

  const filtered = tickets.filter((t) => {
    const q = query.toLowerCase();
    const matchQ = !q || t.id.toLowerCase().includes(q) || t.location.toLowerCase().includes(q) || t.description.toLowerCase().includes(q);
    const matchF = filter === "all" || t.status === filter;
    return matchQ && matchF;
  });

  const slaInfo = (t: Ticket) => {
    if (t.status === "resolved" && t.resolvedAt) {
      const mins = Math.round((t.resolvedAt - t.createdAt) / 60000);
      return { text: `Resolved in ${mins >= 60 ? (mins / 60).toFixed(1) + "h" : mins + "m"}`, cls: "ok" };
    }
    const deadline = t.createdAt + t.slaHours * 3600_000;
    const remain = deadline - Date.now();
    const hrs = Math.abs(remain) / 3600_000;
    if (remain < 0) return { text: `${hrs.toFixed(1)}h overdue`, cls: "bad" };
    if (hrs < 6) return { text: `${hrs.toFixed(1)}h left`, cls: "warn" };
    return { text: `${hrs.toFixed(1)}h left`, cls: "ok" };
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
        <input
          className="input" style={{ flex: 1, minWidth: 220 }}
          placeholder="🔍 Search by ticket ID, location or description…"
          value={query} onChange={(e) => setQuery(e.target.value)}
        />
        <select className="input" style={{ width: 200 }} value={filter} onChange={(e) => setFilter(e.target.value as any)}>
          <option value="all">All statuses</option>
          {STATUS_FLOW.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
      </div>

      {filtered.length === 0 && (
        <div className="empty-state">
          <div className="big">📭</div>
          <h3>No tickets found</h3>
          <p>Report an issue to see it tracked here.</p>
        </div>
      )}

      {filtered.map((t) => {
        const sla = slaInfo(t);
        const curIdx = STATUS_FLOW.indexOf(t.status);
        return (
          <div className="ticket" key={t.id}>
            {t.photo
              ? <img className="ticket-thumb" src={t.photo} alt="" />
              : <div className="ticket-thumb" style={{ display: "grid", placeItems: "center", fontSize: 28 }}>📍</div>}
            <div>
              <h4>{t.id} — {CATEGORIES.find((c) => c.id === t.category)?.label}</h4>
              <div className="meta">📍 {t.location} · 🏛️ {t.department} · {new Date(t.createdAt).toLocaleString()}</div>
              <div className="status-track">
                {STATUS_FLOW.map((s, i) => (
                  <div key={s} className={`status-step ${i < curIdx ? "done" : i === curIdx ? "current" : ""}`}>
                    <div className="dot" /><span>{STATUS_LABELS[s]}</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="sla">
              <div className={`time ${sla.cls}`}>{sla.text}</div>
              <div className="lbl">SLA · {t.slaHours}h target</div>
              <span className={`badge badge-${t.severity}`} style={{ marginTop: 8 }}>{t.severity} severity</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ================= DASHBOARD ================= */
function Dashboard({ tickets }: { tickets: Ticket[] }) {
  const stats = useMemo(() => {
    const open = tickets.filter((t) => t.status !== "resolved").length;
    const resolved = tickets.filter((t) => t.status === "resolved").length;
    const overdue = tickets.filter((t) => {
      if (t.status === "resolved") return false;
      return Date.now() > t.createdAt + t.slaHours * 3600_000;
    }).length;
    const avgResolve = tickets.filter((t) => t.resolvedAt).length
      ? tickets.filter((t) => t.resolvedAt).reduce((a, t) => a + ((t.resolvedAt! - t.createdAt) / 3600_000), 0) /
        tickets.filter((t) => t.resolvedAt).length
      : 0;
    return { total: tickets.length, open, resolved, overdue, avgResolve };
  }, [tickets]);

  const byDept = useMemo(() => {
    const m = new Map<string, number>();
    tickets.forEach((t) => m.set(t.department, (m.get(t.department) || 0) + 1));
    return [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [tickets]);

  const maxDept = byDept[0]?.[1] || 1;

  return (
    <div>
      <div className="grid-4" style={{ marginBottom: 30 }}>
        {[
          { n: stats.total, l: "Total Tickets", c: "var(--accent)" },
          { n: stats.open, l: "Open / Active", c: "var(--amber)" },
          { n: stats.resolved, l: "Resolved", c: "var(--green)" },
          { n: stats.overdue, l: "SLA Overdue", c: "var(--red)" },
        ].map((s) => (
          <div className="card stat-card" key={s.l}>
            <div className="stat-num" style={{ color: s.c }}>{s.n}</div>
            <div className="stat-label">{s.l}</div>
          </div>
        ))}
      </div>

      <div className="grid-3">
        <div className="card" style={{ gridColumn: "span 2" }}>
          <h3 style={{ marginBottom: 20 }}>Tickets by Department</h3>
          {byDept.length === 0 && <p style={{ color: "var(--muted)" }}>No data yet.</p>}
          {byDept.map(([dept, count]) => (
            <div key={dept} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13, marginBottom: 5 }}>
                <span>{dept}</span><strong>{count}</strong>
              </div>
              <div style={{ height: 8, background: "var(--border)", borderRadius: 4, overflow: "hidden" }}>
                <div style={{
                  height: "100%", width: `${(count / maxDept) * 100}%`,
                  background: "linear-gradient(90deg, var(--accent), var(--accent2))", borderRadius: 4,
                }} />
              </div>
            </div>
          ))}
        </div>
        <div className="card">
          <h3 style={{ marginBottom: 16 }}>Avg. Resolution Time</h3>
          <div style={{ fontSize: 42, fontWeight: 900, color: "var(--accent)" }}>
            {stats.avgResolve ? stats.avgResolve.toFixed(1) : "—"}
            <span style={{ fontSize: 16, color: "var(--muted)", fontWeight: 600 }}> hrs</span>
          </div>
          <p style={{ color: "var(--muted)", fontSize: 13, marginTop: 8 }}>
            Across {tickets.filter((t) => t.resolvedAt).length} resolved tickets.
          </p>
          <div style={{ marginTop: 24, padding: 14, background: "var(--card2)", borderRadius: 10, fontSize: 13, color: "var(--muted)" }}>
            💡 SLA targets range from <strong style={{ color: "var(--text)" }}>24h</strong> (emergency) to{" "}
            <strong style={{ color: "var(--text)" }}>72h</strong> (routine).
          </div>
        </div>
      </div>
    </div>
  );
}

/* ================= AUTHORITY CONSOLE ================= */
function AuthorityConsole({ tickets }: { tickets: Ticket[] }) {
  const [deptFilter, setDeptFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<"all" | Status>("all");

  const depts = useMemo(() => [...new Set(tickets.map((t) => t.department))], [tickets]);

  const filtered = tickets.filter((t) => {
    const matchD = deptFilter === "all" || t.department === deptFilter;
    const matchS = statusFilter === "all" || t.status === statusFilter;
    return matchD && matchS;
  });

  const advance = (t: Ticket) => {
    const idx = STATUS_FLOW.indexOf(t.status);
    const next = STATUS_FLOW[Math.min(idx + 1, STATUS_FLOW.length - 1)];
    updateTicket(t.id, {
      status: next,
      ...(next === "resolved" ? { resolvedAt: Date.now() } : {}),
    });
  };

  const reassign = (t: Ticket, dept: string) => {
    const cat = CATEGORIES.find((c) => c.dept === dept);
    updateTicket(t.id, {
      department: dept,
      ...(cat ? { category: cat.id, slaHours: cat.sla } : {}),
    });
  };

  return (
    <div>
      <div style={{ display: "flex", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
        <select className="input" style={{ width: 240 }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
          <option value="all">All departments</option>
          {depts.map((d) => <option key={d} value={d}>{d}</option>)}
        </select>
        <select className="input" style={{ width: 200 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)}>
          <option value="all">All statuses</option>
          {STATUS_FLOW.map((s) => <option key={s} value={s}>{STATUS_LABELS[s]}</option>)}
        </select>
        <span style={{ marginLeft: "auto", alignSelf: "center", color: "var(--muted)", fontSize: 13 }}>
          {filtered.length} complaint{filtered.length === 1 ? "" : "s"}
        </span>
      </div>

      {filtered.length === 0 && (
        <div className="empty-state">
          <div className="big">🏛️</div>
          <h3>No complaints assigned</h3>
          <p>New citizen reports will appear here for your department.</p>
        </div>
      )}

      {filtered.map((t) => {
        const curIdx = STATUS_FLOW.indexOf(t.status);
        const isResolved = t.status === "resolved";
        return (
          <div className="ticket" key={t.id}>
            {t.photo
              ? <img className="ticket-thumb" src={t.photo} alt="" />
              : <div className="ticket-thumb" style={{ display: "grid", placeItems: "center", fontSize: 28 }}>📍</div>}
            <div style={{ flex: 1 }}>
              <h4>{t.id} — {CATEGORIES.find((c) => c.id === t.category)?.label}</h4>
              <div className="meta">📍 {t.location} · {t.description.slice(0, 90)}{t.description.length > 90 ? "…" : ""}</div>
              <div className="status-track">
                {STATUS_FLOW.map((s, i) => (
                  <div key={s} className={`status-step ${i < curIdx ? "done" : i === curIdx ? "current" : ""}`}>
                    <div className="dot" /><span>{STATUS_LABELS[s]}</span>
                  </div>
                ))}
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 12, flexWrap: "wrap", alignItems: "center" }}>
                <select
                  className="input" style={{ width: 220, padding: "8px 12px", fontSize: 13 }}
                  value={t.department}
                  onChange={(e) => reassign(t, e.target.value)}
                >
                  {CATEGORIES.map((c) => <option key={c.id} value={c.dept}>{c.dept}</option>)}
                </select>
                {!isResolved && (
                  <button className="btn btn-primary" style={{ padding: "8px 18px", fontSize: 13 }} onClick={() => advance(t)}>
                    {curIdx === STATUS_FLOW.length - 2 ? "✅ Mark Resolved" : `→ ${STATUS_LABELS[STATUS_FLOW[curIdx + 1]]}`}
                  </button>
                )}
                {isResolved && t.resolvedAt && (
                  <span style={{ fontSize: 13, color: "var(--green)", fontWeight: 600 }}>
                    ✓ Resolved {new Date(t.resolvedAt).toLocaleString()}
                  </span>
                )}
              </div>
            </div>
            <div className="sla">
              <span className={`badge badge-${t.severity}`}>{t.severity} severity</span>
              <div className="lbl" style={{ marginTop: 8 }}>AI confidence {t.confidence}%</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

/* ================= APP ================= */
export default function PortalApp() {
  const [tab, setTab] = useState<"report" | "track" | "dashboard" | "authority">("report");
  const [tickets, setTickets] = useState<Ticket[]>([]);

  useEffect(() => {
    setTickets(getTickets());
    const refresh = () => setTickets(getTickets());
    window.addEventListener("tickets-changed", refresh);
    return () => window.removeEventListener("tickets-changed", refresh);
  }, []);

  const loadDemo = () => {
    seedDemoTickets();
    setTab("track");
  };

  return (
    <>
      {/* HERO */}
      <section className="hero">
        <div>
          <div style={{ display: "inline-block", padding: "6px 14px", borderRadius: 20, background: "rgba(34,211,238,.1)", border: "1px solid rgba(34,211,238,.3)", color: "var(--accent)", fontSize: 13, fontWeight: 700, marginBottom: 20 }}>
            🏙️ Smart Cities · Civic Tech
          </div>
          <h1>Report. Resolve.<br /><span className="grad">Transform Your City.</span></h1>
          <p>
            Citizens snap a photo of a pothole, broken streetlight, or garbage dump. CivicConnect AI
            identifies the issue, records the location, routes the complaint to the right municipal
            department, and tracks it until it's resolved.
          </p>
          <div className="hero-cta">
            <button className="btn btn-primary" onClick={() => setTab("report")}>📸 Report an Issue</button>
            <button className="btn btn-ghost" onClick={() => setTab("track")}>🔍 Track Tickets</button>
          </div>
        </div>
        <div className="hero-visual">
          <div className="map-grid" />
          <div className="pin" style={{ top: "30%", left: "35%" }} />
          <div className="pin p2" style={{ top: "55%", left: "60%" }} />
          <div className="pin p3" style={{ top: "70%", left: "30%" }} />
          <div className="floating-card fc1">⚡ Pothole · High severity</div>
          <div className="floating-card fc2">💡 Routed → Electrical · 24h SLA</div>
        </div>
      </section>

      {/* FEATURES */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-title">
          <h2>How it works</h2>
          <p>From photo to resolution in three steps</p>
        </div>
        <div className="grid-3">
          {[
            { icon: "📸", t: "Snap & Describe", d: "Upload a geo-tagged photo and describe the issue. GPS captures the exact location automatically." },
            { icon: "🤖", t: "AI Categorizes & Routes", d: "A vision model detects the issue type, scores severity, and assigns it to the correct department." },
            { icon: "⏱️", t: "SLA-Tracked Resolution", d: "Track progress in real time. Departments are held to strict SLA deadlines with escalation alerts." },
          ].map((f) => (
            <div className="card" key={f.t}>
              <div className="icon">{f.icon}</div>
              <h3>{f.t}</h3>
              <p>{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* APP */}
      <section className="app-shell" id="portal">
        <div className="tabs">
          <button className={`tab ${tab === "report" ? "active" : ""}`} onClick={() => setTab("report")}>📸 Report Issue</button>
          <button className={`tab ${tab === "track" ? "active" : ""}`} onClick={() => setTab("track")}>🎫 My Tickets ({tickets.length})</button>
          <button className={`tab ${tab === "dashboard" ? "active" : ""}`} onClick={() => setTab("dashboard")}>📊 Dashboard</button>
          <button className={`tab ${tab === "authority" ? "active" : ""}`} onClick={() => setTab("authority")}>🏛️ Authority Console</button>
          {tickets.length === 0 && (
            <button className="tab" style={{ marginLeft: "auto", borderColor: "var(--accent)", color: "var(--accent)" }} onClick={loadDemo}>
              ✨ Load demo data
            </button>
          )}
        </div>

        <div className={`panel ${tab === "report" ? "active" : ""}`}><ReportForm onDone={() => setTab("track")} /></div>
        <div className={`panel ${tab === "track" ? "active" : ""}`}><Tracker tickets={tickets} /></div>
        <div className={`panel ${tab === "dashboard" ? "active" : ""}`}><Dashboard tickets={tickets} /></div>
        <div className={`panel ${tab === "authority" ? "active" : ""}`}><AuthorityConsole tickets={tickets} /></div>
      </section>

      {/* CATEGORIES */}
      <section className="section" style={{ paddingTop: 0 }}>
        <div className="section-title">
          <h2>Issue categories we handle</h2>
          <p>Each routed to a specialized municipal department</p>
        </div>
        <div className="grid-4">
          {CATEGORIES.map((c) => (
            <div className="card" key={c.id} style={{ textAlign: "center" }}>
              <div style={{ fontSize: 34, marginBottom: 10 }}>{c.icon}</div>
              <h3 style={{ fontSize: 15 }}>{c.label}</h3>
              <p style={{ fontSize: 12, marginTop: 6 }}>{c.dept} · {c.sla}h SLA</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
