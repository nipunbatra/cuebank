"""Write the shared, URL-stable index used by other projects."""
from pathlib import Path
import json
import csv
import hashlib

root = Path(__file__).resolve().parents[1]
base = 'https://nipunbatra.github.io/cuebank/'
public = root/'public'
records=[]
for name in ['catalog','scores']:
    for item in json.loads((public/(name+'.json')).read_text()):
        tags=item['tags']
        if isinstance(tags,str):tags=tags.split(' / ')
        row=dict(id=item['id'],title=item['title'],type='score' if item.get('score') else 'effect',
                 category=item['category'],seconds=item['seconds'],loop=item.get('loop',False),
                 tags=tags,description=item.get('description',''),page=base+'?sound='+item['id'])
        for kind in ('wav','mp3'):
            path=public/item[kind]
            row[kind]=base+item[kind]
            row[kind+'Bytes']=path.stat().st_size
            row[kind+'SHA256']=hashlib.sha256(path.read_bytes()).hexdigest()
        records.append(row)
assert len(records)==len({r['id'] for r in records})
(public/'library.json').write_text(json.dumps(records,indent=2)+'\n')
with (public/'library.csv').open('w',newline='') as f:
    writer=csv.DictWriter(f,fieldnames=list(records[0]),lineterminator='\n')
    writer.writeheader()
    for r in records:writer.writerow({**r,'tags':', '.join(r['tags'])})
