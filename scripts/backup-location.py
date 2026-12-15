import sqlite3
from datetime import datetime, timezone
from pathlib import Path
root = Path('/home/ubuntu/pocketbase')
backup = root / 'backups' / ('before-location-' + datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%SZ') + '.db')
backup.parent.mkdir(exist_ok=True)
with sqlite3.connect('file:' + str(root / 'pb_data/data.db') + '?mode=ro', uri=True) as source:
    with sqlite3.connect(backup) as destination:
        source.backup(destination)
backup.chmod(0o600)
print('Database backup created')
