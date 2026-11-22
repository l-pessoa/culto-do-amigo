// Gera assets/agenda/cultos-aec.ics a partir dos horários de data/conteudo.js.
// Rode de novo (node tools/gerar-agenda.mjs) sempre que mudar os horários dos cultos.
import { writeFileSync } from "node:fs";
import { conteudo } from "../data/conteudo.js";

const BRT_MS = 3 * 60 * 60 * 1000; // Brasília = UTC-3, sem horário de verão
const pad = (n) => String(n).padStart(2, "0");
const utc = (ms) => { const d = new Date(ms); return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00Z`; };
const esc = (t) => String(t).replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,");
const dobrar = (linha) => { const enc = new TextEncoder(); const p = []; let a = ""; for (const ch of linha) { if (enc.encode(a + ch).length > (p.length ? 74 : 75)) { p.push(a); a = ""; } a += ch; } p.push(a); return p.join("\r\n "); };

const hoje = new Date(Date.now() - BRT_MS);
const linhas = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AEC//Culto do Amigo//PT-BR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:Cultos da AEC"];
conteudo.convite.horarios.forEach((c, i) => {
  if (typeof c.dow !== "number") return;
  const falta = (c.dow - hoje.getUTCDay() + 7) % 7;
  const dia = Date.UTC(hoje.getUTCFullYear(), hoje.getUTCMonth(), hoje.getUTCDate() + falta);
  const [hi, mi] = c.inicio.split(":").map(Number), [hf, mf] = c.fim.split(":").map(Number);
  const ini = dia + (hi * 60 + mi) * 60000, fim = dia + (hf * 60 + mf) * 60000;
  linhas.push("BEGIN:VEVENT", `UID:culto-${i}-${c.dow}@culto-do-amigo.vercel.app`, `DTSTAMP:${utc(Date.now())}`,
    `DTSTART:${utc(ini + BRT_MS)}`, `DTEND:${utc(fim + BRT_MS)}`, "RRULE:FREQ=WEEKLY", `SUMMARY:${esc(`${c.nome} — AEC`)}`,
    `LOCATION:${esc(`${conteudo.igreja.nome} — ${conteudo.igreja.endereco}`)}`, `GEO:${conteudo.igreja.latitude};${conteudo.igreja.longitude}`,
    `DESCRIPTION:${esc("A casa do Senhor está de portas abertas para você. Traga a sua família e os seus amigos.")}`, "END:VEVENT");
});
linhas.push("END:VCALENDAR");
writeFileSync(new URL("../assets/agenda/cultos-aec.ics", import.meta.url), linhas.map(dobrar).join("\r\n") + "\r\n");
console.log("assets/agenda/cultos-aec.ics gerado");
