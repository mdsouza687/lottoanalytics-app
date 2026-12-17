// Semanas do bolão e "domingo contábil na segunda" — cópia fiel das regras do app ativo
// (_calcSemanasFixasPWA, _semanaIdxDeDataPWA, _dataContabilVinculo, _calcSemanaDeDataPWA, _parseDataBR).
// Regra (5.8.0): gasto vinculado num domingo conta na segunda seguinte, exceto no último dia do período.
const fmt = x => x.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });

/** Data de hoje em Brasília, como AAAA-MM-DD (para comparar com datas de sorteios, sem depender do fuso do aparelho). */
export function hojeBR() { return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' }); }

export function parseDataBR(str) {
  if (!str) return null;
  const m = String(str).match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!m) return null;
  const dt = new Date(+m[3], +m[2] - 1, +m[1]);
  return isNaN(dt.getTime()) ? null : dt;
}

export function semanasFixas(inicioStr, n) {
  const base = parseDataBR(inicioStr);
  if (!base) return [];
  const out = [];
  for (let i = 0; i < n; i++) {
    const seg = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i * 7);
    const dom = new Date(seg.getFullYear(), seg.getMonth(), seg.getDate() + 6);
    out.push({ inicio: fmt(seg), fim: fmt(dom) });
  }
  return out;
}

export function dataContabil(ts, inicioStr, fimStr) {
  const d = new Date(ts); if (isNaN(d.getTime())) return d;
  const dia = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const ini = parseDataBR(inicioStr), fim = parseDataBR(fimStr);
  if (ini && dia < ini) return ini;
  if (dia.getDay() === 0 && !(fim && dia >= fim)) return new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + 1);
  return dia;
}

function semanaDaData(data) {
  const d = new Date(data); d.setHours(0, 0, 0, 0);
  const seg = new Date(d); seg.setDate(d.getDate() - ((d.getDay() + 6) % 7)); seg.setHours(0, 0, 0, 0);
  return { inicio: fmt(seg) };
}

export function indiceSemana(sems, ts) {
  const dia = semanaDaData(dataContabil(ts, sems[0] && sems[0].inicio, sems[sems.length - 1] && sems[sems.length - 1].fim));
  for (let i = 0; i < sems.length; i++) if (sems[i].inicio === dia.inicio) return i;
  const ini = parseDataBR(dia.inicio), primeira = sems[0] && parseDataBR(sems[0].inicio);
  if (ini && primeira && ini < primeira) return 0;
  return -1;
}
