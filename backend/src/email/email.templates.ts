export function buildVerificationEmailTemplate({
  name,
  verificationUrl,
}: {
  name: string;
  verificationUrl: string;
}) {
  const safeName = name.replace(/[<>&"']/g, (ch) => {
    const map: Record<string, string> = {
      '<': '&lt;',
      '>': '&gt;',
      '&': '&amp;',
      '"': '&quot;',
      "'": '&#39;',
    };
    return map[ch] ?? ch;
  });

  const subject = 'Verify your email to join VYBE.';

  const text = [
    `Welcome to VYBE, ${name}!`,
    '',
    'Discover. Experience. Remember.',
    '',
    'Please verify your email address to unlock ticket booking and full account access:',
    verificationUrl,
    '',
    'This verification link expires in 24 hours.',
    'Security Notice: If you did not create a VYBE account, you can safely ignore this email.',
  ].join('\n');

  const html = `
<!DOCTYPE html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#101114;color:#F5F5F2;font-family:'DM Sans',Arial,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#101114;padding:40px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background-color:#181A20;border:1px solid rgba(255,255,255,0.09);border-radius:20px;padding:36px;">
            <tr>
              <td>
                <div style="font-size:20px;font-weight:800;letter-spacing:-0.03em;color:#F5F5F2;">
                  <span style="color:#D6FF62;">V</span> VYBE
                </div>
                <p style="margin:6px 0 0 0;font-size:12px;color:#B9A5FF;letter-spacing:0.08em;text-transform:uppercase;">
                  Discover. Experience. Remember.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding-top:28px;">
                <h1 style="margin:0;font-size:24px;line-height:1.25;color:#F5F5F2;">
                  Verify your email address
                </h1>
                <p style="margin:14px 0 0 0;font-size:15px;line-height:1.6;color:#A4A6AE;">
                  Hi ${safeName}, welcome to VYBE. Confirm your email address below to unlock instant ticket reservations and manage your passes.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding-top:28px;padding-bottom:28px;">
                <a href="${verificationUrl}" style="display:inline-block;background-color:#D6FF62;color:#101114;font-weight:700;font-size:14px;text-decoration:none;padding:14px 26px;border-radius:12px;">
                  Verify Email Address
                </a>
              </td>
            </tr>
            <tr>
              <td style="border-top:1px solid rgba(255,255,255,0.09);padding-top:20px;">
                <p style="margin:0;font-size:12px;line-height:1.6;color:#A4A6AE;">
                  This verification link expires in <strong style="color:#F5F5F2;">24 hours</strong>.
                  If the button above does not work, copy and paste this URL into your browser:
                </p>
                <p style="margin:8px 0 0 0;font-size:12px;word-break:break-all;color:#B9A5FF;">
                  ${verificationUrl}
                </p>
                <p style="margin:16px 0 0 0;font-size:11px;line-height:1.5;color:#A4A6AE;">
                  Security Notice: If you did not register for VYBE, you can safely ignore this message.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim();

  return { subject, text, html };
}
