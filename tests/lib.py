import os
os.chdir(os.path.expanduser('~/cellgame'))
class F:
    def __init__(f,p): f.p=p; f.s=open(p).read(); f.bad=[]
    def r(f,a,b):
        if a not in f.s: f.bad.append(a[:100])
        else: f.s=f.s.replace(a,b,1)
    def cut(f,a,b,new): i=f.s.index(a); j=f.s.index(b,i); f.s=f.s[:i]+new+f.s[j:]
    def save(f):
        for b in f.bad: print('MISSING',f.p,b)
        open(f.p,'w').write(f.s)
