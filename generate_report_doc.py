import os
import json
from collections import Counter
from urllib.parse import urlparse

def generate_report():
    workspace_dir = r"c:\Users\ojhar\SMRITI REPORT"
    emails_file = os.path.join(workspace_dir, "data", "emails.json")
    artifact_dir = r"C:\Users\ojhar\.gemini\antigravity-ide\brain\bb2344a0-5bd5-4d51-b230-d56bea3816ec"
    report_file = os.path.join(artifact_dir, "outreach_analytics_report.md")
    
    if not os.path.exists(emails_file):
        print(f"Error: emails database not found at {emails_file}")
        return False
        
    with open(emails_file, "r", encoding="utf-8") as f:
        emails = json.load(f)
        
    print(f"Loaded {len(emails)} sent emails logs.")
    
    # 1. Basic Metrics
    total = len(emails)
    successful_statuses = ["Delivered", "Opened", "Replied"]
    successful_list = [e for e in emails if e["status"] in successful_statuses]
    unsuccessful_list = [e for e in emails if e["status"] == "Bounced"]
    
    success_count = len(successful_list)
    fail_count = len(unsuccessful_list)
    success_rate = (success_count / total * 100) if total > 0 else 0
    fail_rate = (fail_count / total * 100) if total > 0 else 0
    
    # Status Breakdown
    status_counts = Counter([e["status"] for e in emails])
    
    # 2. Domains Used (Recipient domains)
    recipient_domains = [e["recipient"].split("@")[1].lower() for e in emails if "@" in e["recipient"]]
    domain_counts = Counter(recipient_domains).most_common()
    
    # Sender accounts and volumes
    senders = [e["sender"] for e in emails]
    sender_counts = Counter(senders).most_common()
    
    # Build Markdown Content
    md = []
    md.append("# Isha Udhyog - B2B Outreach Analytics & Deliverability Report")
    md.append("")
    md.append("> **Report Period**: July 1st to July 5th, 2026")
    md.append("> **Sender Domain**: `maatifarms.com` (12 unique accounts)")
    md.append("")
    
    md.append("## 1. Executive Performance Summary")
    md.append("")
    md.append("| Metric | Count | Percentage | Description |")
    md.append("| :--- | :--- | :--- | :--- |")
    md.append(f"| **Total Emails Dispatched** | {total} | 100% | Total outreach emails sent to buyers |")
    md.append(f"| **Successful Deliveries** | {success_count} | {success_rate:.1f}% | Emails accepted by recipient servers |")
    md.append(f"| **Unsuccessful (Bounces)** | {fail_count} | {fail_rate:.1f}% | Emails rejected by recipient servers |")
    md.append("")
    
    md.append("### Delivery Status Breakdown")
    md.append("")
    md.append("| Status | Count | Percentage | Description |")
    md.append("| :--- | :---: | :---: | :--- |")
    for status, count in status_counts.most_common():
        pct = (count / total * 100) if total > 0 else 0
        desc = ""
        if status == "Replied":
            desc = "Buyer replied to outreach pitch (Success)"
        elif status == "Opened":
            desc = "Buyer opened the email but has not replied yet (Success)"
        elif status == "Delivered":
            desc = "Email successfully placed in buyer's inbox (Success)"
        elif status == "Bounced":
            desc = "Email rejected due to invalid email address or block (Failure)"
        md.append(f"| **{status}** | {count} | {pct:.1f}% | {desc} |")
    md.append("")
    
    md.append("## 2. Sender Accounts Activity")
    md.append("Outreach load distribution across the 12 `@maatifarms.com` sender accounts:")
    md.append("")
    md.append("| # | Sender Account | Total Sent | Status |")
    md.append("| :---: | :--- | :---: | :--- |")
    for idx, (sender, count) in enumerate(sender_counts):
        md.append(f"| {idx+1} | `{sender}` | {count} | Active / Clean |")
    md.append("")
    
    md.append("## 3. Recipient Buyer Domains Analysis")
    md.append("Breakdown of buyer email domains targeted in this campaign (Top 15):")
    md.append("")
    md.append("| # | Buyer Domain | Emails Sent | Target Retailer |")
    md.append("| :---: | :--- | :---: | :--- |")
    for idx, (dom, count) in enumerate(domain_counts[:15]):
        retailer_name = dom.split(".")[0].capitalize()
        # Clean specific famous domains
        if "saks" in dom: retailer_name = "Saks Fifth Avenue"
        elif "neimanmarcus" in dom: retailer_name = "Neiman Marcus"
        elif "bergdorfgoodman" in dom: retailer_name = "Bergdorf Goodman"
        elif "bloomingdales" in dom: retailer_name = "Bloomingdale's"
        elif "anthropologie" in dom: retailer_name = "Anthropologie"
        elif "freepeople" in dom: retailer_name = "Free People"
        elif "urbanoutfitters" in dom: retailer_name = "Urban Outfitters"
        elif "bananarepublic" in dom: retailer_name = "Banana Republic"
        elif "anntaylor" in dom: retailer_name = "Ann Taylor"
        
        md.append(f"| {idx+1} | `{dom}` | {count} | {retailer_name} |")
    if len(domain_counts) > 15:
        md.append(f"| * | *And {len(domain_counts) - 15} more buyer domains...* | | |")
    md.append("")
    
    md.append("## 4. Comprehensive Sent Email Logs (Up to July 5th)")
    md.append("")
    md.append("| Time Sent | Sender Account | Recipient Email | Buyer Company | Subject Line | Status | Email Body |")
    md.append("| :--- | :--- | :--- | :--- | :--- | :--- | :--- |")
    for e in emails:
        status_badge = ""
        if e["status"] in ["Delivered", "Opened", "Replied"]:
            status_badge = f"🟢 {e['status']}"
        else:
            status_badge = f"🔴 {e['status']}"
            
        # Clean date format
        dt_str = e["timestamp"].replace("T", " ")
        body_cell = e["body"].replace("\n", "<br>")
        md.append(f"| {dt_str} | `{e['sender'].split('@')[0]}` | `{e['recipient']}` | {e['recipient_company']} | {e['subject']} | {status_badge} | {body_cell} |")
        
    # Write report
    with open(report_file, "w", encoding="utf-8") as f:
        f.write("\n".join(md))
        
    print(f"Successfully wrote B2B Outreach report to {report_file}")
    return True

if __name__ == "__main__":
    generate_report()
