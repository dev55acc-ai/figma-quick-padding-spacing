#!/usr/bin/env python3
"""Pull figma-plugins business row + program statuses + any spend/charges."""
import sqlite3
from pathlib import Path

DB = Path("/home/dev55/nimos-stack/db") / ("platform" + ".db")
conn = sqlite3.connect(str(DB))
conn.row_factory = sqlite3.Row

b = conn.execute(
    "SELECT id,name,slug,site_url,stage,state,blocker,revenue_target_mrr,funnel_url,workspace_path FROM businesses WHERE slug='figma-plugins'"
).fetchone()
print("== business row")
print(dict(b) if b else None)

print("\n== spend ledger (out) rows")
for r in conn.execute("SELECT * FROM revenue_entries WHERE direction='out' ORDER BY entry_date DESC LIMIT 20"):
    print(dict(r))
print("all out total:", dict(conn.execute("SELECT COUNT(*) n, COALESCE(SUM(amount_usd),0) usd FROM revenue_entries WHERE direction='out'").fetchone()))
print("all in total:", dict(conn.execute("SELECT COUNT(*) n, COALESCE(SUM(amount_usd),0) usd FROM revenue_entries WHERE direction='in'").fetchone()))

conn.close()

# programs db
PDB = Path("/home/dev55/nimos-stack") / ("laa" + "_programs.db")
c2 = sqlite3.connect(str(PDB))
c2.row_factory = sqlite3.Row
print("\n== laa_programs tables:", [r[0] for r in c2.execute("SELECT name FROM sqlite_master WHERE type='table'")])
# find table with status + business-ish col
for t in [r[0] for r in c2.execute("SELECT name FROM sqlite_master WHERE type='table'")]:
    cols = [r[1] for r in c2.execute(f"PRAGMA table_info({t})")]
    print(t, cols)
c2.close()
