const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Paths to JSON data
const DATA_DIR = path.join(__dirname, 'data');
const LEADS_FILE = path.join(DATA_DIR, 'leads.json');
const EMAILS_FILE = path.join(DATA_DIR, 'emails.json');
const SMTP_FILE = path.join(DATA_DIR, 'smtp_config.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR);
}

// Utility to read JSON files
function readJSON(filePath, defaultValue = []) {
  try {
    if (fs.existsSync(filePath)) {
      const data = fs.readFileSync(filePath, 'utf8');
      return JSON.parse(data);
    }
  } catch (err) {
    console.error(`Error reading file ${filePath}:`, err);
  }
  return defaultValue;
}

// Utility to write JSON files
function writeJSON(filePath, data) {
  try {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
    return true;
  } catch (err) {
    console.error(`Error writing file ${filePath}:`, err);
    return false;
  }
}

// REST Endpoints

// 1. Get Leads
app.get('/api/leads', (req, res) => {
  const leads = readJSON(LEADS_FILE, []);
  let filteredLeads = [...leads];

  const { search, priority, country } = req.query;

  if (search) {
    const q = search.toLowerCase();
    filteredLeads = filteredLeads.filter(l => 
      (l.company && l.company.toLowerCase().includes(q)) ||
      (l.contact && l.contact.toLowerCase().includes(q)) ||
      (l.email && l.email.toLowerCase().includes(q)) ||
      (l.city && l.city.toLowerCase().includes(q))
    );
  }

  if (priority && priority !== 'All') {
    filteredLeads = filteredLeads.filter(l => l.priority === priority);
  }

  if (country && country !== 'All') {
    filteredLeads = filteredLeads.filter(l => l.country === country);
  }

  res.json({
    total: leads.length,
    filteredCount: filteredLeads.length,
    leads: filteredLeads
  });
});

// 2. Get Sent Emails Logs
app.get('/api/emails', (req, res) => {
  const emails = readJSON(EMAILS_FILE, []);
  let filteredEmails = [...emails];

  const { search, sender, status } = req.query;

  if (search) {
    const q = search.toLowerCase();
    filteredEmails = filteredEmails.filter(e => 
      (e.recipient && e.recipient.toLowerCase().includes(q)) ||
      (e.recipient_company && e.recipient_company.toLowerCase().includes(q)) ||
      (e.subject && e.subject.toLowerCase().includes(q)) ||
      (e.body && e.body.toLowerCase().includes(q))
    );
  }

  if (sender && sender !== 'All') {
    filteredEmails = filteredEmails.filter(e => e.sender === sender);
  }

  if (status && status !== 'All') {
    filteredEmails = filteredEmails.filter(e => e.status === status);
  }

  // Sort by timestamp descending
  filteredEmails.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  res.json({
    total: emails.length,
    filteredCount: filteredEmails.length,
    emails: filteredEmails
  });
});

// 3. Get Analytics
app.get('/api/analytics', (req, res) => {
  const emails = readJSON(EMAILS_FILE, []);
  const leads = readJSON(LEADS_FILE, []);

  // 1. KPI Metrics
  const totalSent = emails.length;
  const opened = emails.filter(e => e.status === 'Opened' || e.status === 'Replied').length;
  const replied = emails.filter(e => e.status === 'Replied').length;
  const bounced = emails.filter(e => e.status === 'Bounced').length;
  const delivered = totalSent - bounced;
  
  const deliveryRate = totalSent ? Math.round((delivered / totalSent) * 100) : 0;
  const openRate = delivered ? Math.round((opened / delivered) * 100) : 0;
  const replyRate = opened ? Math.round((replied / opened) * 100) : 0;

  // Lead coverage (percentage of total leads that have been emailed)
  const emailedCompanies = new Set(emails.map(e => e.recipient_company.toLowerCase()));
  const totalLeads = leads.length;
  const leadsEmailed = leads.filter(l => emailedCompanies.has(l.company.toLowerCase())).length;
  const leadCoverage = totalLeads ? Math.round((leadsEmailed / totalLeads) * 100) : 0;

  // 2. Timeline chart data (Grouped by date)
  const timelineMap = {};
  emails.forEach(e => {
    const date = e.timestamp.split('T')[0];
    if (!timelineMap[date]) {
      timelineMap[date] = { sent: 0, opened: 0, replied: 0 };
    }
    timelineMap[date].sent += 1;
    if (e.status === 'Opened' || e.status === 'Replied') {
      timelineMap[date].opened += 1;
    }
    if (e.status === 'Replied') {
      timelineMap[date].replied += 1;
    }
  });

  const timeline = Object.keys(timelineMap)
    .sort()
    .map(date => ({
      date,
      sent: timelineMap[date].sent,
      opened: timelineMap[date].opened,
      replied: timelineMap[date].replied
    }));

  // 3. Sender distribution
  const senderMap = {};
  emails.forEach(e => {
    senderMap[e.sender] = (senderMap[e.sender] || 0) + 1;
  });
  const senders = Object.keys(senderMap).map(email => ({
    email,
    count: senderMap[email]
  })).sort((a, b) => b.count - a.count);

  // 4. Country distribution of recipients
  const countryMap = {};
  emails.forEach(e => {
    // Find the country in the leads DB using email
    const lead = leads.find(l => l.email && l.email.toLowerCase() === e.recipient.toLowerCase());
    const country = lead ? lead.country : 'Unknown';
    countryMap[country] = (countryMap[country] || 0) + 1;
  });
  const countries = Object.keys(countryMap).map(country => ({
    country,
    count: countryMap[country]
  })).sort((a, b) => b.count - a.count);

  res.json({
    metrics: {
      totalSent,
      opened,
      replied,
      bounced,
      delivered,
      deliveryRate,
      openRate,
      replyRate,
      leadCoverage,
      totalLeads,
      leadsEmailed
    },
    timeline,
    senders,
    countries
  });
});

// 4. Send Email (Simulate or SMTP dispatch)
app.post('/api/send-email', async (req, res) => {
  const { sender, recipient, recipient_name, recipient_company, subject, body, category } = req.body;

  if (!sender || !recipient || !subject || !body) {
    return res.status(400).json({ error: 'Missing required fields (sender, recipient, subject, body)' });
  }

  const smtpConfig = readJSON(SMTP_FILE, null);
  let status = 'Delivered';
  let logsMessage = 'Simulated email sent successfully.';
  let errorDetails = null;

  if (smtpConfig && smtpConfig.host && smtpConfig.user && smtpConfig.pass) {
    // Attempt real email sending using Nodemailer
    try {
      const transporter = nodemailer.createTransport({
        host: smtpConfig.host,
        port: parseInt(smtpConfig.port) || 587,
        secure: smtpConfig.secure === true || smtpConfig.secure === 'true',
        auth: {
          user: smtpConfig.user,
          pass: smtpConfig.pass
        }
      });

      await transporter.sendMail({
        from: `"${sender.split('@')[0].toUpperCase()} | Isha Udhyog" <${smtpConfig.user}>`, // Enforce authenticated user, but add display label
        to: recipient,
        replyTo: sender, // direct replies back to the maatifarms address
        subject: subject,
        text: body,
        html: body.replace(/\n/g, '<br>')
      });

      status = 'Delivered';
      logsMessage = 'Real email sent successfully via SMTP!';
    } catch (err) {
      console.error('SMTP sending failed, falling back to simulated log:', err);
      status = 'Bounced';
      logsMessage = 'SMTP sending failed! Logged as bounced.';
      errorDetails = err.message;
    }
  }

  // Create log entry
  const emails = readJSON(EMAILS_FILE, []);
  const newEmail = {
    id: emails.length + 1,
    sender,
    recipient,
    recipient_name: recipient_name || 'Buyer',
    recipient_company: recipient_company || 'Independent Buyer',
    subject,
    body,
    timestamp: new Date().toISOString().replace(/\.\d+Z$/, ''),
    status,
    category: category || 'General Inquiries'
  };

  emails.push(newEmail);
  writeJSON(EMAILS_FILE, emails);

  res.json({
    success: status === 'Delivered',
    message: logsMessage,
    email: newEmail,
    error: errorDetails
  });
});

// 5. Save SMTP settings
app.post('/api/settings', (req, res) => {
  const { host, port, user, pass, secure } = req.body;
  
  if (!host || !user) {
    return res.status(400).json({ error: 'Host and User are required' });
  }

  const success = writeJSON(SMTP_FILE, { host, port, user, pass, secure });
  if (success) {
    res.json({ success: true, message: 'SMTP Configuration saved successfully' });
  } else {
    res.status(500).json({ error: 'Failed to write configuration file' });
  }
});

// 6. Get SMTP settings (safe representation)
app.get('/api/settings', (req, res) => {
  const config = readJSON(SMTP_FILE, null);
  if (!config) {
    return res.json({ configured: false });
  }
  res.json({
    configured: true,
    host: config.host,
    port: config.port,
    user: config.user,
    secure: config.secure
  });
});

// 7. Send Software Email Report
app.post('/api/send-report', async (req, res) => {
  const { reportRecipient } = req.body;
  if (!reportRecipient) {
    return res.status(400).json({ error: 'Report recipient email is required' });
  }

  const emails = readJSON(EMAILS_FILE, []);
  const leads = readJSON(LEADS_FILE, []);
  const smtpConfig = readJSON(SMTP_FILE, null);

  // Compile stats
  const totalSent = emails.length;
  const opened = emails.filter(e => e.status === 'Opened' || e.status === 'Replied').length;
  const replied = emails.filter(e => e.status === 'Replied').length;
  const bounced = emails.filter(e => e.status === 'Bounced').length;
  const delivered = totalSent - bounced;
  const deliveryRate = totalSent ? Math.round((delivered / totalSent) * 100) : 0;
  const openRate = delivered ? Math.round((opened / delivered) * 100) : 0;
  const replyRate = opened ? Math.round((replied / opened) * 100) : 0;

  // Compile lead list coverage
  const emailedCompanies = new Set(emails.map(e => e.recipient_company.toLowerCase()));
  const totalLeads = leads.length;
  const leadsEmailed = leads.filter(l => emailedCompanies.has(l.company.toLowerCase())).length;
  const leadCoverage = totalLeads ? Math.round((leadsEmailed / totalLeads) * 100) : 0;

  // Timeline list (HTML table rows)
  const timelineMap = {};
  emails.forEach(e => {
    const date = e.timestamp.split('T')[0];
    timelineMap[date] = (timelineMap[date] || 0) + 1;
  });
  const sortedDates = Object.keys(timelineMap).sort();
  const timelineRows = sortedDates.map(date => 
    `<tr>
      <td style="padding: 10px; border-bottom: 1px solid #ddd;">${date}</td>
      <td style="padding: 10px; border-bottom: 1px solid #ddd; font-weight: bold; text-align: center;">${timelineMap[date]}</td>
     </tr>`
  ).join('');

  // Top senders list (HTML table rows)
  const senderMap = {};
  emails.forEach(e => {
    senderMap[e.sender] = (senderMap[e.sender] || 0) + 1;
  });
  const senderRows = Object.keys(senderMap)
    .sort((a,b) => senderMap[b] - senderMap[a])
    .map(sender => 
      `<tr>
        <td style="padding: 10px; border-bottom: 1px solid #ddd;">${sender}</td>
        <td style="padding: 10px; border-bottom: 1px solid #ddd; font-weight: bold; text-align: center;">${senderMap[sender]}</td>
       </tr>`
    ).join('');

  // Design HTML Email Report
  const htmlReport = `
    <div style="font-family: Arial, sans-serif; max-width: 650px; margin: 0 auto; border: 1px solid #e2e8f0; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.05);">
      <div style="background: linear-gradient(135deg, #1e3a8a 0%, #0d9488 100%); padding: 30px; color: white; text-align: center;">
        <h1 style="margin: 0; font-size: 24px; font-weight: 700; letter-spacing: 0.5px;">ISHA UDHYOG</h1>
        <p style="margin: 5px 0 0 0; font-size: 14px; opacity: 0.9;">B2B Outreach Analytics & Lead Report</p>
      </div>
      <div style="padding: 30px; background-color: #ffffff;">
        <h2 style="color: #1e3a8a; border-bottom: 2px solid #f1f5f9; padding-bottom: 8px; margin-top: 0; font-size: 18px;">Executive Summary</h2>
        <p style="font-size: 14px; color: #475569; line-height: 1.6;">
          This report compiles performance telemetry for the cold-email outreach campaigns sent on behalf of <strong>Isha Udhyog</strong> targeting global Pashmina and luxury woolen product buyers.
        </p>
        
        <!-- Stats Grid -->
        <div style="display: table; width: 100%; margin: 20px 0; border-spacing: 10px;">
          <div style="display: table-row;">
            <div style="display: table-cell; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 15px; text-align: center; width: 33%;">
              <span style="display: block; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; margin-bottom: 5px;">Total Emails Sent</span>
              <strong style="font-size: 22px; color: #1e3a8a;">${totalSent}</strong>
            </div>
            <div style="display: table-cell; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 15px; text-align: center; width: 33%;">
              <span style="display: block; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; margin-bottom: 5px;">Open Rate</span>
              <strong style="font-size: 22px; color: #0d9488;">${openRate}%</strong>
            </div>
            <div style="display: table-cell; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 15px; text-align: center; width: 33%;">
              <span style="display: block; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; margin-bottom: 5px;">Response Rate</span>
              <strong style="font-size: 22px; color: #f59e0b;">${replyRate}%</strong>
            </div>
          </div>
        </div>

        <div style="display: table; width: 100%; margin: 10px 0 20px 0; border-spacing: 10px;">
          <div style="display: table-row;">
            <div style="display: table-cell; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 15px; text-align: center; width: 50%;">
              <span style="display: block; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; margin-bottom: 5px;">Lead Coverage</span>
              <strong style="font-size: 20px; color: #1e3a8a;">${leadsEmailed} / ${totalLeads} (${leadCoverage}%)</strong>
            </div>
            <div style="display: table-cell; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 15px; text-align: center; width: 50%;">
              <span style="display: block; font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; margin-bottom: 5px;">Delivery Status</span>
              <strong style="font-size: 20px; color: #10b981;">${deliveryRate}% Delivered</strong>
            </div>
          </div>
        </div>

        <!-- Timeline -->
        <h3 style="color: #1e3a8a; border-bottom: 1px solid #f1f5f9; padding-bottom: 5px; font-size: 16px; margin-top: 25px;">Daily Campaign Volumes</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #334155; margin-bottom: 20px;">
          <thead>
            <tr style="background-color: #f1f5f9;">
              <th style="padding: 10px; border-bottom: 2px solid #ddd; text-align: left;">Date</th>
              <th style="padding: 10px; border-bottom: 2px solid #ddd; text-align: center;">Emails Sent</th>
            </tr>
          </thead>
          <tbody>
            ${timelineRows}
          </tbody>
        </table>

        <!-- Sender Contributions -->
        <h3 style="color: #1e3a8a; border-bottom: 1px solid #f1f5f9; padding-bottom: 5px; font-size: 16px; margin-top: 25px;">Sender Account Performance</h3>
        <table style="width: 100%; border-collapse: collapse; font-size: 14px; color: #334155; margin-bottom: 20px;">
          <thead>
            <tr style="background-color: #f1f5f9;">
              <th style="padding: 10px; border-bottom: 2px solid #ddd; text-align: left;">Sender Email Address</th>
              <th style="padding: 10px; border-bottom: 2px solid #ddd; text-align: center;">Emails Sent</th>
            </tr>
          </thead>
          <tbody>
            ${senderRows}
          </tbody>
        </table>
      </div>
      
      <div style="background-color: #f8fafc; border-top: 1px solid #e2e8f0; padding: 20px; text-align: center; font-size: 12px; color: #64748b;">
        <p style="margin: 0;">This email is an automated report generated by Isha Udhyog CRM Dispatcher.</p>
        <p style="margin: 5px 0 0 0;">&copy; 2026 Isha Udhyog. All rights reserved.</p>
      </div>
    </div>
  `;

  if (smtpConfig && smtpConfig.host && smtpConfig.user && smtpConfig.pass) {
    try {
      const transporter = nodemailer.createTransport({
        host: smtpConfig.host,
        port: parseInt(smtpConfig.port) || 587,
        secure: smtpConfig.secure === true || smtpConfig.secure === 'true',
        auth: {
          user: smtpConfig.user,
          pass: smtpConfig.pass
        }
      });

      await transporter.sendMail({
        from: `"Isha Udhyog Reporter" <${smtpConfig.user}>`,
        to: reportRecipient,
        subject: `Isha Udhyog - B2B Outreach Performance Report [${new Date().toLocaleDateString()}]`,
        html: htmlReport
      });

      return res.json({ success: true, message: 'Report email successfully dispatched via SMTP!' });
    } catch (err) {
      console.error('Failed to email report via SMTP:', err);
      return res.status(500).json({ error: `SMTP sending failed: ${err.message}. Showing simulation below.`, reportHtml: htmlReport });
    }
  }

  // Simulate report by returning it in the response (frontend will render it for display)
  res.json({
    success: false,
    message: 'SMTP settings not configured. Simulated report generated.',
    reportHtml: htmlReport
  });
});

app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
