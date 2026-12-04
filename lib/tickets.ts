export type Severity = "low" | "medium" | "high";
export type Status = "reported" | "routed" | "in-progress" | "resolved";

export interface Ticket {
  id: string;
  category: string;
  department: string;
  severity: Severity;
  confidence: number;
  description: string;
  location: string;
  lat?: number;
  lng?: number;
  photo?: string; // data URL
  status: Status;
  createdAt: number;
  slaHours: number;
  resolvedAt?: number;
}

export const CATEGORIES = [
  { id: "pothole", label: "Pothole / Road Damage", dept: "Public Works", icon: "🛣️", sla: 48 },
  { id: "streetlight", label: "Streetlight Outage", dept: "Electrical Services", icon: "💡", sla: 24 },
  { id: "garbage", label: "Garbage / Waste", dept: "Sanitation", icon: "🗑️", sla: 36 },
  { id: "water", label: "Water Leakage / Drainage", dept: "Water & Sewerage", icon: "💧", sla: 24 },
  { id: "graffiti", label: "Graffiti / Vandalism", dept: "Code Enforcement", icon: "🎨", sla: 72 },
  { id: "traffic", label: "Traffic Signal / Signage", dept: "Traffic Management", icon: "🚦", sla: 24 },
  { id: "park", label: "Park / Green Space", dept: "Parks & Recreation", icon: "🌳", sla: 72 },
  { id: "other", label: "Other Civic Issue", dept: "General Services", icon: "📋", sla: 72 },
] as const;

export const STATUS_FLOW: Status[] = ["reported", "routed", "in-progress", "resolved"];
export const STATUS_LABELS: Record<Status, string> = {
  reported: "Reported",
  routed: "Routed to Dept",
  "in-progress": "In Progress",
  resolved: "Resolved",
};

const KEY = "civicpulse_tickets_v1";

export function getTickets(): Ticket[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function saveTickets(tickets: Ticket[]) {
  localStorage.setItem(KEY, JSON.stringify(tickets));
  window.dispatchEvent(new Event("tickets-changed"));
}

export function addTicket(t: Omit<Ticket, "id" | "createdAt" | "status">): Ticket {
  const ticket: Ticket = {
    ...t,
    id: "CP-" + Math.random().toString(36).slice(2, 8).toUpperCase(),
    status: "reported",
    createdAt: Date.now(),
  };
  saveTickets([ticket, ...getTickets()]);
  return ticket;
}

export function updateTicket(id: string, patch: Partial<Ticket>) {
  saveTickets(getTickets().map((t) => (t.id === id ? { ...t, ...patch } : t)));
}

export function seedDemoTickets(): Ticket[] {
  const now = Date.now();
  const h = 3600_000;
  const seeds: Ticket[] = [
    {
      id: "CP-DEMO1", category: "pothole", department: "Public Works", severity: "high",
      confidence: 94, description: "Large pothole on MG Road near City Mall, causing traffic jams.",
      location: "MG Road, Sector 12", lat: 28.6139, lng: 77.209, status: "in-progress",
      createdAt: now - 20 * h, slaHours: 48,
    },
    {
      id: "CP-DEMO2", category: "streetlight", department: "Electrical Services", severity: "medium",
      confidence: 88, description: "Streetlight not working on the footpath behind Central Park.",
      location: "Central Park, Block C", lat: 28.6315, lng: 77.2167, status: "routed",
      createdAt: now - 6 * h, slaHours: 24,
    },
    {
      id: "CP-DEMO3", category: "garbage", department: "Sanitation", severity: "low",
      confidence: 91, description: "Overflowing garbage bins near the bus stand.",
      location: "Bus Stand, Main Bazaar", lat: 28.6044, lng: 77.1994, status: "resolved",
      createdAt: now - 50 * h, slaHours: 36, resolvedAt: now - 10 * h,
    },
    {
      id: "CP-DEMO4", category: "water", department: "Water & Sewerage", severity: "high",
      confidence: 86, description: "Water leaking from main pipeline, road is flooded.",
      location: "Lake View Rd, near Temple", lat: 28.6426, lng: 77.2272, status: "reported",
      createdAt: now - 2 * h, slaHours: 24,
    },
  ];
  saveTickets(seeds);
  return seeds;
}

/* ---------- AI Vision Classifier (heuristic stand-in) ---------- */
// In production this calls a vision model (e.g. GPT-4o / CLIP). Here we run a
// deterministic heuristic on filename + description so the demo works offline.
export function classifyIssue(
  description: string,
  fileName?: string
): { category: string; department: string; severity: Severity; confidence: number; slaHours: number } {
  const text = (description + " " + (fileName || "")).toLowerCase();
  const scores: Record<string, number> = {};

  const keywords: Record<string, string[]> = {
    pothole: ["pothole", "road", "crack", "asphalt", "street damage", "bump", "hole"],
    streetlight: ["light", "lamp", "streetlight", "dark", "bulb", "lighting"],
    garbage: ["garbage", "trash", "waste", "dump", "bin", "litter", "rubbish"],
    water: ["water", "leak", "pipe", "drain", "flood", "sewage", "overflow"],
    graffiti: ["graffiti", "vandal", "tag", "paint", "wall"],
    traffic: ["traffic", "signal", "sign", "light broken", "intersection", "zebra"],
    park: ["park", "tree", "garden", "playground", "green", "bench"],
  };

  for (const [cat, words] of Object.entries(keywords)) {
    scores[cat] = words.reduce((acc, w) => acc + (text.includes(w) ? 1 : 0), 0);
  }

  let best = "other";
  let bestScore = 0;
  for (const [cat, s] of Object.entries(scores)) {
    if (s > bestScore) { bestScore = s; best = cat; }
  }

  const cat = CATEGORIES.find((c) => c.id === best) || CATEGORIES[CATEGORIES.length - 1];

  // Severity heuristics
  let severity: Severity = "low";
  if (/danger|accident|flood|major|severe|blocked|emergency|injur/i.test(text)) severity = "high";
  else if (/multiple|every|always|large|big|night|dark/i.test(text)) severity = "medium";
  else if (bestScore >= 2) severity = "medium";

  const confidence = Math.min(97, 62 + bestScore * 9 + (severity === "high" ? 4 : 0));
  return { category: cat.id, department: cat.dept, severity, confidence, slaHours: cat.sla };
}
