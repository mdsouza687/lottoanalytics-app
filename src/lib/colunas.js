// Reparte n itens em colunas sem deixar vão na última fileira: o último item ocupa o que sobrar (30/12/2026).
// largo = máximo de colunas no monitor grande; medio = no computador comum. As variáveis só valem em telas de
// 1180 px para cima (.em-colunas, em paginas.css); no celular a lista continua uma embaixo da outra.
const repartir = (n, max) => { const c = Math.max(1, Math.ceil(n / Math.ceil(n / max))); return [c, 1 + (c - (n % c)) % c]; };
export const colunas = (n, largo, medio = 2) => {
  const q = Math.max(1, n), [cl, fl] = repartir(q, largo), [cm, fm] = repartir(q, medio);
  return `--cl:${cl};--fl:${fl};--cm:${cm};--fm:${fm}`;
};
