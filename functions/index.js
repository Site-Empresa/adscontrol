import { onCall, HttpsError } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import nodemailer from "nodemailer";

if (!getApps().length) {
  initializeApp();
}

const smtpPass = defineSecret("ADSCONTROL_SMTP_PASS");
const SMTP_USER = "controlevfas@gmail.com";
const ADS_CONTROL_BASE_URL = "https://adscontrol.web.app";

function escapeHtml(str = "") {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildPremiumResetEmailHtml({ nome, email, resetUrl }) {
  const saudacao = nome ? `Olá, <strong>${escapeHtml(nome)}</strong>,` : "Olá,";
  const safeEmail = escapeHtml(email);
  const safeUrl = escapeHtml(resetUrl);

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Redefinição de senha · ADS CONTROL</title>
</head>
<body style="margin:0;padding:0;background-color:#EEF2F6;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#1E293B;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#EEF2F6;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="max-width:560px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;box-shadow:0 12px 32px rgba(15,39,71,0.08);">
          <!-- Cabeçalho Executivo -->
          <tr>
            <td style="background-color:#0F2747;padding:28px 32px;border-bottom:3px solid #C8A96A;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td width="52" valign="middle">
                    <div style="width:44px;height:44px;border-radius:11px;background-color:#16345C;border:1.5px solid #C8A96A;text-align:center;line-height:42px;font-size:22px;font-weight:700;color:#DFC487;font-family:Georgia,'Times New Roman',serif;">
                      A
                    </div>
                  </td>
                  <td valign="middle" style="padding-left:14px;">
                    <div style="font-size:18px;font-weight:700;letter-spacing:0.08em;color:#FFFFFF;line-height:1.2;">
                      ADS CONTROL
                    </div>
                    <div style="font-size:11px;font-weight:600;letter-spacing:0.16em;color:#D4B87A;text-transform:uppercase;margin-top:3px;">
                      Segurança &amp; Acesso
                    </div>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Corpo Principal -->
          <tr>
            <td style="padding:32px 32px 24px 32px;">
              <h1 style="margin:0 0 14px 0;font-size:21px;font-weight:700;color:#0F2747;line-height:1.3;">
                Redefinição de senha solicitada
              </h1>

              <p style="margin:0 0 14px 0;font-size:15px;line-height:1.6;color:#334155;">
                ${saudacao}
              </p>

              <p style="margin:0 0 22px 0;font-size:15px;line-height:1.6;color:#334155;">
                Recebemos uma solicitação para redefinir a senha da sua conta <strong style="color:#0F2747;">${safeEmail}</strong> no <strong>ADS CONTROL</strong>. Clique no botão abaixo para criar uma nova senha com segurança:
              </p>

              <!-- Botão CTA -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="margin:26px 0;">
                <tr>
                  <td align="center">
                    <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-block;background-color:#0F2747;color:#F8FAFC;text-decoration:none;font-size:15px;font-weight:600;padding:14px 32px;border-radius:10px;border:1px solid #C8A96A;letter-spacing:0.02em;">
                      Redefinir minha senha
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Aviso de Segurança -->
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" style="background-color:#FAF7F0;border-left:3px solid #C8A96A;border-radius:8px;margin:20px 0 24px 0;">
                <tr>
                  <td style="padding:14px 16px;font-size:13px;line-height:1.55;color:#475569;">
                    <strong style="color:#0F2747;">Informações de segurança:</strong><br />
                    • Este link é pessoal, de uso único e expira em breve.<br />
                    • Se você não solicitou esta alteração, pode ignorar este e-mail com tranquilidade — sua senha atual continuará ativa.
                  </td>
                </tr>
              </table>

              <!-- Link alternativo -->
              <p style="margin:0;font-size:12px;line-height:1.5;color:#64748B;">
                Se o botão acima não abrir, copie e cole o endereço abaixo no seu navegador:
              </p>
              <p style="margin:6px 0 0 0;font-size:11px;line-height:1.5;color:#0F2747;word-break:break-all;">
                <a href="${safeUrl}" target="_blank" rel="noopener noreferrer" style="color:#0F2747;text-decoration:underline;">${safeUrl}</a>
              </p>
            </td>
          </tr>

          <!-- Rodapé -->
          <tr>
            <td style="background-color:#F8FAFC;padding:18px 32px;border-top:1px solid #E2E8F0;text-align:center;">
              <p style="margin:0;font-size:12px;font-weight:600;color:#0F2747;">
                ADS CONTROL · Gestão Executiva
              </p>
              <p style="margin:4px 0 0 0;font-size:11px;color:#94A3B8;">
                Mensagem automática de segurança — por favor, não responda a este e-mail.
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export const adscontrolEnviarResetSenha = onCall(
  {
    region: "southamerica-east1",
    secrets: [smtpPass],
    cors: true,
    invoker: "public",
    timeoutSeconds: 30,
    memory: "256MiB",
  },
  async (request) => {
    const rawEmail = String(request.data?.email || "").trim().toLowerCase();
    if (!rawEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail)) {
      throw new HttpsError("invalid-argument", "Informe um e-mail válido.");
    }

    const auth = getAuth();
    let userRecord;
    try {
      userRecord = await auth.getUserByEmail(rawEmail);
    } catch (err) {
      if (err?.code === "auth/user-not-found") {
        throw new HttpsError("not-found", "Nenhuma conta encontrada com este e-mail.");
      }
      throw new HttpsError("internal", "Não foi possível validar o usuário.");
    }

    // Busca nome amigável no cadastro do ADS CONTROL (fallback para displayName)
    let nomeUsuario = userRecord.displayName || "";
    try {
      const snap = await getFirestore()
        .collection("adscontrol_usuarios_acesso")
        .doc(userRecord.uid)
        .get();
      if (snap.exists && snap.data()?.nome) {
        nomeUsuario = String(snap.data().nome);
      }
    } catch {
      // Não bloqueia envio se o perfil ainda não existir
    }

    // Gera o link oficial de redefinição do Firebase e extrai o oobCode
    const firebaseLink = await auth.generatePasswordResetLink(rawEmail, {
      url: `${ADS_CONTROL_BASE_URL}/redefinir-senha`,
    });

    const parsed = new URL(firebaseLink);
    const oobCode = parsed.searchParams.get("oobCode");
    if (!oobCode) {
      throw new HttpsError("internal", "Não foi possível gerar o código de redefinição.");
    }

    const resetUrl = `${ADS_CONTROL_BASE_URL}/redefinir-senha?mode=resetPassword&oobCode=${encodeURIComponent(oobCode)}`;

    const pass = String(smtpPass.value() || "").trim();
    if (!pass) {
      throw new HttpsError("failed-precondition", "Credencial SMTP não configurada.");
    }

    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: SMTP_USER,
        pass,
      },
    });

    const textBody = [
      nomeUsuario ? `Olá, ${nomeUsuario},` : "Olá,",
      "",
      `Recebemos uma solicitação para redefinir a senha da sua conta (${rawEmail}) no ADS CONTROL.`,
      "",
      "Acesse o link abaixo para criar sua nova senha:",
      resetUrl,
      "",
      "Se você não solicitou esta alteração, ignore este e-mail.",
      "",
      "ADS CONTROL · Gestão Executiva",
    ].join("\n");

    await transporter.sendMail({
      from: `"ADS CONTROL" <${SMTP_USER}>`,
      to: rawEmail,
      subject: "Redefinição de senha · ADS CONTROL",
      text: textBody,
      html: buildPremiumResetEmailHtml({
        nome: nomeUsuario,
        email: rawEmail,
        resetUrl,
      }),
    });

    return { ok: true };
  },
);
