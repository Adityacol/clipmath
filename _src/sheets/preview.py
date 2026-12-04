"""Render sheet previews to PNG via LibreOffice: python3 preview.py XLSX_DIR OUT_DIR"""
import sys, os, subprocess, openpyxl, warnings, shutil
warnings.filterwarnings("ignore")
src, out = sys.argv[1], sys.argv[2]; os.makedirs(out, exist_ok=True)
SHOTS = [("2027-Budget-Planner", "Monthly", "A1:K30"), ("2027-Budget-Planner", "Year at a glance", "A1:Q58"), ("2027-Budget-Planner", "Debt payoff", "A1:I19"), ("2027-Budget-Planner", "Savings goals", "A1:I12"),
         ("Small-Business-Bookkeeping-2027", "Dashboard", "A1:L44"), ("Small-Business-Bookkeeping-2027", "Profit & Loss", "A1:N40"), ("Small-Business-Bookkeeping-2027", "Invoices", "A1:I8"),
         ("Inventory-and-Sales-Tracker", "Dashboard", "A1:M24"), ("Inventory-and-Sales-Tracker", "Products", "A1:M12"), ("Inventory-and-Sales-Tracker", "Sales", "A1:L20")]
tmp = os.path.join(out, "_tmp"); os.makedirs(tmp, exist_ok=True)
for book, sheet, area in SHOTS:
    wb = openpyxl.load_workbook(os.path.join(src, book + ".xlsx"))
    ws = wb[sheet]; wb.move_sheet(ws, offset=-wb.index(ws)); wb.active = 0
    for s in wb: s.sheet_view.tabSelected = (s.title == sheet)
    ws.print_area = area; ws.page_setup.orientation = "landscape"; ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 1
    ws.page_margins.left = ws.page_margins.right = ws.page_margins.top = ws.page_margins.bottom = 0.2
    name = f"{book}--{sheet.replace(' ', '-').replace('&', 'and')}"
    p = os.path.join(tmp, name + ".xlsx"); wb.save(p)
    subprocess.run(["soffice", "--headless", "--convert-to", "pdf", "--outdir", tmp, p], capture_output=True)
    subprocess.run(["pdftoppm", "-png", "-r", "160", "-singlefile", os.path.join(tmp, name + ".pdf"), os.path.join(out, name)])
    print(name)
shutil.rmtree(tmp)
