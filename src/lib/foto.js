// Foto de perfil: recorte QUADRADO que mantém o rosto inteiro dentro do círculo.
// 1) Se o navegador tem o detector de rostos (FaceDetector), centraliza no rosto com folga em volta (cabelo e queixo inclusos).
// 2) Sem o detector, usa a regra de retrato: o rosto costuma ficar no terço de cima. Foto em pé: corta mais embaixo do que em cima;
//    foto deitada: corta as laterais por igual. A orientação da câmera (EXIF) é respeitada.
// Devolve um JPEG lado x lado. Falha com Error('imagem') se o arquivo não for uma imagem válida.
export async function recortarRosto(file, lado = 400) {
  let bmp;
  try { bmp = await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch (e) { throw new Error('imagem'); }
  const W = bmp.width, H = bmp.height, menor = Math.min(W, H);
  let cx = W / 2, cy = H <= W ? H / 2 : H * 0.38, caixa = menor;
  try {
    if (typeof globalThis.FaceDetector === 'function') {
      const rostos = await new globalThis.FaceDetector({ fastMode: true, maxDetectedFaces: 5 }).detect(bmp);
      if (rostos && rostos.length) {
        const r = rostos.slice().sort((a, b) => b.boundingBox.width * b.boundingBox.height - a.boundingBox.width * a.boundingBox.height)[0].boundingBox;
        cx = r.x + r.width / 2; cy = r.y + r.height / 2;
        caixa = Math.min(menor, Math.max(Math.max(r.width, r.height) * 2.4, menor * 0.5));
      }
    }
  } catch (e) { /* detector indisponível ou falhou: vale a regra de retrato */ }
  const x = Math.min(Math.max(cx - caixa / 2, 0), W - caixa), y = Math.min(Math.max(cy - caixa / 2, 0), H - caixa);
  const c = document.createElement('canvas'); c.width = lado; c.height = lado;
  c.getContext('2d').drawImage(bmp, x, y, caixa, caixa, 0, 0, lado, lado);
  if (bmp.close) bmp.close();
  return await new Promise((ok, erro) => c.toBlob(b => b ? ok(b) : erro(new Error('imagem')), 'image/jpeg', 0.88));
}
