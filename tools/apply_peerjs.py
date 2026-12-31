# Temporario: liga a carreira ao motor 3D na branch modo-carreira e repoe este script
import re,pathlib,subprocess as sp
def git(*a): return sp.run(['git',*a],check=True,capture_output=True,text=True,encoding='utf-8').stdout
def rep(s,a,b):
    assert s.count(a)==1,(a,s.count(a))
    return s.replace(a,b)
git('config','user.name','github-actions[bot]')
git('config','user.email','41898282+github-actions[bot]@users.noreply.github.com')
# repor o script original na peerjs
git('fetch','--depth=1','origin','main')
pathlib.Path('tools/apply_peerjs.py').write_text(git('show','FETCH_HEAD:tools/apply_peerjs.py'),encoding='utf-8')
git('add','tools/apply_peerjs.py')
git('commit','-m','Repor script')
git('fetch','--depth=1','origin','modo-carreira')
git('checkout','-B','tmp','FETCH_HEAD')
p=pathlib.Path('assets/index-DH7GbyY6.js');s=p.read_text(encoding='utf-8')
s=rep(s,'this._started=!0,this.state.paused=!1)}reset(){','this._started=!0,this.state.paused=!1,window.__career?.start(this))}reset(){')
s=rep(s,'this._emit({type:"fulltime",score:{...t.score},stats:t.stats})','window.__career?.finish(t.score),this._emit({type:"fulltime",score:{...t.score},stats:t.stats})')
p.write_text(s,encoding='utf-8')
h=pathlib.Path('index.html');t=h.read_text(encoding='utf-8')
t=rep(t,'<script type="module"','<script src="./career-bridge.js"></script>\n    <script type="module"')
h.write_text(t.replace('?v=peerjs3','?v=career1'),encoding='utf-8')
pathlib.Path('career-bridge.js').write_text(r'''// Liga o modo carreira ao jogo 3D (so com ?career=1)
(()=>{
if(!/[?&]career=1/.test(location.search))return;
let M;try{M=JSON.parse(localStorage.getItem('nova-career-match'))}catch(e){}
if(!M)return;
const box=(html)=>{let d=document.getElementById('career-box');if(!d){d=document.createElement('div');d.id='career-box';d.style.cssText='position:fixed;top:6px;left:50%;transform:translateX(-50%);z-index:99999;background:#0a8f5b;color:#fff;padding:7px 12px;border-radius:10px;font:600 12px system-ui;white-space:nowrap';document.body.appendChild(d)}d.innerHTML=html;d.hidden=false;return d};
addEventListener('DOMContentLoaded',()=>box('Carreira: '+M.home.name+' vs '+M.away.name+' · carrega em PLAY MATCH'));
window.__career={
start(g){const d=document.getElementById('career-box');if(d)d.hidden=true;
for(const side of ['home','away']){Object.assign(g.teams?.[side]||{},{name:M[side].name,short:M[side].short});
g._teamPlayers[side].forEach((p,i)=>{const f=1+((M[side].r[i]||65)-68)*.006;for(const k of ['pace','skill','strength'])p[k]=p.baseAbilities[k]*f})}},
finish(sc){localStorage.setItem('nova-career-result',JSON.stringify({k:M.round,s:[sc.home,sc.away]}));box('<a href="./carreira.html" style="color:#fff">Fim: '+sc.home+'-'+sc.away+' · Voltar à carreira ›</a>')}
};
})();
''',encoding='utf-8')
c=pathlib.Path('carreira.html');t=c.read_text(encoding='utf-8')
t=rep(t,'onclick="kick()">JOGAR','onclick="kick3d()">JOGAR')
t=re.sub(r'<div id="m">.*?\n<script>','<script>',t,flags=re.S)
js=r'''
function kick3d(){const f=next(),o=S.clubs[f[0]==S.me?f[1]:f[0]],t=c=>({name:c.n,short:c.n.split(' ').pop().slice(0,3).toUpperCase(),r:xi(c).map(p=>p.r)});localStorage.setItem('nova-career-match',JSON.stringify({round:S.year+'-'+S.round,home:t(me()),away:t(o)}));localStorage.removeItem('nova-career-result');location.href='./index.html?career=1'}
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}draw();
function pickup(){try{const r=JSON.parse(localStorage.getItem('nova-career-result'));if(S&&r&&r.k==S.year+'-'+S.round){localStorage.removeItem('nova-career-result');play(r.s)}}catch(e){}}
pickup();addEventListener('pageshow',pickup);
</script></body></html>
'''
i=t.index('\nconst F=[[34,101]')
c.write_text(t[:i]+js,encoding='utf-8')
git('add','index.html','career-bridge.js','carreira.html','assets/index-DH7GbyY6.js')
git('commit','-m','Carreira ligada ao jogo 3D')
git('push','origin','HEAD:modo-carreira')
git('checkout','peerjs')
