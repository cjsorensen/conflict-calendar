import nodemailer from 'nodemailer';
import { getDb } from './db';

export async function sendDailyReportEmail(dateStr, customRecipients = null) {
  const db = await getDb();
  
  // 1. Fetch conflicts for this day
  const conflicts = await db.all(
    'SELECT name, email, start_time, end_time, is_all_day, reason FROM conflicts WHERE date_str = ? ORDER BY is_all_day DESC, start_time ASC',
    [dateStr]
  );

  const recipientList = customRecipients || process.env.REPORT_SUBSCRIBERS || '';
  if (!recipientList) {
    console.warn('No subscribers configured. Skipping email report.');
    return { success: false, reason: 'No recipients configured' };
  }

  // 2. Format HTML content
  let conflictsHtml = '';
  if (conflicts.length === 0) {
    conflictsHtml = `<p style="color: #64748b; font-style: italic; text-align: center; margin: 24px 0;">No conflicts reported for this day.</p>`;
  } else {
    conflictsHtml = `<ul style="list-style: none; padding: 0; margin: 0;">`;
    conflicts.forEach(c => {
      const timeStr = c.is_all_day === 1 
        ? 'All Day' 
        : `${formatTime(c.start_time)} - ${formatTime(c.end_time)}`;
        
      conflictsHtml += `
        <li style="background-color: #fef2f2; border-left: 4px solid #ef4444; padding: 16px; margin-bottom: 12px; border-radius: 6px; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
          <div style="font-weight: bold; color: #991b1b; margin-bottom: 6px; font-size: 16px;">
            ${escapeHtml(c.name)} 
            <span style="font-weight: normal; color: #b91c1c; font-size: 14px;">(${escapeHtml(c.email)})</span>
          </div>
          <div style="font-size: 14px; color: #7f1d1d; margin-bottom: 6px;">
            <strong>Conflict Window:</strong> <span style="background-color: rgba(239, 68, 68, 0.15); padding: 2px 6px; border-radius: 4px; font-weight: bold;">${timeStr}</span>
          </div>
          ${c.reason ? `<div style="font-size: 14px; color: #4b5563; margin-top: 6px; padding-top: 6px; border-top: 1px dashed rgba(239, 68, 68, 0.2);"><strong>Reason:</strong> ${escapeHtml(c.reason)}</div>` : ''}
        </li>
      `;
    });
    conflictsHtml += `</ul>`;
  }

  const emailHtml = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <title>Daily Rehearsal Conflicts - ${dateStr}</title>
    </head>
    <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f8fafc; padding: 20px; color: #1e293b; margin: 0;">
      <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05); overflow: hidden;">
        <div style="background: linear-gradient(135deg, #6d28d9, #ec4899); padding: 32px 24px; text-align: center; color: #ffffff;">
          <h1 style="margin: 0; font-size: 26px; font-weight: 700; letter-spacing: -0.5px;">Daily Conflict Report</h1>
          <p style="margin: 8px 0 0 0; font-size: 16px; opacity: 0.9;">Rehearsal Date: ${dateStr}</p>
        </div>
        
        <div style="padding: 28px;">
          <h2 style="font-size: 18px; margin-top: 0; margin-bottom: 20px; border-bottom: 1px solid #e2e8f0; padding-bottom: 10px; color: #475569;">
            Reported Conflicts (${conflicts.length})
          </h2>
          
          ${conflictsHtml}
          
          <div style="margin-top: 36px; border-top: 1px solid #e2e8f0; padding-top: 20px; text-align: center; font-size: 12px; color: #94a3b8; line-height: 1.5;">
            Sent automatically by Joint Calendar Manager. <br />
            To review all calendar details or modify entries, please log in to your dashboard.
          </div>
        </div>
      </div>
    </body>
    </html>
  `;

  // 3. Configure nodemailer transport
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT || '465', 10),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  // 4. Send the email
  const info = await transporter.sendMail({
    from: process.env.REPORT_SENDER || `"Joint Calendar" <${process.env.SMTP_USER}>`,
    to: recipientList,
    subject: `⚠️ Conflict Report for Rehearsals: ${dateStr} (${conflicts.length} conflict${conflicts.length !== 1 ? 's' : ''})`,
    html: emailHtml,
  });

  console.log('Daily Conflict email sent:', info.messageId);
  return { success: true, messageId: info.messageId, count: conflicts.length };
}

function formatTime(timeStr) {
  if (!timeStr) return '';
  const [hours, minutes] = timeStr.split(':');
  const h = parseInt(hours, 10);
  const ampm = h >= 12 ? 'PM' : 'AM';
  const displayHours = h % 12 || 12;
  return `${displayHours}:${minutes} ${ampm}`;
}

function escapeHtml(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
