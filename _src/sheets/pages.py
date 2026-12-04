"""Build Northcut spreadsheet template pages. python3 pages.py REPO_DIR"""
import sys, os, json, shutil, subprocess, html
REPO = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__))
BASE = "https://adityacol.github.io/clipmath/"
head_src = open(os.path.join(REPO, "launch-video-playbook/index.html")).read()
CSS = head_src[head_src.index("<style>"):head_src.index("</style>") + 8]
CSS = CSS.replace("</style>", """.shot{width:100%;height:auto;border:1px solid var(--line);border-radius:12px;margin:10px 0;background:#fff}
.btns{display:flex;flex-wrap:wrap;gap:10px;margin:14px 0}.btn{display:inline-block;padding:12px 18px;border-radius:10px;font-weight:700;text-decoration:none}
.btn.pri{background:var(--acc);color:#fff}.btn.out{border:1px solid var(--line);color:var(--ink)}
.cmp td:nth-child(2),.cmp td:nth-child(3),.cmp th:nth-child(2),.cmp th:nth-child(3){text-align:center}.small{font-size:14px;color:var(--mute)}
</style>""")
FAV = '<link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><rect width=%22100%22 height=%22100%22 rx=%2220%22 fill=%22%23e8572a%22/><text x=%2250%22 y=%2268%22 font-size=%2256%22 text-anchor=%22middle%22 fill=%22white%22 font-family=%22Arial%22 font-weight=%22bold%22>C</text></svg>">'
KIT = "https://launchmotion.gumroad.com/l/smallbizsheets"; BUD = "https://launchmotion.gumroad.com/l/budget2027"

def page(slug, title, desc, h1, body, faq, img):
    url = BASE + slug + "/"
    ld = [{"@context": "https://schema.org", "@type": "Article", "headline": h1, "description": desc, "datePublished": "2026-12-04", "dateModified": "2026-12-04", "author": {"@type": "Organization", "name": "Northcut"}},
          {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": BASE}, {"@type": "ListItem", "position": 2, "name": "Spreadsheet templates", "item": BASE + "spreadsheet-templates/"}] + ([{"@type": "ListItem", "position": 3, "name": h1, "item": url}] if slug != "spreadsheet-templates" else [])}]
    if faq: ld.append({"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]})
    faq_html = "".join(f"<details><summary>{html.escape(q)}</summary><p>{html.escape(a)}</p></details>" for q, a in faq)
    up = "../" 
    crumbs = f'<a href="{up}">Home</a> › ' + (f'<a href="{up}spreadsheet-templates/">Spreadsheet templates</a> › ' if slug != "spreadsheet-templates" else "") + html.escape(h1.split(":")[0])
    out = f"""<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{html.escape(title)}</title><meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{url}"><meta name="robots" content="index,follow"><meta name="google-site-verification" content="5Rrgk1FXsKtMBaziN7wGIIT_TaT6aooLo5CkNRYBJQ0">
<meta property="og:title" content="{html.escape(title)}"><meta property="og:description" content="{html.escape(desc)}">
<meta property="og:type" content="website"><meta property="og:url" content="{url}"><meta name="twitter:card" content="summary_large_image"><meta property="og:image" content="{BASE}spreadsheet-templates/img/{img}">
{FAV}
{CSS}
{''.join('<script type="application/ld+json">' + json.dumps(x) + '</script>' for x in ld)}</head><body>
<header><div class="wrap bar"><a class="logo" href="{up}">North<span>cut</span></a>
<nav><a href="{up}spreadsheet-templates/">Templates</a><a href="{up}#tools">Tools</a><a href="{up}about/">About</a></nav></div></header>
<main class="wrap"><div class="crumbs">{crumbs}</div>
<h1>{html.escape(h1)}</h1>
{body}
{('<h2>Questions</h2>' + faq_html) if faq else ''}
<h2>More free spreadsheet templates</h2><div class="grid">
<a class="card" href="{up}2027-budget-template/"><h3>2027 Budget Planner</h3><p>Monthly budget vs actual, 50/30/20 check, savings goals and debt payoff.</p></a>
<a class="card" href="{up}small-business-bookkeeping-spreadsheet/"><h3>Small Business Bookkeeping</h3><p>Income, expenses, monthly profit and loss, tax set-aside and invoices.</p></a>
<a class="card" href="{up}inventory-spreadsheet-template/"><h3>Inventory &amp; Sales Tracker</h3><p>Stock levels, reorder alerts, sales by channel and profit per product.</p></a>
</div></main>
<footer><div class="wrap" style="padding:20px 16px">Northcut · <a href="{up}privacy/">Privacy</a> · <a href="{up}terms/">Terms</a> · Templates are for record keeping, not tax or financial advice.</div></footer>
</body></html>"""
    d = os.path.join(REPO, slug); os.makedirs(d, exist_ok=True)
    open(os.path.join(d, "index.html"), "w").write(out)

GS = """<h2>How to open it in Google Sheets</h2>
<ol><li>Download the file (it's a normal .xlsx, no sign-up).</li><li>Go to <b>drive.google.com</b>, click <b>New → File upload</b> and pick the file.</li>
<li>Double-click it in Drive and choose <b>Open with Google Sheets</b>. Then <b>File → Save as Google Sheets</b> so it stays editable.</li></ol>
<p>In Excel (Windows or Mac, 2019 or newer, or Microsoft 365) just open the file. It also opens in LibreOffice and Numbers, though dropdowns and charts look a little different there.</p>"""

def cmp(rows):
    r = "".join(f"<tr><td>{a}</td><td>{'✓' if f else '–'}</td><td>✓</td></tr>" for a, f in rows)
    return f'<table class="cmp"><tr><th>What you get</th><th>Free</th><th>Full</th></tr>{r}</table>'

# ---- budget
page("2027-budget-template", "Free 2027 Budget Template for Google Sheets and Excel | Northcut",
     "Download a free 2027 monthly budget template for Google Sheets and Excel: budget vs actual by category, savings rate and a 50/30/20 check. Full version adds a yearly dashboard, savings goals and debt payoff.",
     "Free 2027 Budget Template (Google Sheets and Excel)",
     f"""<p class="lead">A monthly budget spreadsheet that does the maths for you. Set your budget once, log what you spend, and pick a month to see where the money went. Works in Google Sheets and Excel.</p>
<div class="btns"><a class="btn pri" href="files/2027-Budget-Planner-FREE.xlsx" download>Download the free template (.xlsx)</a><a class="btn out" href="{BUD}">Get the full planner, $9</a></div>
<img class="shot" src="../spreadsheet-templates/img/budget-monthly.jpg" alt="2027 budget template monthly view showing budget vs actual by category" width="1400" height="900" loading="eager">
<h2>What's inside</h2>
<ul><li><b>Setup:</b> 19 ready categories (rent, groceries, eating out, subscriptions, savings, debt...) grouped into Needs, Wants, Savings and Debt. Rename or add your own. It shows how much income is still "left to assign".</li>
<li><b>Transactions:</b> one row per spend or pay cheque. Pick the category from a dropdown; the month and group fill in by themselves. Room for 1,000 rows.</li>
<li><b>Monthly view:</b> choose a month and see budget, actual, what's left and % used for each category, with overspending in red. Up top: income, spent, saved, left over and your savings rate.</li>
<li><b>50/30/20 check:</b> how your month compares to the 50% needs, 30% wants, 20% savings guide.</li></ul>
<h2>Free vs full version</h2>
{cmp([("Setup, transactions and monthly budget vs actual", True), ("Savings rate and 50/30/20 check", True), ("Year at a glance: every category for all 12 months", False), ("Income vs spending chart", False), ("Savings goals with progress bars and a 'reach by' date", False), ("Debt payoff: months to debt-free, total interest, avalanche or snowball", False), ("Bonus: bookkeeping, inventory, freelancer and content calendar sheets (in the $19 kit)", False)])}
<p class="small">The full planner is a one-time $9 download, no subscription. Or get <a href="{KIT}">all five Tidy Sheets templates for $19</a>.</p>
<img class="shot" src="../spreadsheet-templates/img/budget-year.jpg" alt="2027 budget spreadsheet yearly overview with income vs spending chart" width="1400" height="1080" loading="lazy">
<img class="shot" src="../spreadsheet-templates/img/budget-debt.jpg" alt="Debt payoff calculator sheet showing months to pay off and total interest" width="1400" height="700" loading="lazy">
<h2>How to budget with it in 15 minutes a week</h2>
<ol><li>On the Setup tab, type your monthly take-home pay and a budget for each category until "left to assign" is zero.</li>
<li>Once a week, open your banking app and add the week's spending to Transactions. Ten rows takes about five minutes.</li>
<li>Check the Monthly tab. Anything red is over budget: move money from a category with some left, or cut back for the rest of the month.</li>
<li>At month end, look at your savings rate. Even 10% is a good start; 20% is the classic target.</li></ol>
{GS}""",
     [("Is the 2027 budget template really free?", "Yes. The free version (setup, transactions and the monthly budget vs actual view) is a normal .xlsx download with no sign-up. The full version with the yearly dashboard, savings goals and debt payoff is a one-time $9."),
      ("Does it work in Google Sheets?", "Yes. Upload it to Google Drive and open it with Google Sheets. The formulas, dropdowns and colours keep working."),
      ("What is the 50/30/20 rule?", "A simple guide for splitting take-home pay: about 50% on needs like rent and groceries, 30% on wants, and 20% on savings and paying off debt. The template shows your actual split each month."),
      ("Can I change the categories and currency?", "Yes. Rename, add or delete categories on the Setup tab (up to 30). Amounts are plain numbers, so it works in any currency.")],
     "budget-monthly.jpg")

page("small-business-bookkeeping-spreadsheet", "Free Small Business Bookkeeping Spreadsheet (2027) for Google Sheets and Excel | Northcut",
     "A free bookkeeping spreadsheet for freelancers and small businesses: income and expense log, monthly profit and loss by category and tax set-aside. Full version adds a dashboard, invoice tracker and mileage log.",
     "Free Small Business Bookkeeping Spreadsheet (2027)",
     f"""<p class="lead">Simple bookkeeping for freelancers, side hustles and small shops. Log money in and money out; the profit and loss statement and the tax you should set aside fill themselves in.</p>
<div class="btns"><a class="btn pri" href="files/Small-Business-Bookkeeping-2027-FREE.xlsx" download>Download the free spreadsheet (.xlsx)</a><a class="btn out" href="{KIT}">Get the full kit, $19</a></div>
<img class="shot" src="../spreadsheet-templates/img/books-dashboard.jpg" alt="Small business bookkeeping dashboard with income, expenses, profit and tax set-aside" width="1400" height="1080" loading="eager">
<h2>What's inside</h2>
<ul><li><b>Settings:</b> business name, % to set aside for tax, mileage rate, payment terms, and your own income and expense categories (14 common ones included).</li>
<li><b>Income and Expenses logs:</b> date, client or vendor, category dropdown, amount, how it was paid, invoice number, and a "receipt kept?" flag that turns red when you're missing one.</li>
<li><b>Profit &amp; Loss:</b> every category for every month of 2027, totals, net profit, profit margin and how much to set aside for tax. Hand it to your accountant at year end.</li></ul>
<h2>Free vs full version</h2>
{cmp([("Income and expense logs (1,000 rows each)", True), ("Monthly profit and loss by category", True), ("Tax set-aside and profit margin", True), ("Dashboard with monthly chart and biggest costs", False), ("Invoice tracker: due dates, overdue alerts, days late", False), ("Mileage log with automatic deduction", False), ("Inventory tracker, budget planner, freelancer tracker and 2027 content calendar", False)])}
<p class="small">The full Small Business Spreadsheet Kit is a one-time $19 for all five templates.</p>
<img class="shot" src="../spreadsheet-templates/img/books-pl.jpg" alt="Monthly profit and loss statement spreadsheet by category" width="1400" height="1000" loading="lazy">
<h2>A 10-minute weekly routine</h2>
<ol><li>Every Friday, add the week's payments in and purchases out. Pick a category for each.</li><li>Save the receipt (a photo in a Drive folder is fine) and mark "Y".</li>
<li>Move the "set aside for tax" amount into a separate savings account each month so tax time isn't a shock.</li></ol>
{GS}""",
     [("Is this good enough instead of accounting software?", "For a freelancer or a small business with a few dozen transactions a month, a spreadsheet is often enough. Once you have employees, inventory accounting or VAT/GST returns to file, accounting software or a bookkeeper is worth it."),
      ("How much should I set aside for tax?", "It depends on your country and income. Many freelancers set aside 25-30% of profit. Change the percentage on the Settings tab. This template is not tax advice."),
      ("Does it work in Google Sheets?", "Yes. Upload the .xlsx to Google Drive and open it with Google Sheets.")],
     "books-dashboard.jpg")

page("inventory-spreadsheet-template", "Free Inventory Spreadsheet Template with Sales Tracker (Google Sheets, Excel) | Northcut",
     "Free inventory and sales tracking spreadsheet for small online shops: stock on hand, reorder alerts, stock value, sales log with profit per order. Works in Google Sheets and Excel.",
     "Free Inventory Spreadsheet Template with Sales Tracker",
     f"""<p class="lead">Know what's in stock and what's actually making money. Built for small Shopify, Etsy, Amazon and market-stall sellers who don't need (or want to pay for) inventory software yet.</p>
<div class="btns"><a class="btn pri" href="files/Inventory-and-Sales-Tracker-FREE.xlsx" download>Download the free template (.xlsx)</a><a class="btn out" href="{KIT}">Get the full kit, $19</a></div>
<img class="shot" src="../spreadsheet-templates/img/inv-products.jpg" alt="Inventory spreadsheet showing stock on hand, stock value and reorder alerts" width="1400" height="600" loading="eager">
<h2>What's inside</h2>
<ul><li><b>Products:</b> SKU, cost, price, opening stock and reorder level. Bought in, sold, on hand, stock value and margin calculate themselves, with a yellow "Reorder" or red "OUT OF STOCK" flag.</li>
<li><b>Purchases:</b> log stock you buy in. Pick the SKU from a dropdown and the product name fills in.</li>
<li><b>Sales:</b> order number, SKU, quantity, discount and channel. Revenue, cost and profit per order are worked out from your product list.</li></ul>
<h2>Free vs full version</h2>
{cmp([("Products with live stock levels and reorder alerts", True), ("Purchases and sales logs (1,000 rows each)", True), ("Profit per order", True), ("Dashboard: revenue, profit, margin, stock value", False), ("Sales by channel with chart, top 5 products by profit", False), ("Monthly revenue, profit and units with chart", False), ("Bookkeeping, budget planner, freelancer tracker and content calendar", False)])}
<img class="shot" src="../spreadsheet-templates/img/inv-dashboard.jpg" alt="Inventory dashboard with sales by channel pie chart and top products by profit" width="1400" height="560" loading="lazy">
{GS}""",
     [("How many products can it track?", "200 products and 1,000 sales and purchase rows. Add more rows by copying the last row down."),
      ("Does it sync with Shopify or Etsy?", "No, it's a spreadsheet. Paste your orders export into the Sales tab weekly, or type sales in as they happen."),
      ("Does it work in Google Sheets?", "Yes. Upload it to Google Drive and open it with Google Sheets.")],
     "inv-products.jpg")

page("spreadsheet-templates", "Free Spreadsheet Templates for 2027: Budget, Bookkeeping, Inventory | Northcut",
     "Free Google Sheets and Excel templates for 2027: a monthly budget planner, small business bookkeeping with profit and loss, and an inventory and sales tracker.",
     "Free Spreadsheet Templates for 2027",
     f"""<p class="lead">Three tidy, formula-driven templates. Each has a free version you can download right now and a full version with dashboards and extra tabs.</p>
<div class="grid">
<a class="card" href="../2027-budget-template/"><img class="shot" src="img/budget-monthly.jpg" alt="" loading="lazy"><h3>2027 Budget Planner</h3><p>Free · full $9</p></a>
<a class="card" href="../small-business-bookkeeping-spreadsheet/"><img class="shot" src="img/books-dashboard.jpg" alt="" loading="lazy"><h3>Small Business Bookkeeping</h3><p>Free · full in the $19 kit</p></a>
<a class="card" href="../inventory-spreadsheet-template/"><img class="shot" src="img/inv-products.jpg" alt="" loading="lazy"><h3>Inventory &amp; Sales Tracker</h3><p>Free · full in the $19 kit</p></a></div>
<div class="promo"><p><b>Small Business Spreadsheet Kit, $19:</b> the full versions of all three, plus a freelancer client and invoice tracker and a 2027 social media content calendar. One-time payment, yours to keep.</p><p><a href="{KIT}">Get the kit →</a></p></div>
{GS}""", [], "budget-monthly.jpg")

# images + files
img = os.path.join(REPO, "spreadsheet-templates/img"); os.makedirs(img, exist_ok=True)
P = os.path.join(HERE, "previews")
for src, dst in [("2027-Budget-Planner--Monthly", "budget-monthly"), ("2027-Budget-Planner--Year-at-a-glance", "budget-year"), ("2027-Budget-Planner--Debt-payoff", "budget-debt"),
                 ("Small-Business-Bookkeeping-2027--Dashboard", "books-dashboard"), ("Small-Business-Bookkeeping-2027--Profit-and-Loss", "books-pl"),
                 ("Inventory-and-Sales-Tracker--Products", "inv-products"), ("Inventory-and-Sales-Tracker--Dashboard", "inv-dashboard")]:
    subprocess.run(["convert", os.path.join(P, src + ".png"), "-trim", "-bordercolor", "white", "-border", "24", "-resize", "1400x>", "-quality", "82", os.path.join(img, dst + ".jpg")], check=True)
for slug, f in [("2027-budget-template", "2027-Budget-Planner-FREE.xlsx"), ("small-business-bookkeeping-spreadsheet", "Small-Business-Bookkeeping-2027-FREE.xlsx"), ("inventory-spreadsheet-template", "Inventory-and-Sales-Tracker-FREE.xlsx")]:
    os.makedirs(os.path.join(REPO, slug, "files"), exist_ok=True); shutil.copy(os.path.join(HERE, "out", f), os.path.join(REPO, slug, "files", f))
print("pages ok")
