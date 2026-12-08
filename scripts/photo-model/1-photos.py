"""Step 1. Takes a balanced set of photos out of the dataset, skipping near-duplicates."""
import pyarrow.parquet as pq,collections,random,io,json,os
from PIL import Image
NAMES=None; seen=set(); by=collections.defaultdict(list)
os.makedirs('img',exist_ok=True); n=0
def dhash(im):
    g=im.convert('L').resize((9,8)); p=list(g.getdata()); return ''.join('1' if p[r*9+c]>p[r*9+c+1] else '0' for r in range(8) for c in range(8))
count=collections.Counter(); dup=0
for i in (0,1):
    f=pq.ParquetFile(f'{i}.parquet')
    meta=json.loads(f.schema_arrow.metadata[b'huggingface']); NAMES=meta['info']['features']['label']['names']
    for b in f.iter_batches(batch_size=200):
        for r in b.to_pylist():
            k=NAMES[r['label']].lower()
            if count[k]>=850: continue
            try: im=Image.open(io.BytesIO(r['image']['bytes'])).convert('RGB')
            except Exception: continue
            h=dhash(im)
            if h in seen: dup+=1; continue
            seen.add(h); im.thumbnail((380,380)); im.save(f'img/{k}_{count[k]}.jpg',quality=88); count[k]+=1
print(dict(count),'duplicates skipped',dup)
