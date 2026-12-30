// Inglês BRITÂNICO a partir do americano (en-US), igual aos apps 6.2.1 (regra do usuário, 09/10/2026: no Reino Unido o
// bolão é "lottery syndicate"; nos EUA, "lottery pool"). O en-GB do app tem só alguns textos próprios; o resto vem do en-US
// convertido aqui (pool → syndicate, drawing → draw, color → colour, -ize → -ise…). Mesmas regras do britanico.js dos manuais.
const casa = (orig, novo) => orig === orig.toUpperCase() && orig.length > 1 ? novo.toUpperCase() : (orig[0] === orig[0].toUpperCase() ? novo[0].toUpperCase() + novo.slice(1) : novo);
const REGRAS = [
  [/\bpools\b/gi, 'syndicates'], [/\bpool\b/gi, 'syndicate'],
  [/\bdrawings\b/gi, 'draws'], [/\bdrawing\b/gi, 'draw'],
  [/\b(analy)z(e|es|ed|ing)\b/gi, '$1s$2'], [/\b(organi)z(e|es|ed|er|ers|ing|ation|ations)\b/gi, '$1s$2'],
  [/\b(recogni)z(e|es|ed|ing)\b/gi, '$1s$2'], [/\b(prioriti)z(e|es|ed|ing)\b/gi, '$1s$2'], [/\b(customi)z(e|es|ed|ing)\b/gi, '$1s$2'],
  [/\b(personali)z(e|es|ed|ing)\b/gi, '$1s$2'], [/\b(authori)z(e|es|ed|ing|ation)\b/gi, '$1s$2'], [/\b(synchroni)z(e|es|ed|ing)\b/gi, '$1s$2'],
  [/\b(summari)z(e|es|ed|ing)\b/gi, '$1s$2'], [/\b(finali)z(e|es|ed|ing)\b/gi, '$1s$2'], [/\b(optimi)z(e|es|ed|ing|ation)\b/gi, '$1s$2'],
  [/\bcolor(?![:\w-])/gi, 'colour'], [/\bcolors(?![:\w-])/gi, 'colours'], [/\bcolored\b/gi, 'coloured'], [/\bcolorful\b/gi, 'colourful'],
  [/\bfavorites?\b/gi, (m) => m.toLowerCase().endsWith('s') ? 'favourites' : 'favourite'],
  [/\bneighborhoods?\b/gi, (m) => m.toLowerCase().endsWith('s') ? 'neighbourhoods' : 'neighbourhood'],
  [/\bgray\b/gi, 'grey'], [/\bgrayed\b/gi, 'greyed'], [/\blabeled\b/gi, 'labelled'], [/\bcenter(s|ed)?\b/gi, 'centre$1'], [/\btrash\b/gi, 'bin'], [/\bcell ?phones?\b/gi, 'mobile phone'],
  [/\bcanceled\b/gi, 'cancelled'], [/\bcanceling\b/gi, 'cancelling'], [/\bprogram(s)?\b(?= (that|which) (runs|is installed))/gi, 'program$1'],
];
export function paraBritanico(txt) {
  let s = String(txt);
  for (const [re, rep] of REGRAS) s = s.replace(re, typeof rep === 'function' ? (m) => casa(m, rep(m)) : (m, ...g) => casa(m, rep.replace(/\$(\d)/g, (_, i) => g[+i - 1] || '')));
  return s;
}
