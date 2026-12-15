<?php
// LottoAnalytics: recebedor de publicações (hospedagem Locaweb, pasta /ponte/publicar.php).
// Recebe um .zip por HTTPS (POST) e grava os arquivos no site. O FTP da Locaweb não tem criptografia, por isso a publicação vai por aqui.
//
// MODELO: o segredo abaixo é um marcador. A cópia pronta (com o segredo de verdade) é gerada em separado e NUNCA vai para o git.
// Regras de segurança (todas valem juntas):
//   1) só HTTPS; 2) segredo no cabeçalho X-Publicar-Token (ou no corpo do POST), comparado em tempo constante;
//   3) nada de ".." nem caminho absoluto no zip; 4) só extensões do site (nada de .php); 5) a pasta /ponte/ é intocável;
//   6) cada arquivo é gravado num temporário e renomeado (ninguém recebe um arquivo pela metade).
declare(strict_types=1);

$TOKEN = '__TOKEN__';
$RAIZ  = realpath(__DIR__ . '/..');   // /public_html

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow');

function sair(int $codigo, array $dados): void {
    http_response_code($codigo);
    echo json_encode($dados, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function bytes_ini(string $v): int {
    $v = trim($v);
    if ($v === '') { return 0; }
    $n = (float)$v;
    switch (strtolower(substr($v, -1))) {
        case 'g': $n *= 1024;
        // no break
        case 'm': $n *= 1024;
        // no break
        case 'k': $n *= 1024;
    }
    return (int)$n;
}

// Arquivo permitido? (lista fechada de tipos do site; nunca .php)
function permitido(string $nome): bool {
    $exatos = array('.htaccess', 'assets/.htaccess', 'icons/.htaccess');
    if (in_array($nome, $exatos, true)) { return true; }
    if (strpos($nome, 'ponte/') === 0) { return false; }
    $ext = strtolower((string)pathinfo($nome, PATHINFO_EXTENSION));
    $ok = array('html', 'js', 'css', 'json', 'webmanifest', 'png', 'jpg', 'jpeg', 'webp', 'gif', 'svg', 'ico', 'woff2', 'woff', 'txt', 'xml');
    return in_array($ext, $ok, true);
}

// Caminho relativo seguro, ou null.
function nome_seguro(string $n): ?string {
    $n = str_replace('\\', '/', $n);
    if ($n === '' || $n[0] === '/' || strpos($n, "\0") !== false) { return null; }
    if (preg_match('#(^|/)\.\.?(/|$)#', $n)) { return null; }
    if (preg_match('#^[A-Za-z]:#', $n)) { return null; }
    if (substr($n, -1) === '/') { return null; }
    if (strlen($n) > 240) { return null; }
    return $n;
}

if ($RAIZ === false) { sair(500, array('erro' => 'raiz')); }
if (strlen($TOKEN) < 32 || $TOKEN === '__TOKEN__') { sair(503, array('erro' => 'nao_configurado')); }

$https = (!empty($_SERVER['HTTPS']) && strtolower((string)$_SERVER['HTTPS']) !== 'off')
    || (strtolower((string)($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '')) === 'https')
    || ((int)($_SERVER['SERVER_PORT'] ?? 0) === 443);
if (!$https) { sair(403, array('erro' => 'so_https')); }

$recebido = (string)($_SERVER['HTTP_X_PUBLICAR_TOKEN'] ?? ($_POST['k'] ?? ''));
if (!hash_equals($TOKEN, $recebido)) { usleep(800000); sair(403, array('erro' => 'negado')); }

$metodo = (string)($_SERVER['REQUEST_METHOD'] ?? 'GET');

if ($metodo === 'GET') {
    // Verificação (?ping=1): mostra o que a hospedagem aguenta, sem gravar nada.
    $teste = $RAIZ . '/.publicar-teste-' . getmypid();
    $gravavel = @file_put_contents($teste, 'x') !== false;
    if ($gravavel) { @unlink($teste); }
    sair(200, array(
        'ok' => true,
        'php' => PHP_VERSION,
        'zip' => class_exists('ZipArchive'),
        'raiz_gravavel' => $gravavel,
        'upload_max' => ini_get('upload_max_filesize'),
        'post_max' => ini_get('post_max_size'),
        'bytes_max' => min(bytes_ini((string)ini_get('upload_max_filesize')), bytes_ini((string)ini_get('post_max_size'))),
        'agora' => date('c'),
    ));
}
if ($metodo !== 'POST') { sair(405, array('erro' => 'metodo')); }

if (!class_exists('ZipArchive')) { sair(500, array('erro' => 'sem_zip')); }
$tmpZip = (string)($_FILES['z']['tmp_name'] ?? '');
if ($tmpZip === '' || !is_uploaded_file($tmpZip)) {
    sair(400, array('erro' => 'sem_arquivo', 'codigo' => $_FILES['z']['error'] ?? null));
}
$zip = new ZipArchive();
if ($zip->open($tmpZip) !== true) { sair(400, array('erro' => 'zip_invalido')); }

$gravados = 0;
$apagados = 0;
$falhou = array();
$recusados = array();

for ($i = 0; $i < $zip->numFiles; $i++) {
    $bruto = (string)$zip->getNameIndex($i);
    $nome = nome_seguro($bruto);
    if ($nome === null || !permitido($nome)) { $recusados[] = substr($bruto, 0, 80); continue; }
    $destino = $RAIZ . '/' . $nome;
    $pasta = dirname($destino);
    if (!is_dir($pasta) && !@mkdir($pasta, 0755, true)) { $falhou[] = $nome; continue; }
    $real = realpath($pasta);
    if ($real === false || strpos($real . DIRECTORY_SEPARATOR, $RAIZ . DIRECTORY_SEPARATOR) !== 0) { $falhou[] = $nome; continue; }
    $entrada = $zip->getStream($bruto);
    if (!$entrada) { $falhou[] = $nome; continue; }
    $tmp = $destino . '.tmp' . getmypid();
    $saida = @fopen($tmp, 'wb');
    if (!$saida) { fclose($entrada); $falhou[] = $nome; continue; }
    $ok = stream_copy_to_stream($entrada, $saida) !== false;
    fclose($entrada);
    fclose($saida);
    if ($ok) {
        @chmod($tmp, 0644);
        $ok = @rename($tmp, $destino);
    }
    if ($ok) { $gravados++; } else { @unlink($tmp); $falhou[] = $nome; }
}
$zip->close();

// Arquivos antigos a remover (lista separada por quebra de linha), com as mesmas regras de segurança.
$apagar = (string)($_POST['apagar'] ?? '');
if ($apagar !== '') {
    foreach (explode("\n", $apagar) as $linha) {
        $nome = nome_seguro(trim($linha));
        if ($nome === null || !permitido($nome) || $nome === '.htaccess') { continue; }
        $alvo = $RAIZ . '/' . $nome;
        if (is_file($alvo) && @unlink($alvo)) { $apagados++; }
    }
}

sair(200, array(
    'ok' => count($falhou) === 0,
    'gravados' => $gravados,
    'apagados' => $apagados,
    'falhou' => array_slice($falhou, 0, 50),
    'recusados' => array_slice($recusados, 0, 20),
));
