import json,glob,os
best=None
for f in glob.glob(os.path.expanduser('~/.claude/projects/*/*.jsonl')):
    for line in open(f):
        if 'def zoneAt' not in line and 'export function zoneAt' not in line: continue
        try: d=json.loads(line)
        except: continue
        c=(d.get('message') or {}).get('content')
        if isinstance(c,list):
            for x in c:
                cmd=(x.get('input') or {}).get('command','') if isinstance(x,dict) else ''
                if 'export function zoneAt' in cmd and "python3 - <<'E'" in cmd and 'recover' not in cmd: best=cmd
print(bool(best))
if best:
    body=best.split("python3 - <<'E'\n",1)[1].split("\nE\nfor f in",1)[0]
    body=body.replace('i=s.index("};\\n\\n/* ---------- the player\'s cell")','i=s.index("};\\n",s.index("leviathan:"))')
    open(os.path.expanduser('~/t/step3.py'),'w').write(body)
