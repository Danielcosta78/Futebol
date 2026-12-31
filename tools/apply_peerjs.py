# Temporario: extrai excertos do build e repoe este script a partir da main
import re,pathlib,subprocess as sp
def git(*a): return sp.run(['git',*a],check=True,capture_output=True,text=True,encoding='utf-8').stdout
git('fetch','--depth=1','origin','main')
s=git('show','FETCH_HEAD:assets/index-DH7GbyY6.js')
out=[];seen=[]
for k,n in [(r'PLAY MATCH',3),(r'KeyW',2),(r'KeyK',2),(r'full[- ]?time',4),(r'startMatch|startGame|beginMatch',4),(r'[Kk]ick[Oo]ff\(',3),(r'score\[0\]|score\.home|homeScore',3),(r'loose',4),(r'[Cc]hase',4),(r'[Pp]ress(ing|ure)\b',4)]:
    c=0
    for m in re.finditer(k,s):
        i=m.start()
        if any(abs(i-j)<600 for j in seen): continue
        seen.append(i);out.append(f'\n### {k} @{i}\n{s[max(0,i-200):i+400]}');c+=1
        if c>=n: break
pathlib.Path('tools/extract.txt').write_text(''.join(out)[:18000],encoding='utf-8')
pathlib.Path('tools/apply_peerjs.py').write_text(git('show','FETCH_HEAD:tools/apply_peerjs.py'),encoding='utf-8')
git('config','user.name','github-actions[bot]')
git('config','user.email','41898282+github-actions[bot]@users.noreply.github.com')
git('add','tools/extract.txt','tools/apply_peerjs.py')
git('commit','-m','Excertos do build e reposicao do script')
