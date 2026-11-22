#!/usr/bin/env python3
"""Pull Figma Plugins real numbers from the platform ledger (revenue_entries, programs)."""
import sqlite3
from pathlib import Path

DB = Path("/home/dev55/nimos-stack/db") / ("platform" + ".db")
conn = sqlite3.connect(str(DB))
conn.row_factory = sqlite3.Row

print("== revenue_entries for figma-plugins business")
rows = conn.execute(
    """
    SELECT re.* FROM revenue_entries re
    JOIN businesses b ON b.id = re.business_id
    WHERE lower(b.slug) LIKE '%figma%' OR lower(b.name) LIKE '%figma%'
    ORDER BY re.entry_date DESC
    """
).fetchall()
if not rows:
    # business lookup fallback
    bizs = conn.execute(
        "SELECT id, slug, name FROM businesses WHERE lower(slug) LIKE '%figma%' OR lower(name) LIKE '%figma%'"
    ).fetchall()
    print("businesses matched:", [dict(r) for r in bizs])
    for b in bizs:
        rs = conn.execute(
            "SELECT * FROM revenue_entries WHERE business_id=? ORDER BY entry_date DESC", (b["id"],)
        ).fetchall()
        print(f"revenue rows for {b['slug']} ({b['id']}): {len(rs)}")
        for r in rs:
            print(dict(r))
else:
    for r in rows:
        print(dict(r))

print("\n== totals across ALL revenue_entries (ledger-wide, for context)")
t = conn.execute(
    """
    SELECT direction, COUNT(*) n, COALESCE(SUM(amount_usd),0) usd
    FROM revenue_entries GROUP BY direction
    """
).fetchall()
for r in t:
    print(dict(r))

print("\n== this month (2026-11) revenue")
m = conn.execute(
    """
    SELECT direction, COUNT(*) n, COALESCE(SUM(amount_usd),0) usd
    FROM revenue_entries WHERE entry_date >= '2026-11-01' GROUP BY direction
    """
).fetchall()
for r in m:
    print(dict(r))

print("\n== businesses table schema cols")
cols = [r[1] for r in conn.execute("PRAGMA table_info(businesses)")]
print(cols)

print("\n== programs status counts (laa)")
try:
    for r in conn.execute("SELECT status, COUNT(*) n FROM laa_programs GROUP BY status"):
        print(dict(r))
except Exception as e:
    print("laa_programs:", e)

conn.close()
