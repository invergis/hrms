/** Plain, self-contained email templates — inline styles only, since email
 *  clients ignore stylesheets. */

const wrap = (title: string, body: string, footer?: string) => `
<!DOCTYPE html>
<html>
  <body style="margin:0;padding:24px;background:#f5f7fb;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;color:#172033;">
    <div style="max-width:520px;margin:0 auto;background:#fff;border:1px solid #e4e8ef;border-radius:11px;overflow:hidden;">
      <div style="padding:20px 24px;border-bottom:1px solid #e4e8ef;">
        <strong style="font-size:16px;color:#0E65A7;">Invergis Technologies</strong>
      </div>
      <div style="padding:24px;">
        <h1 style="margin:0 0 12px;font-size:19px;">${title}</h1>
        ${body}
      </div>
      <div style="padding:16px 24px;border-top:1px solid #e4e8ef;font-size:12px;color:#687487;">
        ${footer ?? "This is an automated message from Invergis HRMS."}
      </div>
    </div>
  </body>
</html>`;

export function passwordResetEmail(resetUrl: string, expiryMinutes = 60) {
  const html = wrap(
    "Reset your password",
    `<p style="margin:0 0 16px;line-height:1.5;">
       We received a request to reset your Invergis HRMS password. Click the button below to choose a new one.
     </p>
     <p style="margin:0 0 20px;">
       <a href="${resetUrl}" style="display:inline-block;background:#0E65A7;color:#fff;text-decoration:none;padding:11px 20px;border-radius:8px;font-weight:600;">
         Reset password
       </a>
     </p>
     <p style="margin:0;font-size:13px;color:#687487;line-height:1.5;">
       This link expires in ${expiryMinutes} minutes. If you didn't request a reset, you can safely ignore this email — your password won't change.
     </p>`,
    "If the button doesn't work, copy this link into your browser:<br>" +
      `<span style="word-break:break-all;color:#0E65A7;">${resetUrl}</span>`,
  );

  const text = `Reset your Invergis HRMS password\n\nOpen this link to choose a new password:\n${resetUrl}\n\nThe link expires in ${expiryMinutes} minutes. If you didn't request this, ignore this email.`;
  return { subject: "Reset your Invergis HRMS password", html, text };
}

export function welcomeEmail(name: string, loginUrl: string) {
  const html = wrap(
    `Welcome, ${name}`,
    `<p style="margin:0 0 16px;line-height:1.5;">
       Your Invergis HRMS account is ready. Sign in to view your profile, payroll history, and company information.
     </p>
     <p style="margin:0;">
       <a href="${loginUrl}" style="display:inline-block;background:#0E65A7;color:#fff;text-decoration:none;padding:11px 20px;border-radius:8px;font-weight:600;">
         Sign in
       </a>
     </p>`,
  );
  return { subject: "Welcome to Invergis HRMS", html, text: `Welcome, ${name}. Sign in at ${loginUrl}` };
}

export function visaExpiryAlertEmail(consultantName: string, visaType: string, expiryDate: string, daysRemaining: number) {
  const urgent = daysRemaining <= 30;
  const html = wrap(
    "Visa expiry approaching",
    `<p style="margin:0 0 16px;line-height:1.5;">
       <strong>${consultantName}</strong>'s ${visaType} expires on <strong>${expiryDate}</strong>
       — ${daysRemaining} day${daysRemaining === 1 ? "" : "s"} from now.
     </p>
     ${urgent ? `<p style="margin:0 0 16px;padding:11px 14px;background:#fff0f1;color:#d13d4e;border-radius:8px;font-weight:600;">
       This needs attention within the month.
     </p>` : ""}
     <p style="margin:0;font-size:13px;color:#687487;">
       Review the consultant's record in Bench Sales to confirm next steps.
     </p>`,
  );
  return {
    subject: `Visa expiring in ${daysRemaining} days — ${consultantName}`,
    html,
    text: `${consultantName}'s ${visaType} expires ${expiryDate} (${daysRemaining} days).`,
  };
}
