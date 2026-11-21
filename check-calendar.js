const { google } = require('googleapis');
const fs = require('fs');
const path = require('path');

// Manually parse .env without external dotenv dependency
try {
  const envPath = path.join(__dirname, '.env');
  if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
      const parts = line.split('=');
      if (parts.length >= 2) {
        const key = parts[0].trim();
        const val = parts.slice(1).join('=').trim();
        process.env[key] = val;
      }
    });
  }
} catch (e) {
  console.error('Error loading .env file:', e);
}

const apiKey = process.env.GOOGLE_API_KEY?.trim();
const calendarId = process.env.GOOGLE_CALENDAR_ID?.trim();

console.log('--- Diagnostic Check ---');
console.log('Calendar ID:', calendarId);
console.log('API Key configured:', apiKey ? 'YES (Length: ' + apiKey.length + ')' : 'NO');

if (!apiKey || !calendarId) {
  console.error('Error: GOOGLE_API_KEY or GOOGLE_CALENDAR_ID is missing from .env');
  process.exit(1);
}

const calendar = google.calendar({ version: 'v3', auth: apiKey });

console.log('\nContacting Google Calendar API...');
calendar.events.list({
  calendarId: calendarId,
  timeMin: new Date().toISOString(),
  maxResults: 5,
  singleEvents: true,
})
.then(res => {
  console.log('\nSUCCESS! Connect to Google Calendar succeeded.');
  console.log('Number of events returned:', res.data.items?.length || 0);
  if (res.data.items && res.data.items.length > 0) {
    res.data.items.forEach((item, index) => {
      console.log(`  [${index + 1}] ${item.summary} (${item.start.dateTime || item.start.date})`);
    });
  } else {
    console.log('No upcoming events found starting from today.');
  }
})
.catch(err => {
  console.error('\nGOOGLE CALENDAR API ERROR DETECTED:');
  if (err.response && err.response.data && err.response.data.error) {
    console.error(JSON.stringify(err.response.data.error, null, 2));
  } else {
    console.error(err);
  }
});
