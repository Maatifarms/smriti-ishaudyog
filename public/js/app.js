// Global state
let state = {
  currentTab: 'overview',
  leads: [],
  emails: [],
  smtpConfigured: false,
  charts: {
    timeline: null,
    senders: null
  },
  activeTemplateIdx: 0,
  selectedLeadForCompose: null
};

// Senders from maatifarms.com
const SENDER_EMAILS = [
  "chitranjan@maatifarms.com",
  "pankaj@maatifarms.com",
  "manoj@maatifarms.com",
  "shreenidhi@maatifarms.com",
  "aaditya@maatifarms.com",
  "prabhakar@maatifarms.com",
  "diwakar@maatifarms.com",
  "udit@maatifarms.com",
  "daksh@maatifarms.com",
  "nakul@maatifarms.com",
  "arjun@maatifarms.com",
  "yudhisthir@maatifarms.com"
];

// Cold Outreach Templates optimized for B2B deliverability (Spam-Safe)
const TEMPLATE_OUTREACH = [
  {
    name: "Sourcing Inquiry",
    subject: "Sourcing inquiry re: {company}",
    body: `Dear {contact},

I hope this email finds you well.

I am writing to inquire if {company} is currently reviewing new suppliers for handwoven scarves and stoles.

I represent Isha Udhyog. We weave and export certified handloom cashmere, pashmina, and fine wool stoles directly from artisan clusters in India. We assist brands with custom dyeing and private labeling, keeping strict quality checks on fiber micron consistency.

I would be glad to share our digital swatch sheet if this aligns with {company}'s active buying cycles. Are you open to a brief introduction next week?

Sincerely,

{sender_name}
Isha Udhyog
https://www.ishaudhyog.com/

--
Note: If this is not relevant to your role, please let me know and I will update our records.`
  },
  {
    name: "Artisan Wraps",
    subject: "Artisan wraps supply - {company}",
    body: `Hello {contact},

I am reaching out regarding hand-loomed accessories selection for {company}.

At Isha Udhyog, we support traditional Kashmiri weavers to produce traceable, ethically-made pashmina shawls, cashmere stoles, and fine merino stoles. We understand {company} values material purity and ethical traceability, which matches our GOTS-compliant weaving standards.

Would you be interested in receiving a small fabric sample pack to inspect the hand and finish of our weaves?

Warm regards,

{sender_name}
Isha Udhyog
https://www.ishaudhyog.com/

--
Note: To unsubscribe from future communications, please reply 'stop'.`
  },
  {
    name: "Procurement",
    subject: "Textile procurement: {company}",
    body: `Dear Purchasing Team,

I am checking if {company} is currently looking for direct-to-loom suppliers of cashmere and fine wool textiles.

Isha Udhyog works directly with weaving looms in northern India. We supply pure cashmere and silk-blend shawls, stoles, and accessories. Working directly with artisan groups allows us to offer transparent pricing and reliable container load cycles.

If you have active sourcing specifications, please share them and we will prepare a production quotation for your team.

Best regards,

{sender_name}
Isha Udhyog
https://www.ishaudhyog.com/

--
Note: If you'd prefer not to hear from us, please reply with 'stop'.`
  },
  {
    name: "Traceable Weaves",
    subject: "Traceable handloom stoles for {company}",
    body: `Dear {contact},

I hope your week is going well.

I wanted to share details about how Isha Udhyog supports traditional hand-weaving artisan families, offering fully traceable, hand-loomed stoles.

We provide certified pure cashmere and wool accessories with full trace-back to our loom clusters, using Azo-free eco dyes. We would love to learn if {company} has interest in direct-from-artisan partnerships.

Let me know if you would like me to ship a physical swatch sheet to your procurement office for review.

Best regards,

{sender_name}
Isha Udhyog
https://www.ishaudhyog.com/

--
Note: Please let us know if you wish to be removed from future outreach.`
  }
];

// Document Loaded Init
document.addEventListener('DOMContentLoaded', () => {
  initApp();
});

// Setup tab bindings, forms, toggles and fetch initial datasets
function initApp() {
  // Tab Routing
  const navItems = document.querySelectorAll('.nav-item');
  const tabPanes = document.querySelectorAll('.tab-pane');
  const tabTitles = {
    overview: { title: "Dashboard Overview", sub: "Telemetry of pashmina B2B emails sent" },
    leads: { title: "Leads Database", sub: "Explore target global Pashmina & Woolen importers" },
    logs: { title: "Sent Email Logs", sub: "Complete history of cold outreach emails" },
    compose: { title: "Send Email", sub: "Compose and dispatch individual pitches to global leads" },
    report: { title: "Report & SMTP Config", sub: "Compile B2B performance analytics & configure credentials" }
  };

  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const tabId = item.getAttribute('data-tab');
      
      // Update UI active states
      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');
      
      tabPanes.forEach(pane => {
        pane.classList.remove('active');
        if (pane.id === `tab-${tabId}`) {
          pane.classList.add('active');
        }
      });

      // Update Title Headers
      document.getElementById('currentTabTitle').textContent = tabTitles[tabId].title;
      document.getElementById('currentTabSub').textContent = tabTitles[tabId].sub;

      state.currentTab = tabId;
      onTabChanged(tabId);
    });
  });

  // Dark/Light Mode Theme Toggle
  const themeToggleBtn = document.getElementById('themeToggleBtn');
  const themeToggleText = document.getElementById('themeToggleText');
  themeToggleBtn.addEventListener('click', () => {
    const isLight = document.body.classList.toggle('light-theme');
    document.body.classList.toggle('dark-theme', !isLight);
    themeToggleText.textContent = isLight ? "Dark Mode" : "Light Mode";
    
    // Redraw charts to update colors for gridlines/text in light theme
    destroyCharts();
    loadOverviewData();
  });

  // Event Listeners for Filters & Search
  document.getElementById('leadSearchInput').addEventListener('input', debounce(() => fetchLeads(), 300));
  document.getElementById('leadPriorityFilter').addEventListener('change', () => fetchLeads());
  document.getElementById('leadCountryFilter').addEventListener('change', () => fetchLeads());

  document.getElementById('logSearchInput').addEventListener('input', debounce(() => fetchLogs(), 300));
  document.getElementById('logSenderFilter').addEventListener('change', () => fetchLogs());
  document.getElementById('logStatusFilter').addEventListener('change', () => fetchLogs());

  // Setup Compose autocomplete lead search
  setupComposeLeadAutocomplete();
  
  // SMTP settings shortcut button
  document.getElementById('openSmtpSettingsBtn').addEventListener('click', () => {
    const reportTabLink = document.querySelector('.nav-item[data-tab="report"]');
    if (reportTabLink) reportTabLink.click();
  });

  // Form Submissions
  setupFormSubmissions();
  
  // Modals Listeners
  setupModals();

  // Load initial global data
  fetchSmtpConfig();
  fetchInitialData();
  populateDropdownFilters();
}

function onTabChanged(tabId) {
  if (tabId === 'overview') {
    loadOverviewData();
  } else if (tabId === 'leads') {
    fetchLeads();
  } else if (tabId === 'logs') {
    fetchLogs();
  } else if (tabId === 'compose') {
    initComposeForm();
  }
}

// Fetch basic datasets to boot filters & settings
async function fetchInitialData() {
  try {
    const leadsRes = await fetch('/api/leads');
    const leadsData = await leadsRes.json();
    state.leads = leadsData.leads;
    
    // Country filter populations
    const countries = [...new Set(state.leads.map(l => l.country))].sort();
    const leadCountryFilter = document.getElementById('leadCountryFilter');
    leadCountryFilter.innerHTML = '<option value="All">All Countries</option>';
    countries.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c;
      opt.textContent = c;
      leadCountryFilter.appendChild(opt);
    });

    // Overview initial load
    loadOverviewData();
  } catch (err) {
    showNotification('Error', 'Failed to retrieve initial lead database', 'danger');
  }
}

// Populate Static dropdowns
function populateDropdownFilters() {
  const logSenderFilter = document.getElementById('logSenderFilter');
  logSenderFilter.innerHTML = '<option value="All">All Senders</option>';
  SENDER_EMAILS.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s;
    opt.textContent = s;
    logSenderFilter.appendChild(opt);
  });
}

// Get SMTP configure status
async function fetchSmtpConfig() {
  try {
    const res = await fetch('/api/settings');
    const config = await res.json();
    state.smtpConfigured = config.configured;
    
    const smtpStatusText = document.getElementById('smtpStatusText');
    const sendBtnLabel = document.getElementById('sendBtnLabel');
    
    if (config.configured) {
      smtpStatusText.textContent = "Connected";
      smtpStatusText.className = "text-success";
      sendBtnLabel.textContent = "Send Real Email";
      
      // Populate settings fields
      document.getElementById('smtpHost').value = config.host || '';
      document.getElementById('smtpPort').value = config.port || '';
      document.getElementById('smtpUser').value = config.user || '';
      document.getElementById('smtpSecure').checked = config.secure || false;
    } else {
      smtpStatusText.textContent = "Unconfigured";
      smtpStatusText.className = "text-warning";
      sendBtnLabel.textContent = "Simulate Dispatch";
    }
  } catch (err) {
    console.error('Error fetching SMTP config:', err);
  }
}

// Fetch and load Overview Analytics & Render charts
async function loadOverviewData() {
  try {
    const res = await fetch('/api/analytics');
    const data = await res.json();
    
    // Fill metrics text
    document.getElementById('stat-total-sent').textContent = data.metrics.totalSent;
    document.getElementById('stat-open-rate').textContent = `${data.metrics.openRate}%`;
    document.getElementById('stat-opened-count').textContent = `${data.metrics.opened} / ${data.metrics.delivered} opened`;
    document.getElementById('stat-reply-rate').textContent = `${data.metrics.replyRate}%`;
    document.getElementById('stat-replied-count').textContent = `${data.metrics.replied} / ${data.metrics.opened} replied`;
    document.getElementById('stat-lead-coverage').textContent = `${data.metrics.leadCoverage}%`;
    document.getElementById('stat-leads-emailed').textContent = `${data.metrics.leadsEmailed} / ${data.metrics.totalLeads} buyer leads reached`;

    // Render Timeline Chart
    renderTimelineChart(data.timeline);
    
    // Render Senders Chart
    renderSendersChart(data.senders);

    // Render Country List
    renderCountryDistribution(data.countries);
  } catch (err) {
    showNotification('Error', 'Failed to retrieve analytics data', 'danger');
  }
}

// Chart.js Timeline rendering
function renderTimelineChart(timelineData) {
  const ctx = document.getElementById('timelineChart').getContext('2d');
  
  if (state.charts.timeline) {
    state.charts.timeline.destroy();
  }

  const isDark = !document.body.classList.contains('light-theme');
  const textColor = isDark ? '#94a3b8' : '#64748b';
  const gridColor = isDark ? 'rgba(255, 255, 255, 0.05)' : 'rgba(0, 0, 0, 0.05)';

  const labels = timelineData.map(d => formatDateLabel(d.date));
  const sentData = timelineData.map(d => d.sent);
  const openedData = timelineData.map(d => d.opened);
  const repliedData = timelineData.map(d => d.replied);

  state.charts.timeline = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Sent',
          data: sentData,
          borderColor: '#3b82f6',
          backgroundColor: 'rgba(59, 130, 246, 0.05)',
          tension: 0.3,
          fill: true,
          borderWidth: 2.5
        },
        {
          label: 'Opened',
          data: openedData,
          borderColor: '#0d9488',
          backgroundColor: 'rgba(13, 148, 136, 0.05)',
          tension: 0.3,
          fill: true,
          borderWidth: 2.5
        },
        {
          label: 'Replied',
          data: repliedData,
          borderColor: '#f59e0b',
          backgroundColor: 'rgba(245, 158, 11, 0.05)',
          tension: 0.3,
          fill: true,
          borderWidth: 2.5
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: textColor, font: { family: 'Outfit' } }
        }
      },
      scales: {
        x: {
          grid: { color: gridColor },
          ticks: { color: textColor, font: { family: 'Outfit' } }
        },
        y: {
          grid: { color: gridColor },
          ticks: { color: textColor, font: { family: 'Outfit' }, stepSize: 5 }
        }
      }
    }
  });
}

// Chart.js Senders pie chart
function renderSendersChart(senderData) {
  const ctx = document.getElementById('sendersChart').getContext('2d');
  
  if (state.charts.senders) {
    state.charts.senders.destroy();
  }

  const isDark = !document.body.classList.contains('light-theme');
  const textColor = isDark ? '#94a3b8' : '#64748b';

  // Limit to top 6 senders + group other
  const maxItems = 5;
  let labels = [];
  let counts = [];

  const topSenders = senderData.slice(0, maxItems);
  labels = topSenders.map(s => s.email.split('@')[0]);
  counts = topSenders.map(s => s.count);

  if (senderData.length > maxItems) {
    const remainingCount = senderData.slice(maxItems).reduce((sum, item) => sum + item.count, 0);
    labels.push('others');
    counts.push(remainingCount);
  }

  state.charts.senders = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [{
        data: counts,
        backgroundColor: [
          '#1e3a8a',
          '#0d9488',
          '#f59e0b',
          '#8b5cf6',
          '#3b82f6',
          '#64748b'
        ],
        borderWidth: isDark ? 2 : 1,
        borderColor: isDark ? '#0e1422' : '#ffffff'
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'right',
          labels: { color: textColor, font: { family: 'Outfit' } }
        }
      }
    }
  });
}

function renderCountryDistribution(countryData) {
  const list = document.getElementById('countryDistributionList');
  list.innerHTML = '';
  
  if (countryData.length === 0) {
    list.innerHTML = '<div class="summary-item">No country telemetry yet.</div>';
    return;
  }

  // Display top 5 countries
  countryData.slice(0, 5).forEach(c => {
    const item = document.createElement('div');
    item.className = 'summary-item';
    
    // Country flag or text representation
    item.innerHTML = `
      <span class="summary-item-label">
        <i class="fa-solid fa-earth-americas text-muted"></i>
        ${c.country}
      </span>
      <span class="summary-item-val">${c.count} buyers reached</span>
    `;
    list.appendChild(item);
  });
}

function destroyCharts() {
  if (state.charts.timeline) state.charts.timeline.destroy();
  if (state.charts.senders) state.charts.senders.destroy();
}

// Fetch Leads & render to table
async function fetchLeads() {
  const search = document.getElementById('leadSearchInput').value;
  const priority = document.getElementById('leadPriorityFilter').value;
  const country = document.getElementById('leadCountryFilter').value;

  try {
    const query = new URLSearchParams({ search, priority, country });
    const res = await fetch(`/api/leads?${query.toString()}`);
    const data = await res.json();
    
    const tbody = document.getElementById('leadsTableBody');
    tbody.innerHTML = '';

    data.leads.forEach(lead => {
      const tr = document.createElement('tr');
      
      const badgeClass = lead.priority === 'HOT' ? 'badge-hot' : 'badge-warm';
      const fireIcon = lead.priority === 'HOT' ? '🔥 ' : '☀️ ';
      
      tr.innerHTML = `
        <td>${lead.id}</td>
        <td style="font-weight: bold;">${lead.company}</td>
        <td>${lead.contact || 'Sourcing Team'}</td>
        <td><code>${lead.email}</code></td>
        <td>${lead.country}</td>
        <td style="max-width: 150px; overflow: hidden; text-overflow: ellipsis;">${lead.type || 'Importer'}</td>
        <td><span class="badge ${badgeClass}">${fireIcon}${lead.priority}</span></td>
        <td>
          <button class="action-btn action-btn-primary view-lead-btn" data-id="${lead.id}" title="View Details"><i class="fa-solid fa-eye"></i></button>
          <button class="action-btn action-btn-primary compose-lead-btn" data-email="${lead.email}" title="Compose Outreach"><i class="fa-solid fa-paper-plane"></i></button>
        </td>
      `;

      // Event listener for action buttons
      tr.querySelector('.view-lead-btn').addEventListener('click', () => openLeadModal(lead));
      tr.querySelector('.compose-lead-btn').addEventListener('click', () => {
        quickComposeEmail(lead);
      });

      tbody.appendChild(tr);
    });

    document.getElementById('leadsTableCount').textContent = `Showing ${data.leads.length} of ${data.total} Leads`;

  } catch (err) {
    showNotification('Error', 'Failed to retrieve lead data list', 'danger');
  }
}

// Fetch Sent logs and render to table
async function fetchLogs() {
  const search = document.getElementById('logSearchInput').value;
  const sender = document.getElementById('logSenderFilter').value;
  const status = document.getElementById('logStatusFilter').value;

  try {
    const query = new URLSearchParams({ search, sender, status });
    const res = await fetch(`/api/emails?${query.toString()}`);
    const data = await res.json();
    
    const tbody = document.getElementById('logsTableBody');
    tbody.innerHTML = '';

    data.emails.forEach(email => {
      const tr = document.createElement('tr');
      
      let badgeClass = 'badge-info';
      if (email.status === 'Opened') badgeClass = 'badge-info';
      else if (email.status === 'Replied') badgeClass = 'badge-success';
      else if (email.status === 'Delivered') badgeClass = 'badge-success';
      else if (email.status === 'Bounced') badgeClass = 'badge-danger';
      
      const formattedDate = formatDateTimeString(email.timestamp);

      tr.innerHTML = `
        <td>${formattedDate}</td>
        <td><code>${email.sender}</code></td>
        <td style="font-weight: 500;">
          <div style="font-size: 13.5px;">${email.recipient_name}</div>
          <div style="font-size: 11px; color: var(--text-muted);">${email.recipient_company}</div>
        </td>
        <td style="max-width: 180px; overflow: hidden; text-overflow: ellipsis;" style="font-weight: bold;">
          ${email.subject}
        </td>
        <td><span class="badge ${badgeClass}">${email.status}</span></td>
        <td>
          <button class="action-btn action-btn-primary view-email-btn" data-id="${email.id}"><i class="fa-solid fa-circle-info"></i></button>
        </td>
      `;

      tr.querySelector('.view-email-btn').addEventListener('click', () => openEmailModal(email));

      tbody.appendChild(tr);
    });

    document.getElementById('logsTableCount').textContent = `Showing ${data.emails.length} of ${data.total} Email Logs`;

  } catch (err) {
    showNotification('Error', 'Failed to retrieve email logs list', 'danger');
  }
}

// Autocomplete logic for compose screen
function setupComposeLeadAutocomplete() {
  const searchInput = document.getElementById('composeLeadSearch');
  const resultsBox = document.getElementById('leadSearchResultsBox');
  
  searchInput.addEventListener('input', () => {
    const q = searchInput.value.toLowerCase().trim();
    if (!q) {
      resultsBox.style.display = 'none';
      return;
    }
    
    // Filter local memory of leads
    const filtered = state.leads.filter(l => 
      l.company.toLowerCase().includes(q) ||
      (l.contact && l.contact.toLowerCase().includes(q))
    ).slice(0, 8); // Top 8 results
    
    resultsBox.innerHTML = '';
    
    if (filtered.length === 0) {
      resultsBox.innerHTML = '<div class="lead-search-item text-muted">No leads match query.</div>';
      resultsBox.style.display = 'block';
      return;
    }
    
    filtered.forEach(lead => {
      const item = document.createElement('div');
      item.className = 'lead-search-item';
      
      const fireIcon = lead.priority === 'HOT' ? '🔥' : '☀️';
      
      item.innerHTML = `
        <div>
          <span class="company-title">${lead.company}</span>
          <div style="font-size: 11px; color: var(--text-muted);">${lead.contact || 'Sourcing Team'} (${lead.country})</div>
        </div>
        <span class="lead-priority">${fireIcon} ${lead.priority}</span>
      `;
      
      item.addEventListener('click', () => {
        selectLeadForCompose(lead);
        resultsBox.style.display = 'none';
      });
      
      resultsBox.appendChild(item);
    });
    
    resultsBox.style.display = 'block';
  });

  // Hide autocomplete when clicking outside
  document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !resultsBox.contains(e.target)) {
      resultsBox.style.display = 'none';
    }
  });
}

// Select a lead in Compose screen and auto-fill details
function selectLeadForCompose(lead) {
  state.selectedLeadForCompose = lead;
  
  document.getElementById('composeLeadSearch').value = lead.company;
  document.getElementById('composeRecipientCompany').value = lead.company;
  document.getElementById('composeRecipientEmail').value = lead.email;
  document.getElementById('composeRecipientName').value = lead.contact || 'Merchandise Accessories Buyer';
  
  // Populate body and subject matching active template
  updateComposeTemplateBody();
}

function updateComposeTemplateBody() {
  const lead = state.selectedLeadForCompose;
  const senderEmail = document.getElementById('composeSender').value;
  const senderName = senderEmail.split('@')[0].toUpperCase();
  
  if (!lead) return;
  
  const tmpl = TEMPLATE_OUTREACH[state.activeTemplateIdx];
  const formattedBody = tmpl.body
    .replace(/{contact}/g, lead.contact || 'Purchasing Team')
    .replace(/{company}/g, lead.company)
    .replace(/{sender_name}/g, senderName.charAt(0) + senderName.slice(1).toLowerCase());
    
  document.getElementById('composeBody').value = formattedBody;
  
  // Set subject line dynamically using template's format (with the company name) for high B2B deliverability
  document.getElementById('composeSubject').value = tmpl.subject.replace(/{company}/g, lead.company);
}

// Handle transition into composer from a lead row
function quickComposeEmail(lead) {
  // Jump to compose tab
  const composeTabLink = document.querySelector('.nav-item[data-tab="compose"]');
  if (composeTabLink) {
    composeTabLink.click();
    selectLeadForCompose(lead);
  }
}

// Initialize template selectors & populate sender list on Compose screen
function initComposeForm() {
  // Populate Senders
  const senderSelect = document.getElementById('composeSender');
  senderSelect.innerHTML = '';
  SENDER_EMAILS.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s;
    opt.textContent = s;
    senderSelect.appendChild(opt);
  });
  
  // Listen to sender select changes to re-evaluate body signature
  senderSelect.addEventListener('change', () => {
    if (state.selectedLeadForCompose) {
      updateComposeTemplateBody();
    }
  });

  // Populate templates chips
  const chipsList = document.getElementById('templateSelectorsList');
  chipsList.innerHTML = '';
  TEMPLATE_OUTREACH.forEach((t, index) => {
    const chip = document.createElement('div');
    chip.className = `template-chip ${index === state.activeTemplateIdx ? 'active' : ''}`;
    chip.textContent = t.name;
    
    chip.addEventListener('click', () => {
      // Toggle active states
      document.querySelectorAll('.template-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      
      state.activeTemplateIdx = index;
      if (state.selectedLeadForCompose) {
        updateComposeTemplateBody();
      }
    });
    
    chipsList.appendChild(chip);
  });

  // Reset/Clear compose details if nothing is loaded
  if (!state.selectedLeadForCompose) {
    resetComposeForm();
  }
}

function resetComposeForm() {
  state.selectedLeadForCompose = null;
  document.getElementById('composeLeadSearch').value = '';
  document.getElementById('composeRecipientCompany').value = '';
  document.getElementById('composeRecipientEmail').value = '';
  document.getElementById('composeRecipientName').value = '';
  document.getElementById('composeSubject').value = '';
  document.getElementById('composeBody').value = '';
}

// Form submissions bindings
function setupFormSubmissions() {
  // Compose Email Form Submit
  const composeEmailForm = document.getElementById('composeEmailForm');
  composeEmailForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const payload = {
      sender: document.getElementById('composeSender').value,
      recipient: document.getElementById('composeRecipientEmail').value,
      recipient_name: document.getElementById('composeRecipientName').value,
      recipient_company: document.getElementById('composeRecipientCompany').value,
      subject: document.getElementById('composeSubject').value,
      body: document.getElementById('composeBody').value,
      category: state.selectedLeadForCompose ? state.selectedLeadForCompose.products : 'Pashmina Outreach'
    };

    const submitBtn = document.getElementById('sendEmailSubmitBtn');
    submitBtn.disabled = true;
    
    try {
      const res = await fetch('/api/send-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      
      if (data.success) {
        showNotification('Success', data.message, 'success');
        resetComposeForm();
        // Shift to logs tab to view sent email
        setTimeout(() => {
          document.querySelector('.nav-item[data-tab="logs"]').click();
        }, 1000);
      } else {
        if (data.error) {
          showNotification('Warning', `${data.message} (${data.error})`, 'warning');
        } else {
          showNotification('Error', 'Failed to dispatch email.', 'danger');
        }
      }
    } catch (err) {
      showNotification('Error', 'Network request failed.', 'danger');
    } finally {
      submitBtn.disabled = false;
    }
  });

  document.getElementById('resetComposeFormBtn').addEventListener('click', resetComposeForm);

  // SMTP Settings Form Submit
  const smtpForm = document.getElementById('smtpSettingsForm');
  smtpForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const payload = {
      host: document.getElementById('smtpHost').value,
      port: document.getElementById('smtpPort').value,
      user: document.getElementById('smtpUser').value,
      pass: document.getElementById('smtpPass').value,
      secure: document.getElementById('smtpSecure').checked
    };

    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      
      if (data.success) {
        showNotification('Settings Saved', data.message, 'success');
        fetchSmtpConfig(); // Reload header status
      } else {
        showNotification('Error', data.error || 'Failed to save SMTP config', 'danger');
      }
    } catch (err) {
      showNotification('Error', 'Network request failed', 'danger');
    }
  });

  // Compile & Send Report Form Submit
  const sendReportForm = document.getElementById('sendReportForm');
  sendReportForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const recipient = document.getElementById('reportRecipient').value;
    const submitBtn = sendReportForm.querySelector('button[type="submit"]');
    submitBtn.disabled = true;
    
    try {
      const res = await fetch('/api/send-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reportRecipient: recipient })
      });
      const data = await res.json();
      
      if (res.status === 200 && data.success) {
        showNotification('Report Dispatched', data.message, 'success');
        document.getElementById('reportSimulationBox').style.display = 'none';
      } else {
        // Fallback simulated preview
        showNotification('Simulation Generated', data.message || 'SMTP unconfigured. Displaying report preview.', 'warning');
        if (data.reportHtml) {
          const simBox = document.getElementById('reportSimulationBox');
          const simBody = document.getElementById('simulationBody');
          
          simBody.innerHTML = data.reportHtml;
          simBox.style.display = 'flex';
          
          // Scroll down to preview box
          simBox.scrollIntoView({ behavior: 'smooth' });
        }
      }
    } catch (err) {
      showNotification('Error', 'Failed to dispatch report compiler.', 'danger');
    } finally {
      submitBtn.disabled = false;
    }
  });

  document.getElementById('closeSimulationBtn').addEventListener('click', () => {
    document.getElementById('reportSimulationBox').style.display = 'none';
  });
}

// Modals display bindings
function setupModals() {
  const emailModal = document.getElementById('emailModal');
  const leadModal = document.getElementById('leadModal');

  const closeEmailBtn = document.getElementById('closeEmailModalBtn');
  const closeLeadBtn = document.getElementById('closeLeadModalBtn');

  closeEmailBtn.addEventListener('click', () => emailModal.classList.remove('active'));
  closeLeadBtn.addEventListener('click', () => leadModal.classList.remove('active'));

  // Close modals on overlay clicks
  window.addEventListener('click', (e) => {
    if (e.target === emailModal) emailModal.classList.remove('active');
    if (e.target === leadModal) leadModal.classList.remove('active');
  });

  // Action button inside Lead Modal
  document.getElementById('leadModalComposeBtn').addEventListener('click', () => {
    const leadId = document.getElementById('leadModalComposeBtn').getAttribute('data-lead-id');
    const lead = state.leads.find(l => l.id == leadId);
    if (lead) {
      leadModal.classList.remove('active');
      quickComposeEmail(lead);
    }
  });
}

function openEmailModal(email) {
  document.getElementById('modalSubject').textContent = email.subject;
  document.getElementById('modalFrom').textContent = email.sender;
  document.getElementById('modalTo').textContent = email.recipient;
  document.getElementById('modalCompany').textContent = email.recipient_company;
  document.getElementById('modalTime').textContent = formatDateTimeString(email.timestamp);
  
  const modalStatus = document.getElementById('modalStatus');
  modalStatus.textContent = email.status;
  
  let badgeClass = 'badge-info';
  if (email.status === 'Opened') badgeClass = 'badge-info';
  else if (email.status === 'Replied') badgeClass = 'badge-success';
  else if (email.status === 'Delivered') badgeClass = 'badge-success';
  else if (email.status === 'Bounced') badgeClass = 'badge-danger';
  modalStatus.className = `badge ${badgeClass}`;

  document.getElementById('modalBody').textContent = email.body;

  document.getElementById('emailModal').classList.add('active');
}

function openLeadModal(lead) {
  document.getElementById('leadModalCompany').textContent = lead.company;
  document.getElementById('leadModalContact').textContent = lead.contact || 'Merchandise Buyer / Sourcing Division';
  document.getElementById('leadModalEmail').textContent = lead.email;
  document.getElementById('leadModalPhone').textContent = lead.phone || 'Not Available';
  
  const webLink = document.getElementById('leadModalWebsite');
  if (lead.website) {
    webLink.innerHTML = `<a href="${lead.website}" target="_blank" class="text-teal">${lead.website} <i class="fa-solid fa-external-link" style="font-size: 10px;"></i></a>`;
  } else {
    webLink.textContent = 'Not Available';
  }

  document.getElementById('leadModalLocation').textContent = `${lead.city ? lead.city + ', ' : ''}${lead.country}`;
  document.getElementById('leadModalType').textContent = lead.type || 'Importer / Retailer';
  document.getElementById('leadModalProducts').textContent = lead.products || 'Pashmina, Cashmere & Wool products';
  
  const leadModalPriority = document.getElementById('leadModalPriority');
  leadModalPriority.textContent = lead.priority;
  leadModalPriority.className = `badge ${lead.priority === 'HOT' ? 'badge-hot' : 'badge-warm'}`;

  document.getElementById('leadModalNotes').textContent = lead.notes || 'No buying intelligence logs saved yet.';
  
  // Bind quick compose in modal
  document.getElementById('leadModalComposeBtn').setAttribute('data-lead-id', lead.id);

  document.getElementById('leadModal').classList.add('active');
}

// Alert Notification Utility
function showNotification(title, message, type = 'success') {
  const container = document.getElementById('notificationContainer');
  const banner = document.createElement('div');
  banner.className = `notification-banner animate-fade-in`;
  
  // Border border highlight
  banner.style.borderLeft = `4px solid var(--color-${type === 'success' ? 'green' : type === 'warning' ? 'orange' : 'red'})`;

  let icon = 'fa-circle-check text-success';
  if (type === 'warning') icon = 'fa-triangle-exclamation text-warning';
  else if (type === 'danger') icon = 'fa-circle-xmark text-red';

  banner.innerHTML = `
    <i class="fa-solid ${icon}"></i>
    <div class="notification-body">
      <h4>${title}</h4>
      <p>${message}</p>
    </div>
  `;

  container.appendChild(banner);

  // Auto remove after 4 seconds
  setTimeout(() => {
    banner.classList.add('dismissing');
    setTimeout(() => {
      banner.remove();
    }, 300);
  }, 4000);
}

// Formatter Helpers
function formatDateTimeString(dateStr) {
  // Input: "2026-07-01T09:12:00"
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    
    return d.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  } catch (err) {
    return dateStr;
  }
}

function formatDateLabel(dateStr) {
  // Input: "2026-07-01"
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  } catch (err) {
    return dateStr;
  }
}

function debounce(func, wait) {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
}
