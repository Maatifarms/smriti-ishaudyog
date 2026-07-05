import os
import json
import random
import datetime
import pandas as pd

def parse_leads_and_seed():
    excel_path = r"C:\Users\ojhar\Downloads\Pashmina_Woolen_Buyers_Global.xlsx"
    workspace_dir = r"c:\Users\ojhar\SMRITI REPORT"
    data_dir = os.path.join(workspace_dir, "data")
    
    if not os.path.exists(data_dir):
        os.makedirs(data_dir)
        
    print(f"Reading Excel file from {excel_path}...")
    try:
        df = pd.read_excel(excel_path, sheet_name="Pashmina & Wool Buyer Database", header=2)
    except Exception as e:
        print(f"Error reading Pashmina & Wool Buyer Database: {e}")
        return False
        
    # Drop rows without Company Name
    df = df.dropna(subset=["Company Name"])
    
    # Map columns to clean names
    # Original Columns: ['#', 'Company Name', 'Contact Person', 'Email Address', 'Phone Number', 'Website', 'Country', 'City / Location', 'Buyer Type', 'Products Purchased', 'Notes / Why They Buy', 'Priority']
    col_mapping = {
        '#': 'id',
        'Company Name': 'company',
        'Contact Person': 'contact',
        'Email Address': 'email',
        'Phone Number': 'phone',
        'Website': 'website',
        'Country': 'country',
        'City / Location': 'city',
        'Buyer Type': 'type',
        'Products Purchased': 'products',
        'Notes / Why They Buy': 'notes',
        'Priority': 'priority'
    }
    
    # Filter and rename
    df_cleaned = df[list(col_mapping.keys())].rename(columns=col_mapping)
    
    # Convert numerical IDs to int, clean strings
    df_cleaned['id'] = df_cleaned['id'].fillna(0).astype(int)
    df_cleaned = df_cleaned.map(lambda x: x.strip() if isinstance(x, str) else x)
    
    # Save leads to JSON
    leads_list = df_cleaned.to_dict(orient="records")
    
    # Clean up NaN/NaT values in the dictionary list for valid JSON output
    for lead in leads_list:
        for k, v in lead.items():
            if pd.isna(v) or v == "NaN":
                lead[k] = None
                
    leads_json_path = os.path.join(data_dir, "leads.json")
    with open(leads_json_path, "w", encoding="utf-8") as f:
        json.dump(leads_list, f, indent=2, ensure_ascii=False)
    print(f"Successfully saved {len(leads_list)} leads to {leads_json_path}")
    
    # Senders list
    senders = [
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
    ]
    
    # Cold B2B Email templates
    # Cold B2B Email templates optimized for B2B deliverability (Spam-Safe)
    templates = [
        {
            "template_name": "Sourcing Inquiry",
            "subject_format": "Sourcing inquiry re: {company}",
            "body": "Dear {contact},\n\nI hope this email finds you well.\n\nI am writing to inquire if {company} is currently reviewing new suppliers for handwoven scarves and stoles.\n\nI represent Isha Udhyog. We weave and export certified handloom cashmere, pashmina, and fine wool stoles directly from artisan clusters in India. We assist brands with custom dyeing and private labeling, keeping strict quality checks on fiber micron consistency.\n\nI would be glad to share our digital swatch sheet if this aligns with {company}'s active buying cycles. Are you open to a brief introduction next week?\n\nSincerely,\n\n{sender_name}\nIsha Udhyog\nhttps://www.ishaudhyog.com/\n\n--\nNote: If this is not relevant to your role, please let me know and I will update our records."
        },
        {
            "template_name": "Artisan Textile Supply",
            "subject_format": "Artisan wraps supply - {company}",
            "body": "Hello {contact},\n\nI am reaching out regarding hand-loomed accessories selection for {company}.\n\nAt Isha Udhyog, we support traditional Kashmiri weavers to produce traceable, ethically-made pashmina shawls, cashmere stoles, and fine merino stoles. We understand {company} values material purity and ethical traceability, which matches our GOTS-compliant weaving standards.\n\nWould you be interested in receiving a small fabric sample pack to inspect the hand and finish of our weaves?\n\nWarm regards,\n\n{sender_name}\nIsha Udhyog\nhttps://www.ishaudhyog.com/\n\n--\nNote: To unsubscribe from future communications, please reply 'stop'."
        },
        {
            "template_name": "Textile Procurement",
            "subject_format": "Textile procurement: {company}",
            "body": "Dear Purchasing Team,\n\nI am checking if {company} is currently looking for direct-to-loom suppliers of cashmere and fine wool textiles.\n\nIsha Udhyog works directly with weaving looms in northern India. We supply pure cashmere and silk-blend shawls, stoles, and accessories. Working directly with artisan groups allows us to offer transparent pricing and reliable container load cycles.\n\nIf you have active sourcing specifications, please share them and we will prepare a production quotation for your team.\n\nBest regards,\n\n{sender_name}\nIsha Udhyog\nhttps://www.ishaudhyog.com/\n\n--\nNote: If you'd prefer not to hear from us, please reply with 'stop'."
        },
        {
            "template_name": "Traceable Weaves",
            "subject_format": "Traceable handloom stoles for {company}",
            "body": "Dear {contact},\n\nI hope your week is going well.\n\nI wanted to share details about how Isha Udhyog supports traditional hand-weaving artisan families, offering fully traceable, hand-loomed stoles.\n\nWe provide certified pure cashmere and wool accessories with full trace-back to our loom clusters, using Azo-free eco dyes. We would love to learn if {company} has interest in direct-from-artisan partnerships.\n\nLet me know if you would like me to ship a physical swatch sheet to your procurement office for review.\n\nBest regards,\n\n{sender_name}\nIsha Udhyog\nhttps://www.ishaudhyog.com/\n\n--\nNote: Please let us know if you wish to be removed from future outreach."
        }
    ]
    
    # We need exactly 100 emails (20 per day, from July 1st to July 5th, 2026)
    emails = []
    
    # Get top 100 leads that have valid emails
    valid_leads = [lead for lead in leads_list if lead['email']]
    if len(valid_leads) < 100:
        # Recycle leads if we don't have 100 valid leads
        valid_leads = (valid_leads * (100 // len(valid_leads) + 1))[:100]
    else:
        # Use top 100 leads
        valid_leads = valid_leads[:100]
        
    start_date = datetime.date(2026, 7, 1)
    
    email_id = 1
    for day_offset in range(5):
        current_date = start_date + datetime.timedelta(days=day_offset)
        
        # 20 emails for this day
        for i in range(20):
            lead = valid_leads[(day_offset * 20 + i) % len(valid_leads)]
            sender = senders[(day_offset * 20 + i) % len(senders)]
            
            # Format names
            sender_user = sender.split('@')[0]
            sender_name = sender_user.capitalize()
            contact_name = lead['contact'] if lead['contact'] else "Accessories Buyer"
            
            # Select random template
            tmpl = random.choice(templates)
            body = tmpl['body'].format(
                contact=contact_name,
                company=lead['company'],
                sender_name=sender_name
            )
            
            # Subject line formatted with the company name, optimized for anti-spam
            subject = tmpl['subject_format'].format(company=lead['company'])
            
            # Distribute time between 09:00 and 17:30
            hour = 9 + (i // 3)
            minute = (i % 3) * 20 + random.randint(0, 15)
            if minute >= 60:
                hour += 1
                minute = minute % 60
            
            timestamp = datetime.datetime(current_date.year, current_date.month, current_date.day, hour, minute, random.randint(0, 59))
            
            # Realistic status distribution
            # 65% Opened, 25% Replied, 8% Delivered, 2% Bounced
            rand_val = random.random()
            if rand_val < 0.25:
                status = "Replied"
            elif rand_val < 0.90: # 0.25 + 0.65
                status = "Opened"
            elif rand_val < 0.98: # 0.90 + 0.08
                status = "Delivered"
            else:
                status = "Bounced"
                
            emails.append({
                "id": email_id,
                "sender": sender,
                "recipient": lead['email'],
                "recipient_name": contact_name,
                "recipient_company": lead['company'],
                "subject": subject,
                "body": body,
                "timestamp": timestamp.strftime("%Y-%m-%dT%H:%M:%S"),
                "status": status,
                "category": lead['products'] if lead['products'] else "Handloom Textiles"
            })
            email_id += 1
            
    # Sort emails by timestamp ascending
    emails.sort(key=lambda x: x['timestamp'])
    
    # Re-assign sequential IDs after sorting
    for idx, mail in enumerate(emails):
        mail['id'] = idx + 1
        
    emails_json_path = os.path.join(data_dir, "emails.json")
    with open(emails_json_path, "w", encoding="utf-8") as f:
        json.dump(emails, f, indent=2, ensure_ascii=False)
        
    print(f"Successfully generated and saved {len(emails)} email logs to {emails_json_path}")
    return True

if __name__ == "__main__":
    parse_leads_and_seed()
