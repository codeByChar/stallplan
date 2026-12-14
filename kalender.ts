// Supabase Edge Function "kalender": liefert die Dienste als Kalender-Abo (.ics).
// Aufruf: https://DEIN-PROJEKT.supabase.co/functions/v1/kalender?person=Anna&token=...
// Ohne "person" kommen alle Dienste mit Namen.
// WICHTIG: In den Function-Einstellungen "Verify JWT" AUSschalten,
// weil Kalender-Apps sich nicht anmelden können. Geschützt wird über den token.
import { createClient } from "npm:@supabase/supabase-js@2.119.2";

const TZ = "Europe/Berlin";
const DAY = 86400000;
const p2 = (n: number) => String(n).padStart(2, "0");
// Datum als Zahl (UTC-Mitternacht), damit Sommer-/Winterzeit nicht stört
const pd = (s: string) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
const ds = (t: number) => { const d = new Date(t); return d.getUTCFullYear() + "-" + p2(d.getUTCMonth() + 1) + "-" + p2(d.getUTCDate()); };
const diff = (a: string, b: string) => Math.round((pd(b) - pd(a)) / DAY);
const txt = (s: string) => s.replace(/\\/g, "\\\\").replace(/[,;]/g, (m) => "\\" + m).replace(/\n/g, "\\n");

type Task = { id: string; name: string; every: number; rot: number; start: string };

Deno.serve(async (req) => {
  const q = new URL(req.url).searchParams;
  const token = q.get("token") ?? "";
  const person = (q.get("person") ?? "").trim();

  const secret = Deno.env.get("SUPABASE_SECRET_KEYS");
  const key = secret ? JSON.parse(secret).default : Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, key);

  const { data: rows, error } = await sb.from("docs").select("coll,id,data").in("coll", ["hof", "huehner"]);
  if (error) return new Response("Datenbankfehler", { status: 500 });
  const hof: Record<string, any> = {};
  let hens = 0;
  for (const r of rows) { if (r.coll === "hof") hof[r.id] = r.data; else hens++; }

  // Schutz: nur mit dem Token, den die App unter "Mehr" erzeugt hat
  if (!hof.kalender?.token || token !== hof.kalender.token) return new Response("Kein Zugriff", { status: 403 });

  const cfg = hof.config ?? {};
  const people: string[] = cfg.people ?? [];
  const tasks: Task[] = cfg.tasks ?? [];
  const time = String(cfg.time ?? "07:00").replace(":", "") + "00";

  const today = new Intl.DateTimeFormat("sv-SE", { timeZone: TZ }).format(new Date()); // JJJJ-MM-TT
  const from = ds(pd(today) - 7 * DAY);

  const { data: sw } = await sb.from("docs").select("id,data").eq("coll", "tausch").gte("id", from);
  const swaps: Record<string, string> = {};
  for (const r of sw ?? []) swaps[r.id] = r.data?.who;

  // Zeiträume: "Ben macht Füttern vom ... bis ..."
  const { data: zr } = await sb.from("docs").select("data").eq("coll", "zeitraum");
  const zeit = (zr ?? []).map((r) => r.data).filter((z) => z && people.includes(z.who));
  const zFor = (t: Task, d: string) => {
    let best: any = null;
    for (const z of zeit) if (z.von <= d && d <= z.bis && (z.task === "*" || z.task === t.id) && (!best || String(z.at) > String(best.at))) best = z;
    return best?.who as string | undefined;
  };

  const due = (t: Task, d: string) => { const n = diff(t.start, d); return n >= 0 && n % Math.max(1, t.every | 0) === 0; };
  const who = (t: Task, d: string) => {
    if (swaps[d + "_" + t.id]) return swaps[d + "_" + t.id];
    const z = zFor(t, d); if (z) return z;
    if (!people.length) return "";
    const occ = Math.floor(diff(t.start, d) / Math.max(1, t.every | 0));
    const i = Math.floor(occ / Math.max(1, t.rot | 0));
    return people[((i % people.length) + people.length) % people.length];
  };

  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Stallplan//DE", "CALSCALE:GREGORIAN",
    "X-WR-CALNAME:" + txt(person ? "Stalldienst " + person : "Stalldienst alle"),
    "X-WR-TIMEZONE:" + TZ, "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H"];
  const event = (d: string, uid: string, summary: string) => L.push(
    "BEGIN:VEVENT", "UID:" + uid + "@stallplan", "DTSTAMP:" + stamp,
    "DTSTART:" + d.replace(/-/g, "") + "T" + time, "DURATION:PT15M", "SUMMARY:" + txt(summary),
    "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + txt(summary), "TRIGGER:PT0M", "END:VALARM", "END:VEVENT");

  for (let i = -7; i <= 60; i++) {
    const d = ds(pd(today) + i * DAY);
    const list = tasks.filter((t) => due(t, d)).map((t) => ({ name: t.name, w: who(t, d) }));
    const mine = person ? list.filter((x) => x.w === person).map((x) => x.name) : list.map((x) => x.name + " (" + x.w + ")");
    if (mine.length) event(d, d + "-" + encodeURIComponent(person || "alle"), "Stalldienst: " + mine.join(", "));
  }

  // Futterwarnung: steht heute im Kalender, wenn der Vorrat unter 7 Tage fällt
  const v = hof.vorrat;
  const perDay = hens * Number(cfg.g ?? 120) / 1000;
  if (v && perDay > 0) {
    const left = Math.max(0, Number(v.kg) - perDay * Math.max(0, diff(v.date, today)));
    const days = Math.floor(left / perDay);
    if (days < 7) event(today, "futter-" + today, "Futter wird knapp: noch etwa " + days + " Tage");
  }

  L.push("END:VCALENDAR");
  return new Response(L.join("\r\n") + "\r\n", {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Cache-Control": "no-cache" },
  });
});
