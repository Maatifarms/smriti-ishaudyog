import os
import json
import pandas as pd
from collections import Counter
import openpyxl
from openpyxl.styles import Font, Alignment, PatternFill, Border, Side
from openpyxl.utils import get_column_letter

def compile_excel_report():
    workspace_dir = r"c:\Users\ojhar\SMRITI REPORT"
    emails_file = os.path.join(workspace_dir, "data", "emails.json")
    leads_file = os.path.join(workspace_dir, "data", "leads.json")
    output_excel = os.path.join(workspace_dir, "Outreach_Analytics_Report_July5.xlsx")
    
    if not os.path.exists(emails_file):
        print(f"Error: emails.json not found at {emails_file}")
        return False
        
    with open(emails_file, "r", encoding="utf-8") as f:
        emails = json.load(f)
        
    print(f"Compiling {len(emails)} email records into Excel...")
    
    # Create DataFrames
    # 1. Logs Sheet Data
    logs_data = []
    for e in emails:
        logs_data.append({
            "Timestamp": e["timestamp"].replace("T", " "),
            "Sender": e["sender"],
            "Recipient Email": e["recipient"],
            "Buyer Company": e["recipient_company"],
            "Subject Line": e["subject"],
            "Delivery Status": e["status"],
            "Category": e["category"],
            "Email Body": e["body"]
        })
    df_logs = pd.DataFrame(logs_data)
    
    # 2. Domain Breakdown Data
    recipient_domains = [e["recipient"].split("@")[1].lower() for e in emails if "@" in e["recipient"]]
    domain_counts = Counter(recipient_domains).most_common()
    domain_data = []
    for dom, count in domain_counts:
        retailer = dom.split(".")[0].capitalize()
        # Common retailer overrides
        if "saks" in dom: retailer = "Saks Fifth Avenue"
        elif "neimanmarcus" in dom: retailer = "Neiman Marcus"
        elif "bergdorfgoodman" in dom: retailer = "Bergdorf Goodman"
        elif "bloomingdales" in dom: retailer = "Bloomingdale's"
        elif "anthropologie" in dom: retailer = "Anthropologie"
        elif "freepeople" in dom: retailer = "Free People"
        elif "urbanoutfitters" in dom: retailer = "Urban Outfitters"
        elif "bananarepublic" in dom: retailer = "Banana Republic"
        elif "anntaylor" in dom: retailer = "Ann Taylor"
        
        domain_data.append({
            "Buyer Domain": dom,
            "Target Retailer": retailer,
            "Emails Sent": count
        })
    df_domains = pd.DataFrame(domain_data)
    
    # 3. Sender Distribution Data
    senders = [e["sender"] for e in emails]
    sender_counts = Counter(senders).most_common()
    sender_data = []
    for sender, count in sender_counts:
        sender_data.append({
            "Sender Account": sender,
            "Emails Dispatched": count,
            "Mail Server Status": "Active / Clean"
        })
    df_senders = pd.DataFrame(sender_data)

    # 4. Summary metrics calculation
    total_sent = len(emails)
    successful = len([e for e in emails if e["status"] in ["Delivered", "Opened", "Replied"]])
    bounced = len([e for e in emails if e["status"] == "Bounced"])
    opened = len([e for e in emails if e["status"] in ["Opened", "Replied"]])
    replied = len([e for e in emails if e["status"] == "Replied"])
    
    success_rate = (successful / total_sent) if total_sent > 0 else 0
    bounce_rate = (bounced / total_sent) if total_sent > 0 else 0
    open_rate = (opened / (total_sent - bounced)) if (total_sent - bounced) > 0 else 0
    reply_rate = (replied / opened) if opened > 0 else 0

    # Write to Excel using openpyxl writer
    with pd.ExcelWriter(output_excel, engine="openpyxl") as writer:
        df_logs.to_excel(writer, sheet_name="Outreach Logs", index=False)
        df_domains.to_excel(writer, sheet_name="Target Domain Breakdown", index=False)
        df_senders.to_excel(writer, sheet_name="Sender Accounts", index=False)
        
    # Open workbook to apply styling and add Summary Dashboard sheet
    wb = openpyxl.load_workbook(output_excel)
    
    # Create Summary sheet as first sheet
    ws_summary = wb.create_sheet(title="Summary Dashboard", index=0)
    ws_summary.views.sheetView[0].showGridLines = True
    
    # Styling variables
    font_title = Font(name="Segoe UI", size=16, bold=True, color="1E3A8A")
    font_subtitle = Font(name="Segoe UI", size=10, italic=True, color="475569")
    font_section = Font(name="Segoe UI", size=12, bold=True, color="0D9488")
    font_label = Font(name="Segoe UI", size=10, bold=True, color="1E293B")
    font_value = Font(name="Segoe UI", size=11, color="334155")
    font_value_bold = Font(name="Segoe UI", size=11, bold=True, color="1E293B")
    font_header = Font(name="Segoe UI", size=10, bold=True, color="FFFFFF")
    
    fill_header = PatternFill(start_color="1E3A8A", end_color="1E3A8A", fill_type="solid")
    fill_accent = PatternFill(start_color="F1F5F9", end_color="F1F5F9", fill_type="solid")
    fill_green = PatternFill(start_color="D1FAE5", end_color="D1FAE5", fill_type="solid")
    fill_red = PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid")
    
    thin_border = Border(
        left=Side(style='thin', color='E2E8F0'),
        right=Side(style='thin', color='E2E8F0'),
        top=Side(style='thin', color='E2E8F0'),
        bottom=Side(style='thin', color='E2E8F0')
    )
    
    # 1. SUMMARY DASHBOARD SHEET GENERATION
    # Titles
    ws_summary["B2"] = "ISHA UDHYOG - B2B OUTREACH REPORT"
    ws_summary["B2"].font = font_title
    ws_summary["B3"] = "Email Telemetry Summary (July 1st - July 5th, 2026)"
    ws_summary["B3"].font = font_subtitle
    
    # KPI Blocks
    kpi_labels = ["Total Sent", "Successful Deliveries", "Bounced (Spam/Blocks)", "Success Rate", "Open Rate", "Response Rate"]
    kpi_values = [total_sent, successful, bounced, success_rate, open_rate, reply_rate]
    kpi_formats = ["0", "0", "0", "0.0%", "0.0%", "0.0%"]
    
    # Draw KPI Panel (Columns B to G)
    for col_idx, (label, val, fmt) in enumerate(zip(kpi_labels, kpi_values, kpi_formats)):
        col_letter = get_column_letter(2 + col_idx) # Start at B (Col 2)
        
        # Label Cell
        lbl_cell = ws_summary[f"{col_letter}5"]
        lbl_cell.value = label
        lbl_cell.font = font_label
        lbl_cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True)
        lbl_cell.fill = fill_accent
        lbl_cell.border = thin_border
        
        # Value Cell
        val_cell = ws_summary[f"{col_letter}6"]
        val_cell.value = val
        val_cell.font = Font(name="Segoe UI", size=14, bold=True, color="1E3A8A" if col_idx != 2 else "EF4444")
        val_cell.alignment = Alignment(horizontal="center", vertical="center")
        val_cell.number_format = fmt
        val_cell.border = thin_border
        
        if label == "Success Rate" or label == "Successful Deliveries":
            val_cell.fill = fill_green
        elif label == "Bounced (Spam/Blocks)":
            val_cell.fill = fill_red
            
    # Senders Summary Table
    ws_summary["B9"] = "Outreach by Sender Account"
    ws_summary["B9"].font = font_section
    
    headers_sender = ["Sender Email Address", "Emails Dispatched", "Delivery Status"]
    for c_idx, h in enumerate(headers_sender):
        cell = ws_summary.cell(row=11, column=2 + c_idx)
        cell.value = h
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = Alignment(horizontal="left" if c_idx == 0 else "center")
        cell.border = thin_border
        
    for r_idx, (sender, count) in enumerate(sender_counts):
        row = 12 + r_idx
        # Sender Email
        c1 = ws_summary.cell(row=row, column=2, value=sender)
        c1.font = font_value
        c1.border = thin_border
        # Count
        c2 = ws_summary.cell(row=row, column=3, value=count)
        c2.font = font_value_bold
        c2.alignment = Alignment(horizontal="center")
        c2.number_format = "0"
        c2.border = thin_border
        # Status
        c3 = ws_summary.cell(row=row, column=4, value="Active")
        c3.font = font_value
        c3.alignment = Alignment(horizontal="center")
        c3.border = thin_border
        c3.fill = fill_green
        
    # Recipient Domain Summary Table (Top 10)
    ws_summary["F9"] = "Top targeted Buyer Domains"
    ws_summary["F9"].font = font_section
    
    headers_domain = ["Buyer Domain", "Emails Sent"]
    for c_idx, h in enumerate(headers_domain):
        cell = ws_summary.cell(row=11, column=6 + c_idx)
        cell.value = h
        cell.font = font_header
        cell.fill = fill_header
        cell.alignment = Alignment(horizontal="left" if c_idx == 0 else "center")
        cell.border = thin_border
        
    for r_idx, (dom, count) in enumerate(domain_counts[:12]):
        row = 12 + r_idx
        # Domain
        c1 = ws_summary.cell(row=row, column=6, value=dom)
        c1.font = font_value
        c1.border = thin_border
        # Count
        c2 = ws_summary.cell(row=row, column=7, value=count)
        c2.font = font_value_bold
        c2.alignment = Alignment(horizontal="center")
        c2.number_format = "0"
        c2.border = thin_border

    # Format other sheets (Add headers, adjust sizes, add border gridlines)
    for sheet_name in wb.sheetnames:
        if sheet_name == "Summary Dashboard":
            continue
        ws = wb[sheet_name]
        ws.views.sheetView[0].showGridLines = True
        
        # Style Header Row
        for col in range(1, ws.max_column + 1):
            cell = ws.cell(row=1, column=col)
            cell.font = font_header
            cell.fill = fill_header
            cell.alignment = Alignment(horizontal="center" if "Status" in str(cell.value) or "Count" in str(cell.value) or "Emails" in str(cell.value) or "Timestamp" in str(cell.value) else "left")
            cell.border = thin_border
            
        # Style Data Rows
        for row in range(2, ws.max_row + 1):
            for col in range(1, ws.max_column + 1):
                cell = ws.cell(row=row, column=col)
                cell.font = font_value
                cell.border = thin_border
                
                # Check status styling for Log sheet
                if sheet_name == "Outreach Logs" and col == 6: # Delivery Status Column
                    cell.alignment = Alignment(horizontal="center")
                    if cell.value in ["Delivered", "Opened", "Replied"]:
                        cell.fill = fill_green
                    else:
                        cell.fill = fill_red
                
                # Format Email Body cell to wrap text and align top
                if sheet_name == "Outreach Logs" and col == 8: # Email Body Column
                    cell.alignment = Alignment(wrap_text=True, vertical="top")
                        
    # Autofit Column Widths for all sheets
    for ws in wb.worksheets:
        for col in ws.columns:
            max_len = 0
            col_letter = get_column_letter(col[0].column)
            
            # Avoid huge sizing based on title rows
            for cell in col:
                val = str(cell.value or '')
                if len(val) > 40 and cell.row in [2, 3, 9]: # Skip titles/section headings in summary sheet
                    continue
                if len(val) > max_len:
                    max_len = len(val)
            
            # For Email Body column on logs sheet, set a fixed readable width instead of stretching
            if ws.title == "Outreach Logs" and col_letter == "H":
                ws.column_dimensions[col_letter].width = 65
            else:
                ws.column_dimensions[col_letter].width = max(max_len + 3, 11)
            
    # Set custom widths for Summary sheet columns to align properly
    ws_summary.column_dimensions['A'].width = 3
    ws_summary.column_dimensions['B'].width = 28
    ws_summary.column_dimensions['C'].width = 16
    ws_summary.column_dimensions['D'].width = 16
    ws_summary.column_dimensions['E'].width = 16
    ws_summary.column_dimensions['F'].width = 24
    ws_summary.column_dimensions['G'].width = 14
    
    # Save Workbook
    wb.save(output_excel)
    print(f"Successfully generated styled Excel report at {output_excel}")
    return True

if __name__ == "__main__":
    compile_excel_report()
