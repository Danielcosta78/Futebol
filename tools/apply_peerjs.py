# Temporario: extrai excertos do build e repoe este script a partir da main
import re,pathlib,subprocess as sp
def git(*a): return sp.run(['git',*a],check=True,capture_output=True,text=True,encoding='utf-8').stdout
git('fetch','--depth=1','origin','main')
s=git('show','FETCH_HEAD:assets/index-DH7GbyY6.js')
out=[]
for k,a,b,n in [(r'[=!]==?"fulltime"&&|type==="fulltime"|case"fulltime"',500,700,3),(r'case"play"|==="play"',300,700,3),(r'new [\w$]{1,4}\([^;]{0,80}matchLength',600,500,3),(r'_applyRatings\(\w,\w\)\{',0,800,1),(r'_looseBall\(\)\{',0,1500,1),(r'_aiTackles\(\w\)\{',0,900,1),(r'\.teams=',300,400,2)]:
    for m in list(re.finditer(k,s))[:n]:
        out.append(f'\n### {k} @{m.start()}\n{s[max(0,m.start()-a):m.start()+b]}')
pathlib.Path('tools/extract.txt').write_text(''.join(out)[:14000],encoding='utf-8')
pathlib.Path('tools/apply_peerjs.py').write_text(git('show','FETCH_HEAD:tools/apply_peerjs.py'),encoding='utf-8')
git('config','user.name','github-actions[bot]')
git('config','user.email','41898282+github-actions[bot]@users.noreply.github.com')
git('add','tools/extract.txt','tools/apply_peerjs.py')
git('commit','-m','Excertos do build e reposicao do script')
