"""Tidy Sheets: builds 2027 spreadsheet templates (paid + free versions).
python3 build.py OUTDIR   -> writes *.xlsx (works in Excel and Google Sheets via File > Import / open from Drive)
"""
import sys, os, datetime as dt, random
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.formatting.rule import CellIsRule, FormulaRule, DataBarRule
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.chart import BarChart, LineChart, PieChart, Reference
from openpyxl.utils import get_column_letter as L

OUT = sys.argv[1] if len(sys.argv) > 1 else "out"
os.makedirs(OUT, exist_ok=True)
random.seed(7)

INK = "1E2A3A"; ACC = "2E7D5B"; ACC_L = "E3F2EA"; IN_FILL = "FFF8DC"; GREY = "F3F4F6"; RED_L = "FDE2E1"; MUTE = "6B7280"
thin = Side(style="thin", color="D6DAE0"); box = Border(left=thin, right=thin, top=thin, bottom=thin)
MONEY = '#,##0.00;[Red]-#,##0.00'; PCT = '0%'; DATE = 'd mmm yyyy'
MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
N = 1000  # log rows with formulas
BRAND = "Tidy Sheets"

def title(ws, text, sub=None, width_cols=8):
    ws["A1"] = text; ws["A1"].font = Font(bold=True, size=18, color=INK)
    if sub: ws["A2"] = sub; ws["A2"].font = Font(italic=True, color=MUTE)
    ws.sheet_view.showGridLines = False

def header(ws, row, cols, widths=None, col0=1):
    for i, c in enumerate(cols):
        x = ws.cell(row, col0 + i, c)
        x.font = Font(bold=True, color="FFFFFF"); x.fill = PatternFill("solid", fgColor=INK)
        x.alignment = Alignment(horizontal="center", vertical="center", wrap_text=True); x.border = box
    ws.row_dimensions[row].height = 30
    if widths:
        for i, w in enumerate(widths): ws.column_dimensions[L(col0 + i)].width = w

def inp(c):  # yellow input cell
    c.fill = PatternFill("solid", fgColor=IN_FILL); c.border = box

def calc(c, fmt=None, bold=False):
    c.fill = PatternFill("solid", fgColor=GREY); c.border = box
    if fmt: c.number_format = fmt
    if bold: c.font = Font(bold=True)

def kpi(ws, r, c, label, formula, fmt=MONEY):
    a = ws.cell(r, c, label); a.font = Font(size=10, color=MUTE)
    b = ws.cell(r + 1, c, formula); b.font = Font(size=16, bold=True, color=ACC); b.number_format = fmt
    for x in (a, b): x.fill = PatternFill("solid", fgColor=ACC_L); x.alignment = Alignment(horizontal="left", indent=1)

def style_chart(ch, colors=("2E7D5B", "E07A5F")):
    ch.y_axis.scaling.min = 0; ch.x_axis.delete = False; ch.y_axis.delete = False
    ch.y_axis.majorGridlines = ch.y_axis.majorGridlines; ch.y_axis.number_format = '#,##0'
    for s, c in zip(ch.series, colors):
        s.graphicalProperties.solidFill = c; s.graphicalProperties.line.solidFill = c
    return ch

def dv_list(ws, formula, rng):
    d = DataValidation(type="list", formula1=formula, allow_blank=True); ws.add_data_validation(d); d.add(rng)

BUY = {"2027 Budget Planner": "launchmotion.gumroad.com/l/budget2027"}
def guide(wb, name, lines, free=False):
    ws = wb.active; ws.title = "Start here"
    title(ws, name, f"{BRAND} · 2027 edition · works in Google Sheets and Excel")
    ws.column_dimensions["A"].width = 110
    r = 4
    for ln in lines:
        c = ws.cell(r, 1, ln); c.alignment = Alignment(wrap_text=True, vertical="top")
        if ln.startswith("#"): c.value = ln[1:].strip(); c.font = Font(bold=True, size=13, color=ACC)
        r += 1
    r += 1
    ws.cell(r, 1, "Colour key: yellow cells are for typing. Grey cells calculate themselves, so leave them alone.").font = Font(italic=True, color=MUTE)
    ws.cell(r, 1).fill = PatternFill("solid", fgColor=IN_FILL)
    if free:
        r += 2
        c = ws.cell(r, 1, "This is the FREE version. The full version adds the dashboard with charts and the extra tabs listed above. Get it at " + BUY.get(name, "launchmotion.gumroad.com/l/smallbizsheets"))
        c.font = Font(bold=True, color="B42318"); c.alignment = Alignment(wrap_text=True)
    return ws

def log_dates(n, year=2027, months=range(1, 13)):
    out = []
    for _ in range(n):
        m = random.choice(list(months)); d = random.randint(1, 28); out.append(dt.date(year, m, d))
    return sorted(out)

# ------------------------------------------------------------------ BUDGET
def budget(free=False):
    wb = Workbook()
    guide(wb, "2027 Budget Planner", [
        "# How it works (5 minutes to set up)",
        "1. Setup tab: type your monthly take-home income and a budget for each category. Rename or add categories in the yellow cells.",
        "2. Transactions tab: add every spend and every pay cheque as one row: date, what, category (pick from the list), amount.",
        "3. Monthly tab: pick a month at the top. You see budget vs actual for each category, what's left, and your savings rate.",
        "" if free else "4. Year at a glance: every category for all 12 months, with a chart of income vs spending.",
        "" if free else "5. Savings goals: emergency fund, holiday, new laptop. Shows progress and the month you'll hit each goal.",
        "" if free else "6. Debt payoff: enter balances, interest rates and payments. Shows months to debt-free and total interest, avalanche or snowball.",
        "The example rows are made up. Delete them (Transactions rows 2 onward) when you start.",
        "# Google Sheets",
        "Upload the file to Google Drive, then open it with Google Sheets (or File > Import in a blank sheet). Everything keeps working.",
        "# Budget rule used on the Monthly tab",
        "50/30/20: about 50% of income on Needs, 30% on Wants, 20% on Savings and debt. It's a guide, not a rule.",
    ], free)
    st = wb.create_sheet("Setup"); title(st, "Setup", "Your categories and monthly budget")
    header(st, 4, ["Category", "Group", "Monthly budget"], [28, 16, 16])
    cats = [("Salary", "Income", 4200), ("Side income", "Income", 300),
            ("Rent / mortgage", "Needs", 1300), ("Utilities", "Needs", 160), ("Groceries", "Needs", 420), ("Transport", "Needs", 180),
            ("Insurance", "Needs", 120), ("Phone & internet", "Needs", 75), ("Health", "Needs", 60),
            ("Eating out", "Wants", 180), ("Shopping", "Wants", 150), ("Subscriptions", "Wants", 45), ("Fun & hobbies", "Wants", 120),
            ("Gifts", "Wants", 60), ("Travel", "Wants", 150),
            ("Emergency fund", "Savings", 300), ("Investing", "Savings", 250), ("Credit card payment", "Debt", 200), ("Student loan", "Debt", 150)]
    CAT_ROWS = 30
    for i in range(CAT_ROWS):
        r = 5 + i
        for c in range(1, 4): inp(st.cell(r, c))
        st.cell(r, 3).number_format = MONEY
        if i < len(cats):
            for c, v in enumerate(cats[i], 1): st.cell(r, c, v)
    dv_list(st, '"Income,Needs,Wants,Savings,Debt"', f"B5:B{4+CAT_ROWS}")
    CAT = f"Setup!$A$5:$A${4+CAT_ROWS}"; GRP = f"Setup!$B$5:$B${4+CAT_ROWS}"; BUD = f"Setup!$C$5:$C${4+CAT_ROWS}"
    st["E4"] = "Budgeted income"; st["F4"] = f'=SUMIFS({BUD},{GRP},"Income")'
    st["E5"] = "Budgeted outgoings"; st["F5"] = f'=SUMIFS({BUD},{GRP},"<>Income")'
    st["E6"] = "Left to assign"; st["F6"] = "=F4-F5"
    for r in (4, 5, 6): st.cell(r, 5).font = Font(bold=True); calc(st.cell(r, 6), MONEY, True)
    st.column_dimensions["E"].width = 20; st.column_dimensions["F"].width = 14
    st["E8"] = "Aim for 'Left to assign' = 0: every dollar gets a job."; st["E8"].font = Font(italic=True, color=MUTE)

    tx = wb.create_sheet("Transactions"); 
    header(tx, 1, ["Date", "Description", "Category", "Amount", "Group", "Month #"], [13, 30, 22, 13, 11, 9])
    tx.freeze_panes = "A2"
    sample = []
    for m in range(1, 13 if not free else 4):
        sample += [(dt.date(2027, m, 1), "Pay cheque", "Salary", 4200), (dt.date(2027, m, 1), "Rent", "Rent / mortgage", 1300),
                   (dt.date(2027, m, 5), "Electric + water", "Utilities", random.randint(120, 190)), (dt.date(2027, m, 6), "Phone plan", "Phone & internet", 75),
                   (dt.date(2027, m, 15), "Index fund", "Investing", 250), (dt.date(2027, m, 15), "Emergency fund", "Emergency fund", 300),
                   (dt.date(2027, m, 20), "Card payment", "Credit card payment", 200), (dt.date(2027, m, 21), "Loan", "Student loan", 150),
                   (dt.date(2027, m, 9), "Netflix + Spotify", "Subscriptions", 29)]
        for _ in range(4): sample.append((dt.date(2027, m, random.randint(2, 28)), "Supermarket", "Groceries", random.randint(70, 130)))
        for _ in range(3): sample.append((dt.date(2027, m, random.randint(2, 28)), random.choice(["Dinner out", "Coffee", "Takeaway"]), "Eating out", random.randint(12, 75)))
        sample.append((dt.date(2027, m, random.randint(2, 28)), "Fuel / transit", "Transport", random.randint(120, 200)))
        sample.append((dt.date(2027, m, random.randint(2, 28)), "Clothes / home", "Shopping", random.randint(30, 220)))
        if m % 3 == 0: sample.append((dt.date(2027, m, 25), "Freelance job", "Side income", random.randint(200, 600)))
    sample.sort()
    for i in range(N):
        r = 2 + i
        for c in range(1, 5): inp(tx.cell(r, c))
        tx.cell(r, 1).number_format = DATE; tx.cell(r, 4).number_format = MONEY
        if i < len(sample):
            for c, v in enumerate(sample[i], 1): tx.cell(r, c, v)
        tx.cell(r, 5, f'=IF(C{r}="","",IFERROR(INDEX({GRP},MATCH(C{r},{CAT},0)),"?"))'); calc(tx.cell(r, 5))
        tx.cell(r, 6, f'=IF(A{r}="","",MONTH(A{r}))'); calc(tx.cell(r, 6))
    dv_list(tx, f"={CAT}", f"C2:C{N+1}")
    TX_C = f"Transactions!$C$2:$C${N+1}"; TX_D = f"Transactions!$D$2:$D${N+1}"; TX_E = f"Transactions!$E$2:$E${N+1}"; TX_F = f"Transactions!$F$2:$F${N+1}"

    mo = wb.create_sheet("Monthly"); title(mo, "Monthly budget", "Pick a month in the yellow cell")
    mo["A3"] = "Month:"; mo["A3"].font = Font(bold=True); mo["B3"] = "Jan"; inp(mo["B3"]); mo["B3"].font = Font(bold=True, size=14)
    dv_list(mo, '"' + ",".join(MONTHS) + '"', "B3")
    mo["C3"] = '=MATCH(B3,{"Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"},0)'; mo["C3"].font = Font(color="FFFFFF")
    kpi(mo, 5, 1, "Income", f'=SUMIFS({TX_D},{TX_E},"Income",{TX_F},$C$3)')
    kpi(mo, 5, 2, "Spent", f'=SUMIFS({TX_D},{TX_E},"Needs",{TX_F},$C$3)+SUMIFS({TX_D},{TX_E},"Wants",{TX_F},$C$3)')
    kpi(mo, 5, 3, "Saved + debt", f'=SUMIFS({TX_D},{TX_E},"Savings",{TX_F},$C$3)+SUMIFS({TX_D},{TX_E},"Debt",{TX_F},$C$3)')
    kpi(mo, 5, 4, "Left over", "=A6-B6-C6")
    kpi(mo, 5, 5, "Savings rate", '=IFERROR(C6/A6,0)', PCT)
    header(mo, 9, ["Category", "Group", "Budget", "Actual", "Left", "% used"], [26, 14, 14, 14, 14, 12])
    for i in range(CAT_ROWS):
        r = 10 + i; sr = 5 + i
        mo.cell(r, 1, f'=IF(Setup!A{sr}="","",Setup!A{sr})'); mo.cell(r, 2, f'=IF(Setup!A{sr}="","",Setup!B{sr})')
        mo.cell(r, 3, f'=IF(A{r}="","",Setup!C{sr})')
        mo.cell(r, 4, f'=IF(A{r}="","",SUMIFS({TX_D},{TX_C},A{r},{TX_F},$C$3))')
        mo.cell(r, 5, f'=IF(A{r}="","",IF(B{r}="Income",D{r}-C{r},C{r}-D{r}))')
        mo.cell(r, 6, f'=IF(OR(A{r}="",N(C{r})=0),"",D{r}/C{r})')
        for c in range(1, 7): calc(mo.cell(r, c), MONEY if c in (3, 4, 5) else (PCT if c == 6 else None))
    last = 9 + CAT_ROWS
    mo.conditional_formatting.add(f"F10:F{last}", FormulaRule(formula=[f'AND($B10<>"Income",ISNUMBER(F10),F10>1)'], fill=PatternFill("solid", fgColor=RED_L), font=Font(color="B42318", bold=True)))
    mo.conditional_formatting.add(f"E10:E{last}", CellIsRule(operator="lessThan", formula=["0"], font=Font(color="B42318", bold=True)))
    mo.conditional_formatting.add(f"F10:F{last}", DataBarRule(start_type="num", start_value=0, end_type="num", end_value=1, color="7BC8A4"))
    # 50/30/20
    mo["H8"] = "50/30/20 check"; mo["H8"].font = Font(bold=True, color=ACC)
    header(mo, 9, ["Group", "Actual", "% of income", "Target"], [12, 14, 12, 10], col0=8)
    for j, (g, t) in enumerate([("Needs", 0.5), ("Wants", 0.3), ("Savings", 0.2), ("Debt", None)]):
        r = 10 + j
        mo.cell(r, 8, g); mo.cell(r, 9, f'=SUMIFS({TX_D},{TX_E},H{r},{TX_F},$C$3)'); mo.cell(r, 10, f'=IFERROR(I{r}/$A$6,0)')
        mo.cell(r, 11, t if t is not None else "(in 20%)")
        for c in range(8, 12): calc(mo.cell(r, c), MONEY if c == 9 else (PCT if c in (10, 11) else None))
    mo.freeze_panes = "A10"

    if not free:
        yr = wb.create_sheet("Year at a glance"); title(yr, "2027 at a glance", "Actuals by category and month (from Transactions)")
        header(yr, 4, ["Category", "Group"] + MONTHS + ["Total", "Avg / month", "Budget / yr"], [24, 11] + [11] * 12 + [13, 12, 13])
        for i in range(CAT_ROWS):
            r = 5 + i; sr = 5 + i
            yr.cell(r, 1, f'=IF(Setup!A{sr}="","",Setup!A{sr})'); yr.cell(r, 2, f'=IF(Setup!A{sr}="","",Setup!B{sr})')
            for m in range(12):
                yr.cell(r, 3 + m, f'=IF($A{r}="","",SUMIFS({TX_D},{TX_C},$A{r},{TX_F},{m+1}))')
            yr.cell(r, 15, f'=IF($A{r}="","",SUM(C{r}:N{r}))'); yr.cell(r, 16, f'=IF($A{r}="","",O{r}/12)'); yr.cell(r, 17, f'=IF($A{r}="","",Setup!C{sr}*12)')
            for c in range(1, 18): calc(yr.cell(r, c), MONEY if c > 2 else None)
        t0 = 5 + CAT_ROWS + 1
        rows = [("Income", '"Income"'), ("Spending", None), ("Saved + debt", None), ("Net", None)]
        for j, (lab, _) in enumerate(rows):
            r = t0 + j; yr.cell(r, 1, lab).font = Font(bold=True)
            for m in range(13):
                col = L(3 + m)
                if m < 12:
                    if lab == "Income": f = f'=SUMIFS({TX_D},{TX_E},"Income",{TX_F},{m+1})'
                    elif lab == "Spending": f = f'=SUMIFS({TX_D},{TX_E},"Needs",{TX_F},{m+1})+SUMIFS({TX_D},{TX_E},"Wants",{TX_F},{m+1})'
                    elif lab == "Saved + debt": f = f'=SUMIFS({TX_D},{TX_E},"Savings",{TX_F},{m+1})+SUMIFS({TX_D},{TX_E},"Debt",{TX_F},{m+1})'
                    else: f = f'={col}{t0}-{col}{t0+1}-{col}{t0+2}'
                else: f = f'=SUM(C{r}:N{r})'
                yr.cell(r, 3 + m, f); calc(yr.cell(r, 3 + m), MONEY, True)
        ch = BarChart(); ch.type = "col"; ch.title = "Income vs spending, 2027"; ch.height = 8; ch.width = 22
        data = Reference(yr, min_col=2, max_col=14, min_row=t0, max_row=t0 + 1)
        # series by rows
        for j in range(2):
            ref = Reference(yr, min_col=3, max_col=14, min_row=t0 + j, max_row=t0 + j)
            from openpyxl.chart import Series
            s = Series(ref, title=["Income", "Spending"][j]); ch.series.append(s)
        ch.set_categories(Reference(yr, min_col=3, max_col=14, min_row=4, max_row=4))
        style_chart(ch); yr.add_chart(ch, f"A{t0+6}")
        yr.freeze_panes = "C5"

        sg = wb.create_sheet("Savings goals"); title(sg, "Savings goals", "Progress updates as you type what you've saved")
        header(sg, 4, ["Goal", "Target", "Saved so far", "Monthly add", "Left", "Progress", "", "Months to go", "Reach by"], [24, 13, 13, 13, 13, 9, 24, 12, 14])
        goals = [("Emergency fund (3 months)", 9000, 2400, 300), ("Summer holiday", 2500, 600, 200), ("New laptop", 1600, 350, 120), ("Wedding gift fund", 500, 100, 50)]
        for i in range(12):
            r = 5 + i
            for c in range(1, 5): inp(sg.cell(r, c)); sg.cell(r, c).number_format = MONEY if c > 1 else "General"
            if i < len(goals):
                for c, v in enumerate(goals[i], 1): sg.cell(r, c, v)
            sg.cell(r, 5, f'=IF(A{r}="","",MAX(B{r}-C{r},0))')
            sg.cell(r, 6, f'=IF(OR(A{r}="",N(B{r})=0),"",MIN(C{r}/B{r},1))')
            sg.cell(r, 7, f'=IF(F{r}="","",REPT("█",ROUND(F{r}*20,0))&REPT("░",20-ROUND(F{r}*20,0)))')
            sg.cell(r, 8, f'=IF(A{r}="","",IF(E{r}=0,0,IF(N(D{r})=0,"add monthly",ROUNDUP(E{r}/D{r},0))))')
            sg.cell(r, 9, f'=IF(OR(A{r}="",NOT(ISNUMBER(H{r}))),"",EDATE(TODAY(),H{r}))')
            for c, fm in ((5, MONEY), (6, PCT), (7, None), (8, "0"), (9, "mmm yyyy")): calc(sg.cell(r, c), fm)
            sg.cell(r, 7).font = Font(color=ACC)

        db = wb.create_sheet("Debt payoff"); title(db, "Debt payoff", "Months to debt-free and total interest for each debt")
        db["A3"] = "Extra you can pay each month:"; db["A3"].font = Font(bold=True); db["C3"] = 100; inp(db["C3"]); db["C3"].number_format = MONEY
        db["E3"] = "Put the extra on:"; db["E3"].font = Font(bold=True); db["G3"] = "Highest interest (avalanche)"; inp(db["G3"])
        dv_list(db, '"Highest interest (avalanche),Smallest balance (snowball)"', "G3")
        header(db, 5, ["Debt", "Balance", "Interest % (APR)", "Min payment", "Gets the extra?", "Payment used", "Months to pay off", "Total interest", "Debt-free by"], [22, 13, 12, 13, 12, 13, 12, 13, 14])
        debts = [("Credit card", 3200, 0.229, 95), ("Car loan", 8400, 0.069, 245), ("Student loan", 14500, 0.045, 150), ("Phone financing", 480, 0, 40)]
        for i in range(10):
            r = 6 + i
            for c in range(1, 5): inp(db.cell(r, c))
            db.cell(r, 2).number_format = MONEY; db.cell(r, 3).number_format = '0.0%'; db.cell(r, 4).number_format = MONEY
            if i < len(debts):
                for c, v in enumerate(debts[i], 1): db.cell(r, c, v)
            key = f'IF(LEFT($G$3,7)="Highest",C{r}=MAX($C$6:$C$15),B{r}=MINIFS($B$6:$B$15,$B$6:$B$15,">0"))'
            db.cell(r, 5, f'=IF(OR(A{r}="",N(B{r})=0),"",IF({key},"Yes","No"))')
            db.cell(r, 6, f'=IF(E{r}="","",D{r}+IF(E{r}="Yes",$C$3,0))')
            db.cell(r, 7, f'=IF(E{r}="","",IF(C{r}=0,ROUNDUP(B{r}/F{r},0),IFERROR(ROUNDUP(NPER(C{r}/12,-F{r},B{r}),0),"never: raise payment")))')
            db.cell(r, 8, f'=IF(OR(E{r}="",NOT(ISNUMBER(G{r}))),"",MAX(G{r}*F{r}-B{r},0))')
            db.cell(r, 9, f'=IF(OR(E{r}="",NOT(ISNUMBER(G{r}))),"",EDATE(TODAY(),G{r}))')
            for c, fm in ((5, None), (6, MONEY), (7, "0"), (8, MONEY), (9, "mmm yyyy")): calc(db.cell(r, c), fm)
        db["A17"] = "Total owed"; db["B17"] = "=SUM(B6:B15)"; db["G17"] = "Total interest"; db["H17"] = "=SUM(H6:H15)"
        for a in ("A17", "G17"): db[a].font = Font(bold=True)
        for a in ("B17", "H17"): calc(db[a], MONEY, True)
        db["A19"] = "Each debt is worked out on its own: once the 'Yes' debt is gone, move the extra to the next one and its date comes sooner."
        db["A19"].font = Font(italic=True, color=MUTE)
    return wb

# ------------------------------------------------------------------ BOOKKEEPING
def bookkeeping(free=False):
    wb = Workbook()
    guide(wb, "Small Business Bookkeeping 2027", [
        "# For freelancers, side hustles and small shops",
        "1. Settings: your business name, how much to set aside for tax, and your income and expense categories.",
        "2. Income: one row per payment you receive. Expenses: one row per thing you buy for the business.",
        "3. Profit & Loss: fills itself in. Income and expenses by category for every month, net profit and tax to set aside.",
        "" if free else "4. Dashboard: year-to-date income, expenses, profit, margin and tax set-aside, plus a monthly chart and biggest costs.",
        "" if free else "5. Invoices: due dates, paid / due / overdue status and how many days late, so nobody forgets to pay you.",
        "" if free else "6. Mileage: log business trips; the deduction is worked out at your rate per mile or km.",
        "The example rows are made up. Delete them when you start.",
        "Tip: hand the P&L tab to your accountant at year end. This is a record-keeping template, not tax advice.",
        "# Google Sheets",
        "Upload the file to Google Drive and open it with Google Sheets. Everything keeps working.",
    ], free)
    s = wb.create_sheet("Settings"); title(s, "Settings")
    for i, (k, v) in enumerate([("Business name", "Maple & Co. Studio"), ("Set aside for tax (%)", 0.25), ("Mileage rate (per mile/km)", 0.70), ("Payment terms (days)", 14)]):
        s.cell(4 + i, 1, k).font = Font(bold=True); c = s.cell(4 + i, 2, v); inp(c)
    s["B5"].number_format = PCT; s["B6"].number_format = MONEY
    s.column_dimensions["A"].width = 30; s.column_dimensions["B"].width = 28; s.column_dimensions["D"].width = 26; s.column_dimensions["F"].width = 26
    header(s, 10, ["Income categories"], col0=1); header(s, 10, ["Expense categories"], col0=4)
    inc = ["Client work", "Product sales", "Retainers", "Affiliate / ads", "Other income"]
    exp = ["Advertising", "Software & apps", "Contractors", "Supplies", "Equipment", "Rent / co-working", "Phone & internet", "Travel", "Meals (business)", "Insurance", "Bank & payment fees", "Training", "Shipping", "Other"]
    for i in range(20):
        inp(s.cell(11 + i, 1)); inp(s.cell(11 + i, 4))
        if i < len(inc): s.cell(11 + i, 1, inc[i])
        if i < len(exp): s.cell(11 + i, 4, exp[i])
    INC = "Settings!$A$11:$A$30"; EXP = "Settings!$D$11:$D$30"
    pay = '"Bank transfer,Card,PayPal,Stripe,Cash,Other"'

    def logsheet(name, cols, widths, catcol, catlist, sample):
        ws = wb.create_sheet(name); header(ws, 1, cols + ["Month #"], widths + [9]); ws.freeze_panes = "A2"
        mc = len(cols) + 1
        for i in range(N):
            r = 2 + i
            for c in range(1, len(cols) + 1): inp(ws.cell(r, c))
            ws.cell(r, 1).number_format = DATE; ws.cell(r, 5).number_format = MONEY
            if i < len(sample):
                for c, v in enumerate(sample[i], 1): ws.cell(r, c, v)
            ws.cell(r, mc, f'=IF(A{r}="","",MONTH(A{r}))'); calc(ws.cell(r, mc))
        dv_list(ws, f"={catlist}", f"{catcol}2:{catcol}{N+1}"); dv_list(ws, pay, f"F2:F{N+1}")
        return ws
    clients = ["Northwind Coffee", "Bright Dental", "Lumen Apps", "Harbor Yoga", "Oak & Pine Realty"]
    isample = []; esample = []
    months = range(1, 13) if not free else range(1, 4)
    for m in months:
        for k in range(random.randint(3, 5)):
            isample.append((dt.date(2027, m, random.randint(1, 28)), random.choice(clients), random.choice(["Website update", "Monthly retainer", "Product video", "Logo pack", "Consulting"]),
                            random.choice(["Client work", "Client work", "Retainers", "Product sales"]), random.choice([350, 480, 750, 900, 1200, 1500]), random.choice(["Bank transfer", "PayPal", "Stripe"]), f"INV-{m:02d}{k+1:02d}"))
        esample += [(dt.date(2027, m, 3), "Adobe", "Creative Cloud", "Software & apps", 59.99, "Card", "Y"),
                    (dt.date(2027, m, 5), "Comcast", "Internet", "Phone & internet", 70, "Card", "Y"),
                    (dt.date(2027, m, 10), "Upwork freelancer", "Editing help", "Contractors", random.choice([600, 800, 1100]), "PayPal", "Y"),
                    (dt.date(2027, m, 14), "Meta Ads", "Lead ads", "Advertising", random.choice([150, 250, 300]), "Card", "Y"),
                    (dt.date(2027, m, 1), "WeWork", "Hot desk", "Rent / co-working", 290, "Card", "Y"),
                    (dt.date(2027, m, 28), "Stripe", "Processing fees", "Bank & payment fees", round(random.uniform(18, 45), 2), "Stripe", "Y")]
        for _ in range(random.randint(1, 3)):
            esample.append((dt.date(2027, m, random.randint(1, 28)), random.choice(["Meta Ads", "Fiverr", "Staples", "Uber", "Cafe"]), "Business cost",
                            random.choice(["Advertising", "Contractors", "Supplies", "Travel", "Meals (business)"]), random.choice([25, 40, 80, 120, 200, 260]), "Card", random.choice(["Y", "N"])))
    isample.sort(); esample.sort()
    logsheet("Income", ["Date", "Client / source", "Description", "Category", "Amount", "Paid via", "Invoice #"], [13, 22, 26, 18, 13, 14, 12], "D", INC, isample)
    ex = logsheet("Expenses", ["Date", "Vendor", "Description", "Category", "Amount", "Paid with", "Receipt kept? (Y/N)"], [13, 20, 24, 20, 13, 14, 12], "D", EXP, esample)
    dv_list(ex, '"Y,N"', f"G2:G{N+1}")
    ex.conditional_formatting.add(f"G2:G{N+1}", CellIsRule(operator="equal", formula=['"N"'], fill=PatternFill("solid", fgColor=RED_L)))
    I_CAT = f"Income!$D$2:$D${N+1}"; I_AMT = f"Income!$E$2:$E${N+1}"; I_M = f"Income!$H$2:$H${N+1}"
    E_CAT = f"Expenses!$D$2:$D${N+1}"; E_AMT = f"Expenses!$E$2:$E${N+1}"; E_M = f"Expenses!$H$2:$H${N+1}"

    pl = wb.create_sheet("Profit & Loss"); title(pl, "Profit & Loss 2027", "Fills itself in from the Income and Expenses tabs")
    header(pl, 4, ["", *MONTHS, "Year total"], [24] + [11] * 12 + [13])
    r = 5; pl.cell(r, 1, "INCOME").font = Font(bold=True, color=ACC); r += 1; inc0 = r
    for i in range(20):
        pl.cell(r, 1, f'=IF(Settings!A{11+i}="","",Settings!A{11+i})')
        for m in range(12): pl.cell(r, 2 + m, f'=IF($A{r}="","",SUMIFS({I_AMT},{I_CAT},$A{r},{I_M},{m+1}))')
        pl.cell(r, 14, f'=IF($A{r}="","",SUM(B{r}:M{r}))')
        for c in range(1, 15): calc(pl.cell(r, c), MONEY if c > 1 else None)
        r += 1
    incT = r; pl.cell(r, 1, "Total income").font = Font(bold=True)
    for c in range(2, 15): pl.cell(r, c, f"=SUM({L(c)}{inc0}:{L(c)}{r-1})"); calc(pl.cell(r, c), MONEY, True)
    r += 2; pl.cell(r, 1, "EXPENSES").font = Font(bold=True, color="B42318"); r += 1; ex0 = r
    for i in range(20):
        pl.cell(r, 1, f'=IF(Settings!D{11+i}="","",Settings!D{11+i})')
        for m in range(12): pl.cell(r, 2 + m, f'=IF($A{r}="","",SUMIFS({E_AMT},{E_CAT},$A{r},{E_M},{m+1}))')
        pl.cell(r, 14, f'=IF($A{r}="","",SUM(B{r}:M{r}))')
        for c in range(1, 15): calc(pl.cell(r, c), MONEY if c > 1 else None)
        r += 1
    exT = r; pl.cell(r, 1, "Total expenses").font = Font(bold=True)
    for c in range(2, 15): pl.cell(r, c, f"=SUM({L(c)}{ex0}:{L(c)}{r-1})"); calc(pl.cell(r, c), MONEY, True)
    r += 2; npR = r
    for j, (lab, f) in enumerate([("Net profit", "={c}%d-{c}%d" % (incT, exT)), ("Profit margin", "=IFERROR({c}%d/{c}%d,0)" % (npR, incT)), ("Set aside for tax", "=MAX({c}%d,0)*Settings!$B$5" % npR)]):
        rr = npR + j; pl.cell(rr, 1, lab).font = Font(bold=True, size=12)
        for c in range(2, 15):
            pl.cell(rr, c, f.format(c=L(c))); calc(pl.cell(rr, c), PCT if j == 1 else MONEY, True)
    pl.conditional_formatting.add(f"B{npR}:N{npR}", CellIsRule(operator="lessThan", formula=["0"], fill=PatternFill("solid", fgColor=RED_L)))
    pl.freeze_panes = "B5"

    if not free:
        d = wb.create_sheet("Dashboard", 1); title(d, "Dashboard", "Year to date, from your Income and Expenses")
        d["A3"] = "=Settings!B4"; d["A3"].font = Font(bold=True, size=13, color=ACC)
        P = "'Profit & Loss'!"
        kpi(d, 5, 1, "Income YTD", f"={P}N{incT}"); kpi(d, 5, 2, "Expenses YTD", f"={P}N{exT}"); kpi(d, 5, 3, "Net profit", f"={P}N{npR}")
        kpi(d, 5, 4, "Margin", f"={P}N{npR+1}", PCT); kpi(d, 5, 5, "Tax to set aside", f"={P}N{npR+2}")
        kpi(d, 5, 6, "Unpaid invoices", '=SUMIFS(Invoices!$F$2:$F$201,Invoices!$H$2:$H$201,"<>Paid")')
        for c in range(1, 7): d.column_dimensions[L(c)].width = 18
        header(d, 9, ["Month", "Income", "Expenses", "Profit"])
        for m in range(12):
            r = 10 + m; d.cell(r, 1, MONTHS[m])
            d.cell(r, 2, f"={P}{L(2+m)}{incT}"); d.cell(r, 3, f"={P}{L(2+m)}{exT}"); d.cell(r, 4, f"={P}{L(2+m)}{npR}")
            for c in range(1, 5): calc(d.cell(r, c), MONEY if c > 1 else None)
        ch = BarChart(); ch.type = "col"; ch.title = "Income vs expenses by month"; ch.height = 8; ch.width = 20
        ch.add_data(Reference(d, min_col=2, max_col=3, min_row=9, max_row=21), titles_from_data=True)
        ch.set_categories(Reference(d, min_col=1, min_row=10, max_row=21)); ch.width = 16; style_chart(ch); d.add_chart(ch, "F9")
        header(d, 24, ["Expense category", "Year total", "% of costs"])
        for i in range(20):
            r = 25 + i
            d.cell(r, 1, f"=IF({P}A{ex0+i}=\"\",\"\",{P}A{ex0+i})"); d.cell(r, 2, f"=IF(A{r}=\"\",\"\",{P}N{ex0+i})"); d.cell(r, 3, f'=IF(A{r}="","",IFERROR(B{r}/{P}$N${exT},0))')
            for c in range(1, 4): calc(d.cell(r, c), MONEY if c == 2 else (PCT if c == 3 else None))
        d.conditional_formatting.add("C25:C44", DataBarRule(start_type="num", start_value=0, end_type="num", end_value=1, color="F2A49B"))

        iv = wb.create_sheet("Invoices"); header(iv, 1, ["Invoice #", "Client", "Description", "Issue date", "Due date", "Amount", "Date paid", "Status", "Days late"], [12, 22, 26, 13, 13, 13, 13, 11, 10])
        iv.freeze_panes = "A2"
        invs = [("INV-1101", "Northwind Coffee", "Menu video", dt.date(2027, 11, 2), 900, dt.date(2027, 11, 10)), ("INV-1102", "Bright Dental", "Website update", dt.date(2027, 11, 12), 750, None),
                ("INV-1201", "Lumen Apps", "Launch video", dt.date(2027, 12, 1), 1500, None), ("INV-1202", "Harbor Yoga", "Retainer Dec", dt.date(2027, 12, 3), 480, dt.date(2027, 12, 5))]
        for i in range(200):
            r = 2 + i
            for c in (1, 2, 3, 4, 6, 7): inp(iv.cell(r, c))
            iv.cell(r, 4).number_format = DATE; iv.cell(r, 7).number_format = DATE; iv.cell(r, 6).number_format = MONEY
            if i < len(invs):
                a, b, c_, dd, amt, pd = invs[i]
                iv.cell(r, 1, a); iv.cell(r, 2, b); iv.cell(r, 3, c_); iv.cell(r, 4, dd); iv.cell(r, 6, amt)
                if pd: iv.cell(r, 7, pd)
            iv.cell(r, 5, f'=IF(D{r}="","",D{r}+Settings!$B$7)'); calc(iv.cell(r, 5), DATE)
            iv.cell(r, 8, f'=IF(A{r}="","",IF(G{r}<>"","Paid",IF(TODAY()>E{r},"Overdue","Due")))'); calc(iv.cell(r, 8))
            iv.cell(r, 9, f'=IF(H{r}="Overdue",TODAY()-E{r},"")'); calc(iv.cell(r, 9), "0")
        iv.conditional_formatting.add("H2:H201", CellIsRule(operator="equal", formula=['"Overdue"'], fill=PatternFill("solid", fgColor=RED_L), font=Font(color="B42318", bold=True)))
        iv.conditional_formatting.add("H2:H201", CellIsRule(operator="equal", formula=['"Paid"'], fill=PatternFill("solid", fgColor=ACC_L), font=Font(color=ACC)))

        mi = wb.create_sheet("Mileage"); header(mi, 1, ["Date", "From", "To", "Purpose", "Distance", "Deduction"], [13, 18, 18, 28, 11, 13]); mi.freeze_panes = "A2"
        trips = [(dt.date(2027, 1, 12), "Home", "Northwind Coffee", "Shoot", 18), (dt.date(2027, 2, 3), "Home", "Bright Dental", "Client meeting", 9), (dt.date(2027, 3, 20), "Home", "Print shop", "Pick up order", 6)]
        for i in range(300):
            r = 2 + i
            for c in range(1, 6): inp(mi.cell(r, c))
            mi.cell(r, 1).number_format = DATE
            if i < len(trips):
                for c, v in enumerate(trips[i], 1): mi.cell(r, c, v)
            mi.cell(r, 6, f'=IF(E{r}="","",E{r}*Settings!$B$6)'); calc(mi.cell(r, 6), MONEY)
        mi["H1"] = "Total distance"; mi["I1"] = "=SUM(E2:E301)"; mi["H2"] = "Total deduction"; mi["I2"] = "=SUM(F2:F301)"
        for a in ("H1", "H2"): mi[a].font = Font(bold=True)
        calc(mi["I1"], "0", True); calc(mi["I2"], MONEY, True); mi.column_dimensions["H"].width = 16; mi.column_dimensions["I"].width = 13
    return wb

# ------------------------------------------------------------------ INVENTORY
def inventory(free=False):
    wb = Workbook()
    guide(wb, "Inventory & Sales Tracker", [
        "# For Shopify, Etsy, Amazon and in-person sellers",
        "1. Products: one row per item with its SKU, cost, price, starting stock and reorder level.",
        "2. Purchases: log stock you buy in. Sales: log what you sell (pick the SKU, the rest fills in).",
        "3. Stock levels, stock value and a reorder alert update on the Products tab by themselves.",
        "" if free else "4. Dashboard: revenue, profit, units and stock value, a monthly chart, sales by channel and your top 5 products by profit.",
        "" if free else "5. Monthly: revenue, cost of goods, profit and units for every month of 2027.",
        "The example rows are made up. Delete them when you start (keep the formulas in the grey columns).",
        "# Google Sheets",
        "Upload the file to Google Drive and open it with Google Sheets. Everything keeps working.",
    ], free)
    p = wb.create_sheet("Products"); header(p, 1, ["SKU", "Product", "Category", "Unit cost", "Price", "Opening stock", "Reorder at", "Bought in", "Sold", "On hand", "Stock value", "Margin", "Status"],
                                                [10, 26, 14, 11, 11, 11, 10, 10, 9, 10, 12, 9, 15]); p.freeze_panes = "C2"
    prods = [("CND-01", "Soy candle, cedar", "Candles", 6.2, 24, 60, 10), ("CND-02", "Soy candle, fig", "Candles", 6.2, 24, 70, 10), ("MUG-01", "Stoneware mug, sand", "Mugs", 7.5, 28, 55, 8),
             ("MUG-02", "Stoneware mug, moss", "Mugs", 7.5, 28, 48, 8), ("PRT-01", "A4 art print", "Prints", 2.1, 18, 90, 15), ("TOT-01", "Canvas tote", "Bags", 4.8, 22, 36, 15),
             ("SOP-01", "Oat soap bar", "Soap", 1.9, 9, 80, 20), ("GFT-01", "Gift box set", "Gifts", 14, 55, 24, 4)]
    PR = 200
    S_SKU = "Sales!$C$2:$C$1001"; S_Q = "Sales!$E$2:$E$1001"; B_SKU = "Purchases!$B$2:$B$1001"; B_Q = "Purchases!$D$2:$D$1001"
    for i in range(PR):
        r = 2 + i
        for c in range(1, 8): inp(p.cell(r, c))
        p.cell(r, 4).number_format = MONEY; p.cell(r, 5).number_format = MONEY
        if i < len(prods):
            for c, v in enumerate(prods[i], 1): p.cell(r, c, v)
        p.cell(r, 8, f'=IF(A{r}="","",SUMIFS({B_Q},{B_SKU},A{r}))'); p.cell(r, 9, f'=IF(A{r}="","",SUMIFS({S_Q},{S_SKU},A{r}))')
        p.cell(r, 10, f'=IF(A{r}="","",F{r}+H{r}-I{r})'); p.cell(r, 11, f'=IF(A{r}="","",J{r}*D{r})')
        p.cell(r, 12, f'=IF(OR(A{r}="",N(E{r})=0),"",(E{r}-D{r})/E{r})')
        p.cell(r, 13, f'=IF(A{r}="","",IF(J{r}<=0,"OUT OF STOCK",IF(J{r}<=G{r},"Reorder","OK")))')
        for c, fm in ((8, "0"), (9, "0"), (10, "0"), (11, MONEY), (12, PCT), (13, None)): calc(p.cell(r, c), fm)
    p.conditional_formatting.add(f"M2:M{PR+1}", CellIsRule(operator="equal", formula=['"Reorder"'], fill=PatternFill("solid", fgColor="FFF1C2"), font=Font(color="8A5A00", bold=True)))
    p.conditional_formatting.add(f"M2:M{PR+1}", CellIsRule(operator="equal", formula=['"OUT OF STOCK"'], fill=PatternFill("solid", fgColor=RED_L), font=Font(color="B42318", bold=True)))
    SKU = f"Products!$A$2:$A${PR+1}"; NAME = f"Products!$B$2:$B${PR+1}"; COST = f"Products!$D$2:$D${PR+1}"; PRICE = f"Products!$E$2:$E${PR+1}"

    b = wb.create_sheet("Purchases"); header(b, 1, ["Date", "SKU", "Product", "Qty", "Unit cost", "Total", "Supplier"], [13, 10, 26, 8, 11, 12, 20]); b.freeze_panes = "A2"
    buys = [(dt.date(2027, 2, 10), "CND-01", 30, 6.2, "Wax & Wick Co"), (dt.date(2027, 3, 4), "MUG-01", 24, 7.5, "Clayworks"), (dt.date(2027, 5, 18), "SOP-01", 60, 1.9, "Oat & Co"),
            (dt.date(2027, 9, 2), "CND-02", 30, 6.2, "Wax & Wick Co"), (dt.date(2027, 10, 15), "GFT-01", 20, 14, "In-house")]
    if free: buys = buys[:2]
    for i in range(1000):
        r = 2 + i
        for c in (1, 2, 4, 5, 7): inp(b.cell(r, c))
        b.cell(r, 1).number_format = DATE; b.cell(r, 5).number_format = MONEY
        if i < len(buys):
            dd, sk, q, uc, sup = buys[i]; b.cell(r, 1, dd); b.cell(r, 2, sk); b.cell(r, 4, q); b.cell(r, 5, uc); b.cell(r, 7, sup)
        b.cell(r, 3, f'=IF(B{r}="","",IFERROR(INDEX({NAME},MATCH(B{r},{SKU},0)),"SKU not found"))'); calc(b.cell(r, 3))
        b.cell(r, 6, f'=IF(B{r}="","",D{r}*E{r})'); calc(b.cell(r, 6), MONEY)
    dv_list(b, f"={SKU}", "B2:B1001")

    s = wb.create_sheet("Sales"); header(s, 1, ["Date", "Order #", "SKU", "Product", "Qty", "Price each", "Discount", "Channel", "Revenue", "Cost", "Profit", "Month #"],
                                         [13, 11, 10, 26, 7, 11, 10, 12, 12, 11, 11, 8]); s.freeze_panes = "A2"
    s["N1"] = "Leave 'Price each' blank to use the list price."; s["N1"].font = Font(italic=True, color=MUTE)
    sales = []; months = range(1, 13) if not free else range(1, 3)
    on = 1000
    for m in months:
        for _ in range(random.randint(6, 12) + (8 if m in (11, 12) else 0)):
            pr = random.choice(prods); on += 1
            sales.append((dt.date(2027, m, random.randint(1, 28)), f"#{on}", pr[0], random.choice([1, 1, 1, 2, 3]), random.choice([0, 0, 0, 2, 5]), random.choice(["Shopify", "Shopify", "Etsy", "In person", "Amazon"])))
    sales.sort()
    for i in range(1000):
        r = 2 + i
        for c in (1, 2, 3, 5, 6, 7, 8): inp(s.cell(r, c))
        s.cell(r, 1).number_format = DATE; s.cell(r, 6).number_format = MONEY; s.cell(r, 7).number_format = MONEY
        if i < len(sales):
            dd, o, sk, q, disc, ch = sales[i]; s.cell(r, 1, dd); s.cell(r, 2, o); s.cell(r, 3, sk); s.cell(r, 5, q); s.cell(r, 7, disc); s.cell(r, 8, ch)
        s.cell(r, 4, f'=IF(C{r}="","",IFERROR(INDEX({NAME},MATCH(C{r},{SKU},0)),"SKU not found"))')
        s.cell(r, 9, f'=IF(C{r}="","",E{r}*IF(F{r}="",IFERROR(INDEX({PRICE},MATCH(C{r},{SKU},0)),0),F{r})-N(G{r}))')
        s.cell(r, 10, f'=IF(C{r}="","",E{r}*IFERROR(INDEX({COST},MATCH(C{r},{SKU},0)),0))')
        s.cell(r, 11, f'=IF(C{r}="","",I{r}-J{r})'); s.cell(r, 12, f'=IF(A{r}="","",MONTH(A{r}))')
        for c, fm in ((4, None), (9, MONEY), (10, MONEY), (11, MONEY), (12, "0")): calc(s.cell(r, c), fm)
    dv_list(s, f"={SKU}", "C2:C1001"); dv_list(s, '"Shopify,Etsy,Amazon,In person,Website,Wholesale,Other"', "H2:H1001")
    REV = "Sales!$I$2:$I$1001"; CST = "Sales!$J$2:$J$1001"; PRF = "Sales!$K$2:$K$1001"; MON = "Sales!$L$2:$L$1001"; CHN = "Sales!$H$2:$H$1001"

    if not free:
        mo = wb.create_sheet("Monthly"); title(mo, "Monthly sales 2027")
        header(mo, 4, ["Month", "Revenue", "Cost of goods", "Profit", "Units", "Orders"], [10, 13, 13, 13, 9, 9])
        for m in range(12):
            r = 5 + m; mo.cell(r, 1, MONTHS[m])
            mo.cell(r, 2, f"=SUMIFS({REV},{MON},{m+1})"); mo.cell(r, 3, f"=SUMIFS({CST},{MON},{m+1})"); mo.cell(r, 4, f"=B{r}-C{r}")
            mo.cell(r, 5, f"=SUMIFS({S_Q},{MON},{m+1})"); mo.cell(r, 6, f"=COUNTIFS({MON},{m+1})")
            for c in range(1, 7): calc(mo.cell(r, c), MONEY if c in (2, 3, 4) else ("0" if c > 1 else None))
        mo.cell(17, 1, "Total").font = Font(bold=True)
        for c in range(2, 7): mo.cell(17, c, f"=SUM({L(c)}5:{L(c)}16)"); calc(mo.cell(17, c), MONEY if c < 5 else "0", True)
        ch = LineChart(); ch.title = "Revenue and profit by month"; ch.height = 8; ch.width = 18
        ch.add_data(Reference(mo, min_col=2, min_row=4, max_row=16), titles_from_data=True); ch.add_data(Reference(mo, min_col=4, min_row=4, max_row=16), titles_from_data=True)
        ch.set_categories(Reference(mo, min_col=1, min_row=5, max_row=16)); style_chart(ch); mo.add_chart(ch, "H4")

        d = wb.create_sheet("Dashboard", 1); title(d, "Dashboard", "All of 2027 so far")
        kpi(d, 4, 1, "Revenue", f"=SUM({REV})"); kpi(d, 4, 2, "Profit", f"=SUM({PRF})"); kpi(d, 4, 3, "Margin", f"=IFERROR(B5/A5,0)", PCT)
        kpi(d, 4, 4, "Units sold", f"=SUM({S_Q})", "0"); kpi(d, 4, 5, "Stock value (at cost)", f"=SUM(Products!$K$2:$K${PR+1})")
        kpi(d, 4, 6, "Items to reorder", f'=COUNTIF(Products!$M$2:$M${PR+1},"Reorder")+COUNTIF(Products!$M$2:$M${PR+1},"OUT OF STOCK")', "0")
        for c in range(1, 7): d.column_dimensions[L(c)].width = 19
        header(d, 8, ["Channel", "Revenue", "Profit", "Orders"])
        for j, chn in enumerate(["Shopify", "Etsy", "Amazon", "In person", "Website", "Wholesale", "Other"]):
            r = 9 + j; d.cell(r, 1, chn)
            d.cell(r, 2, f'=SUMIFS({REV},{CHN},A{r})'); d.cell(r, 3, f'=SUMIFS({PRF},{CHN},A{r})'); d.cell(r, 4, f'=COUNTIFS({CHN},A{r})')
            for c in range(1, 5): calc(d.cell(r, c), MONEY if c in (2, 3) else ("0" if c == 4 else None))
        pie = PieChart(); pie.title = "Revenue by channel"; pie.height = 7; pie.width = 11
        pie.add_data(Reference(d, min_col=2, min_row=8, max_row=15), titles_from_data=True); pie.set_categories(Reference(d, min_col=1, min_row=9, max_row=15)); d.add_chart(pie, "F8")
        # top 5 by profit: helper column on Products (N) = profit per product + tiny tiebreak
        p.cell(1, 14, "Profit (helper)").font = Font(color=MUTE)
        for i in range(PR):
            r = 2 + i; p.cell(r, 14, f'=IF(A{r}="","",SUMIFS({PRF},{S_SKU},A{r})+ROW()/1000000)'); p.cell(r, 14).font = Font(color="BBBBBB"); p.cell(r, 14).number_format = MONEY
        header(d, 18, ["Top products by profit", "Profit", "Units sold", "On hand"])
        HP = f"Products!$N$2:$N${PR+1}"
        for k in range(5):
            r = 19 + k
            d.cell(r, 1, f'=IFERROR(INDEX({NAME},MATCH(LARGE({HP},{k+1}),{HP},0)),"")')
            d.cell(r, 2, f'=IFERROR(ROUND(LARGE({HP},{k+1}),2),"")')
            d.cell(r, 3, f'=IFERROR(INDEX(Products!$I$2:$I${PR+1},MATCH(LARGE({HP},{k+1}),{HP},0)),"")')
            d.cell(r, 4, f'=IFERROR(INDEX(Products!$J$2:$J${PR+1},MATCH(LARGE({HP},{k+1}),{HP},0)),"")')
            for c in range(1, 5): calc(d.cell(r, c), MONEY if c == 2 else ("0" if c > 2 else None))
    return wb

for name, fn in [("2027-Budget-Planner", budget), ("Small-Business-Bookkeeping-2027", bookkeeping), ("Inventory-and-Sales-Tracker", inventory)]:
    fn(False).save(os.path.join(OUT, f"{name}.xlsx"))
    fn(True).save(os.path.join(OUT, f"{name}-FREE.xlsx"))
print("ok")
