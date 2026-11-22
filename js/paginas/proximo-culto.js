// Cartão "Próximo culto" (Home e Volte sempre): calcula sozinho o próximo culto a partir de
// conteudo.convite.horarios e oferece botões para adicionar os cultos ao Google Agenda ou a um app de agenda.
// Tudo em horário de Brasília (UTC-3, sem horário de verão), qualquer que seja o fuso do aparelho.
import { conteudo } from "../../data/conteudo.js";

const BRT_MS = 3 * 60 * 60 * 1000;
const DIA_MS = 24 * 60 * 60 * 1000;
const cultos = conteudo.convite.horarios.filter((h) => typeof h.dow === "number" && h.inicio && h.fim);

const hm = (texto) => texto.split(":").map(Number);
const rotuloHora = (texto) => {
  const [h, m] = hm(texto);
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
};

// Trabalha com "relógio de Brasília" guardado em campos UTC: agora = Date.now() - 3 h.
function ocorrencia(culto, base, deslocamentoDias) {
  const dia = new Date(Date.UTC(base.getUTCFullYear(), base.getUTCMonth(), base.getUTCDate() + deslocamentoDias));
  if (dia.getUTCDay() !== culto.dow) return null;
  const [hi, mi] = hm(culto.inicio);
  const [hf, mf] = hm(culto.fim);
  const y = dia.getUTCFullYear(), mo = dia.getUTCMonth(), d = dia.getUTCDate();
  return { culto, inicio: Date.UTC(y, mo, d, hi, mi), fim: Date.UTC(y, mo, d, hf, mf), dia: Date.UTC(y, mo, d) };
}

function proximo(agoraBrt) {
  const base = new Date(agoraBrt);
  let melhor = null;
  for (const culto of cultos) {
    for (let i = 0; i <= 7; i++) {
      const o = ocorrencia(culto, base, i);
      if (o && o.fim > agoraBrt) {
        if (!melhor || o.inicio < melhor.inicio) melhor = o;
        break;
      }
    }
  }
  return melhor;
}

function quandoTexto(o, agoraBrt) {
  if (o.inicio <= agoraBrt) return "Acontecendo agora";
  const hoje = Date.UTC(new Date(agoraBrt).getUTCFullYear(), new Date(agoraBrt).getUTCMonth(), new Date(agoraBrt).getUTCDate());
  const dias = Math.round((o.dia - hoje) / DIA_MS);
  const falta = o.inicio - agoraBrt;
  if (dias === 0) {
    const min = Math.max(1, Math.round(falta / 60000));
    if (min < 60) return `Hoje, em ${min} min`;
    const h = Math.floor(min / 60), r = min % 60;
    return r ? `Hoje, em ${h} h ${r} min` : `Hoje, em ${h} h`;
  }
  if (dias === 1) return "Amanhã";
  return `Em ${dias} dias`;
}

function pintar(cartao) {
  const agoraBrt = Date.now() - BRT_MS;
  const o = proximo(agoraBrt);
  if (!o) return;
  const agora = o.inicio <= agoraBrt;
  cartao.classList.toggle("is-agora", agora);
  cartao.querySelector("[data-pc-quando]").textContent = quandoTexto(o, agoraBrt);
  const google = cartao.querySelector("[data-pc-google]");
  if (google) google.href = linkGoogle(o);
  cartao.querySelector("[data-pc-detalhe]").textContent =
    `${o.culto.dia}, ${rotuloHora(o.culto.inicio)} às ${rotuloHora(o.culto.fim)} · ${o.culto.nome}`;
  cartao.hidden = false;
}

// ---------- Google Agenda ----------
// O link abre o Google Agenda já preenchido (app ou site) com o próximo culto, repetindo toda semana.
// "Apple e outros" aponta para o arquivo assets/agenda/cultos-aec.ics (gerado por tools/gerar-agenda.mjs):
// um link normal para o .ics faz o iPhone abrir direto a tela "Adicionar ao Calendário".
const pad = (n) => String(n).padStart(2, "0");
const localIcs = (ms) => { const d = new Date(ms); return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}00`; };
function linkGoogle(o) {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: `${o.culto.nome} — AEC`,
    dates: `${localIcs(o.inicio)}/${localIcs(o.fim)}`,
    ctz: "America/Sao_Paulo",
    details: "A casa do Senhor está de portas abertas para você. Traga a sua família e os seus amigos.",
    location: `${conteudo.igreja.nome} — ${conteudo.igreja.endereco}`,
    recur: "RRULE:FREQ=WEEKLY",
  });
  return `https://calendar.google.com/calendar/render?${p}`;
}

document.querySelectorAll("[data-proximo-culto]").forEach((cartao) => {
  if (!cultos.length) return;
  pintar(cartao);
  setInterval(() => pintar(cartao), 60000);
});

