function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

export async function sendPasswordResetEmail({ apiKey, from, to, username, resetUrl, fetchImpl = fetch }) {
  const safeName = escapeHtml(username || 'creator');
  const safeUrl = escapeHtml(resetUrl);
  const response = await fetchImpl('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      from,
      to: [to],
      subject: 'Reset your GameForge password',
      text: `Hi ${username || 'creator'},\n\nUse this link within 20 minutes to choose a new GameForge password:\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
      html: `<p>Hi ${safeName},</p><p>Use the link below within 20 minutes to choose a new GameForge password.</p><p><a href="${safeUrl}">Reset your password</a></p><p>If you did not request this, you can ignore this email.</p>`
    })
  });
  if (!response.ok) {
    const error = new Error('Resend did not accept the password reset email.');
    error.status = response.status;
    throw error;
  }
}
