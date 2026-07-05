# Isha Udhyog - B2B Email Outreach Dashboard & Analytics

An interactive, glassmorphic Node.js web application designed for **Isha Udhyog** to manage, simulate, and analyze B2B cold email outreach campaigns targeting global pashmina and luxury woolen product buyers.

---

## 🚀 Key Features

*   **Executive Dashboard Analytics**: Real-time KPI summary metrics (Open rate, response rate, lead coverage, bounce tracking) with interactive visual charts powered by **Chart.js** displaying outreach volume timelines and sender distributions.
*   **Target Leads Database**: Integrates directly with the `Pashmina_Woolen_Buyers_Global.xlsx` lead sheet. Allows searching, filtering, and browsing 215 verified global department stores, boutiques, and wholesalers.
*   **B2B Outreach Composer**: Send personalized pitches utilizing 4 distinct cold-email templates designed to avoid spam filters (focusing on material purity, certifications, and trace-back details).
*   **Dynamic Subject Personalization**: Subject lines are automatically formatted to match the recipient's **Company Name** (e.g. *Sourcing inquiry re: Nordstrom Inc*) to maximize deliverability and open rates.
*   **SMTP Mail Server Settings**: Configure host, port, user, and security protocols dynamically to enable actual email delivery.
*   **HTML Performance Reports**: Compile performance metrics and detailed sent logs into a professionally formatted B2B report and email it to stakeholders.

---

## 🛠️ Technology Stack

*   **Backend**: Node.js, Express, Nodemailer, Dotenv, Cors, Body-Parser
*   **Frontend**: Vanilla HTML5, CSS3 Grid/Flexbox, Javascript (ES6), FontAwesome Icons, Chart.js (CDN)
*   **Database**: File-based local JSON data storage (`data/leads.json` and `data/emails.json`)

---

## 💻 Getting Started

### Prerequisites

*   [Node.js](https://nodejs.org/) (v16.0 or higher recommended)
*   [Python 3.x](https://www.python.org/) (required only to re-run the initial leads extraction script)

### Installation

1.  **Clone the repository** (or download files).
2.  Navigate to the project root directory:
    ```bash
    cd "c:/Users/ojhar/SMRITI REPORT"
    ```
3.  **Install NPM dependencies**:
    ```bash
    npm install
    ```

### Running the Application

1.  **Extract Leads from Excel**:
    If the database is not initialized, run the extraction and seeder script:
    ```bash
    python parse_leads.py
    ```
    This reads the buyer list from `C:/Users/ojhar/Downloads/Pashmina_Woolen_Buyers_Global.xlsx`, structures `leads.json`, and seeds `emails.json` with 100 historical records (July 1st-5th, 20 emails daily).

2.  **Start the Web Server**:
    ```bash
    npm start
    ```
    The server will spin up on **Port 3000**.

3.  **Access the Dashboard**:
    Open your browser and navigate to:
    👉 **[http://localhost:3000](http://localhost:3000)**

---

## 📁 Directory Structure

```
c:/Users/ojhar/SMRITI REPORT/
├── server.js               # Express server configuration & API endpoints
├── parse_leads.py          # Python script to convert buyer spreadsheet into JSON
├── generate_report_doc.py  # Compiles email campaign report to Markdown
├── generate_excel_report.py# Compiles email campaign report to styled Excel (.xlsx)
├── package.json            # Node project configuration and dependencies
├── .env                    # Local environment settings (port, SMTP fallbacks)
├── .gitignore              # Files ignored by git (credentials, node_modules)
├── data/
│   ├── leads.json          # 215 parsed buyer leads
│   └── emails.json         # 100 pre-seeded and simulated email logs
└── public/                 # Client static folder
    ├── index.html          # Beautiful Dashboard layout
    ├── css/
    │   └── style.css       # Premium glassmorphic styling
    └── js/
        └── app.js          # Core frontend state and chart logic
```

---

## 🛡️ Deliverability & Anti-Spam Design

To make sure outreach messages arrive in target inboxes instead of spam folders, the built-in email templates have been redesigned to adhere to global deliverability standards:
1.  **Low-Friction Subjects**: Uses natural B2B subjects like `Sourcing inquiry re: Nordstrom Inc` to prevent keyword triggers.
2.  **No Marketing Buzzwords**: Excludes promotional trigger phrases.
3.  **Opt-Out Signatures**: Every email template automatically appends a polite opt-out message in the footer.
