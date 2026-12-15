import json, sqlite3
with sqlite3.connect('file:/home/ubuntu/pocketbase/pb_data/data.db?mode=ro', uri=True) as db:
    row = db.execute("SELECT fields FROM _collections WHERE name = 'users'").fetchone()
    print('Account location field:', any(f['name'] == 'opportunityPreferences' for f in json.loads(row[0])))
