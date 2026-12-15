# Modelos de e-mail do Supabase (LottoAnalytics) — versão em 4 idiomas

Onde colar: Supabase › projeto de produção › Authentication › Emails › Templates.
Em cada modelo, troque o "Subject" (assunto) e o conteúdo (Message body, aba "Source") pelos textos abaixo.
Não apague as expressões entre chaves duplas, como {{ .ConfirmationURL }}: o Supabase as preenche.

O Supabase usa UM texto só para todos os usuários, por isso cada e-mail traz as quatro línguas do app
(português, inglês, espanhol e italiano). Se você já colou a versão só em português, troque por esta.

---------------------------------------------------------------------------------------------------

## 1) Confirm signup (confirmação do cadastro)

Subject:
Confirme seu e-mail · Confirm your e-mail · Confirma tu correo · Conferma la tua email

Message body:

<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#1f2a37">
  <h2 style="color:#1f2a37;margin-bottom:4px">Bem-vindo ao LottoAnalytics!</h2>
  <p style="margin-top:0">Para ativar a sua conta, confirme que este e-mail é seu.</p>
  <p style="margin:28px 0">
    <a href="{{ .ConfirmationURL }}" style="background:#c9a227;color:#1f2a37;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:10px;display:inline-block">Confirmar meu e-mail</a>
  </p>
  <p style="font-size:13px;color:#5b6573;line-height:20px">
    <b>English:</b> To activate your account, confirm that this e-mail is yours (gold button above).<br>
    <b>Español:</b> Para activar tu cuenta, confirma que este correo es tuyo (botón dorado de arriba).<br>
    <b>Italiano:</b> Per attivare il tuo account, conferma che questa email è tua (pulsante dorato qui sopra).
  </p>
  <p style="font-size:13px;color:#5b6573">Se o botão não abrir, copie e cole este endereço no navegador / If the button does not open, copy and paste this address into your browser:<br>{{ .ConfirmationURL }}</p>
  <p style="font-size:13px;color:#5b6573">Se você não criou uma conta, ignore esta mensagem. / If you did not create an account, ignore this message.</p>
  <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0">
  <p style="font-size:12px;color:#5b6573">Dúvidas? / Questions? / ¿Dudas? / Dubbi? — suporte@lottoanalytics.com.br</p>
</div>

---------------------------------------------------------------------------------------------------

## 2) Reset password (troca de senha)

Subject:
Troque a sua senha · Change your password · Cambia tu contraseña · Cambia la tua password

Message body:

<div style="font-family:Arial,Helvetica,sans-serif;max-width:520px;margin:0 auto;color:#1f2a37">
  <h2 style="color:#1f2a37;margin-bottom:4px">Troca de senha do LottoAnalytics</h2>
  <p style="margin-top:0">Recebemos um pedido para trocar a senha da sua conta. Toque no botão para escolher uma senha nova.</p>
  <p style="margin:28px 0">
    <a href="{{ .ConfirmationURL }}" style="background:#c9a227;color:#1f2a37;text-decoration:none;font-weight:bold;padding:14px 24px;border-radius:10px;display:inline-block">Escolher senha nova</a>
  </p>
  <p style="font-size:13px;color:#5b6573;line-height:20px">
    <b>English:</b> We received a request to change your account password. Tap the gold button above to choose a new one.<br>
    <b>Español:</b> Recibimos un pedido para cambiar la contraseña de tu cuenta. Toca el botón dorado de arriba para elegir una nueva.<br>
    <b>Italiano:</b> Abbiamo ricevuto una richiesta per cambiare la password del tuo account. Tocca il pulsante dorato qui sopra per sceglierne una nuova.
  </p>
  <p style="font-size:13px;color:#5b6573">Se o botão não abrir, copie e cole este endereço no navegador / If the button does not open, copy and paste this address into your browser:<br>{{ .ConfirmationURL }}</p>
  <p style="font-size:13px;color:#5b6573">Se não foi você, ignore esta mensagem: a sua senha continua a mesma. / If it was not you, ignore this message: your password stays the same.</p>
  <hr style="border:none;border-top:1px solid #e5e7eb;margin:24px 0">
  <p style="font-size:12px;color:#5b6573">Dúvidas? / Questions? / ¿Dudas? / Dubbi? — suporte@lottoanalytics.com.br</p>
</div>

---------------------------------------------------------------------------------------------------

Os outros modelos (Magic link, Change email address, Invite user, Reauthentication) o app não usa hoje: podem ficar como estão.
