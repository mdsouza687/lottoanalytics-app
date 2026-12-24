// Fontes embutidas (funcionam offline no PWA e no Electron)
import '@fontsource-variable/plus-jakarta-sans';
import './styles/icones.css'; // fonte de ícones reduzida (scripts/icones.mjs)
import './styles/base.css';
import './styles/tokens.css'; // tokens do Figma (gerado)
import './styles/formas.css'; // formas decorativas (Azul Expressivo) como fundo dos cartões e da página
import './lib/escala.js'; // celulares que montam a página como computador (~980 px): amplia e usa o layout de celular
import './lib/seletor.js'; // listas de opções no visual do app (nada da lista padrão do Android/Windows)

// Componentes Material 3 (M3E) usados pelo app
import '@m3e/web/theme';
import '@m3e/web/button';
import '@m3e/web/icon';
import '@m3e/web/icon-button';
import '@m3e/web/tabs';
import '@m3e/web/list';
import '@m3e/web/nav-bar';
import '@m3e/web/nav-rail';
import '@m3e/web/avatar';
import '@m3e/web/divider';
import '@m3e/web/bottom-sheet';
import '@m3e/web/menu';
import '@m3e/web/segmented-button';
import '@m3e/web/form-field';
import '@m3e/web/switch';
import '@m3e/web/checkbox';
import '@m3e/web/loading-indicator';
import '@m3e/web/dialog';
import '@m3e/web/chips';
import '@m3e/web/tooltip';
import { M3eSnackbar } from '@m3e/web/snackbar';

import { iniciarTema } from './lib/tema.js';
import { iniciarIdioma } from './lib/i18n.js';
import { registrarSW } from './lib/pwa.js';
import { instalarImpressaoWindows, imprimirVolantes } from './lib/impressao.js';
import { instalarPortalAdministrador } from './lib/resultados.js';
import { instalarBackupWindows } from './lib/backup.js';
import { verificarNovidades } from './lib/novidades.js';
import { avisarMudancaEndereco } from './lib/mudanca-endereco.js';
import { iniciarAjuste } from './lib/caber.js'; // valores altos, nomes longos e jogos de até 20 dezenas cabem nas caixas
import { AMBIENTE } from './lib/supabase.js';
import './app-shell.js';

window.M3eSnackbar = M3eSnackbar;
iniciarAjuste();
iniciarTema();
iniciarIdioma();
registrarSW();
instalarImpressaoWindows(); // no Windows, imprimir sai como PDF (igual ao Desktop)
verificarNovidades(__VERSAO__); // celular e navegador: janela de novidades quando a versão muda (igual ao celular)
setTimeout(avisarMudancaEndereco, 1500); // só em quem abre pelo endereço antigo (Netlify): "Mudamos de endereço"
instalarBackupWindows(); // no Windows, cópia de segurança diária e lembrete de 3 dias (igual ao Desktop)
instalarPortalAdministrador(); // aparelho do administrador publica o resultado provisório do portal da Caixa (igual ao ativo)
// Campo com lista (select): o rótulo fica sempre em cima. Com a opção vazia ("Escolha…") o rótulo descia e ficava por
// cima do texto da opção. Vale para todas as telas, inclusive as que ainda vão nascer.
const rotuloSempreEmCima = raiz => raiz.querySelectorAll && raiz.querySelectorAll('m3e-form-field:not([float-label])').forEach(c => { if (c.querySelector(':scope > select')) c.setAttribute('float-label', 'always'); });
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1) { rotuloSempreEmCima(n); if (n.matches && n.matches('m3e-form-field')) rotuloSempreEmCima(n.parentNode); } }))).observe(document.body, { childList: true, subtree: true });
// Só fora da produção: atalho para os testes automáticos de impressão.
if (AMBIENTE !== 'producao') window.__laTeste = { imprimirVolantes };
