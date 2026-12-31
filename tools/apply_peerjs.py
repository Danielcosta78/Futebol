# Aplica o emparelhamento PeerJS ao build compilado
import pathlib
def rep(s,a,b):
    assert s.count(a)==1,(a,s.count(a))
    return s.replace(a,b)

# Mostra o botao de procurar adversario: esconde so o perfil e o ranking
def fix():
    p=pathlib.Path('assets/index-DH7GbyY6.js'); s=p.read_text(encoding='utf-8')
    s=s.replace('querySelectorAll(".online-lobby,[data-weekly-status],[data-ranked-club]")','querySelectorAll(\'.lobby-profile,[data-lobby="board"],[data-weekly-status],[data-ranked-club]\')')
    s=s.replace('<strong>FOOTBALL</strong><em>26</em>','<strong>FOOTBALL</strong>')
    p.write_text(s,encoding='utf-8')
    h=pathlib.Path('index.html'); h.write_text(h.read_text(encoding='utf-8').replace('?v=peerjs1','?v=peerjs3').replace('?v=peerjs2','?v=peerjs3'),encoding='utf-8')
    # Botao PLAY MATCH sempre visivel no telemovel: o cartao deixa de ter scroll proprio
    t=h.read_text(encoding='utf-8')
    if 'play-fix' not in t:
        h.write_text(t.replace('</head>','  <style id="play-fix">@media (max-width:900px){.match-card{max-height:none!important;overflow:visible!important}}</style>\n  </head>'),encoding='utf-8')

PM=r'''const NOVA_SLOT="nova26-dc78-futebol-mm1-",NOVA_SLOTS=8;
class NovaPeerQueue{
constructor(t){this.notify=t,this.url="peerjs",this.mode=window.Peer?"idle":"offline",this.run=0}
connect(){window.Peer&&(this.mode="idle",this.notify("change"))}
input(){}
sample(){return null}
label(){return this.mode==="offline"?"PeerJS unavailable · reload the page":this.mode==="queued"?"Waiting for another player who is searching":this.error||"Ready to search"}
send(t){t.t==="join"?this.search():t.t==="cancel"&&this.stop()}
search(){this.stop(!0),this.error=null,this.mode="queued",this.notify("queued"),this.claim(this.run,0)}
stop(t){this.run++,clearTimeout(this.timer),clearTimeout(this.lockTimer),this.locked=!1;for(const e of[this.host,this.guest])e?.destroy();this.host=this.guest=null,this.mode="idle",t||this.notify("change")}
giveUp(t){this.stop(!0),this.error=t,this.notify("limited")}
claim(t,e){
if(t!==this.run)return;
if(e>=NOVA_SLOTS){this.timer=setTimeout(()=>this.claim(t,0),3e3);return}
const i=this.host=new window.Peer(NOVA_SLOT+e);
i.on("open",()=>{t===this.run&&e>0&&this.probe(t,e)}),
i.on("connection",n=>{
const s=()=>{if(t!==this.run||this.locked){n.close();return}
this.locked=!0,this.lockTimer=setTimeout(()=>{this.locked=!1,n.close()},6e3);
n.on("data",r=>{r==="nova:go"&&t===this.run&&this.start(t,"home",i,n)}),n.send("nova:ok")};
n.open?s():n.on("open",s)}),
i.on("error",n=>{if(t!==this.run)return;
if(n.type==="unavailable-id"){i.destroy(),this.claim(t,e+1);return}
i.open||this.giveUp("Could not reach the PeerJS server. Try again.")}),
i.on("disconnected",()=>{t===this.run&&!i.destroyed&&i.open===!1&&i.reconnect()})}
probe(t,e){
if(t!==this.run)return;
this.guest?.destroy();
const i=this.guest=new window.Peer;
i.on("error",()=>{}),
i.on("open",()=>{for(let n=0;n<e;n++){const s=i.connect(NOVA_SLOT+n,{reliable:!0,serialization:"raw"});s?.on("data",r=>{r==="nova:ok"&&t===this.run&&!this.locked&&(this.locked=!0,s.send("nova:go"),this.start(t,"away",i,s))})}}),
this.timer=setTimeout(()=>this.probe(t,e),8e3+Math.random()*2e3)}
start(t,e,i,n){
if(t!==this.run)return;
clearTimeout(this.timer),clearTimeout(this.lockTimer);
const s=e==="home"?this.guest:this.host;
this.host=this.guest=null,this.run++,this.locked=!1,this.mode="idle",s?.destroy();
let r,o=!1;
const c={get readyState(){return n.open?"open":"closed"},get bufferedAmount(){return n.dataChannel?.bufferedAmount||0},send:h=>{n.send(h)},close:()=>{o=!0,setTimeout(()=>{n.close(),i.destroy()},500)}};
r=new HE((h,d)=>this.notify(h,d,r),h=>{this.notify("change"),h&&this.search()});
r.side=e,r.mode="setup",r.setupTimer=setTimeout(()=>r.fail("Opponent did not respond."),12e3),r.bind(c),
n.on("data",h=>{o||c.onmessage?.({data:h})}),
n.on("close",()=>{o||c.onclose?.()}),
n.on("error",()=>{o||c.onerror?.()}),
e==="home"&&i.disconnect(),
c.onopen?.()}
dispose(){this.stop(!0)}
}
'''
p=pathlib.Path('assets/index-DH7GbyY6.js'); s=p.read_text(encoding='utf-8')
if 'NovaPeerQueue' in s: fix(); raise SystemExit(0)
s=rep(s,'function GE(a,{notify:t,canStart:e}){',PM+'function GE(a,{notify:t,canStart:e}){')
s=rep(s,'ni=new Vg(t,l0)','ni=new NovaPeerQueue(l0)')
a=s.index('!t&&location.hostname.endsWith(".github.io")&&fetch(new URL("online-host.json"')
end='ni.connect(),dn())}).catch(()=>{}),'
b=s.index(end,a)+len(end)
s=s[:a]+'xt.root.querySelectorAll(".online-lobby,[data-weekly-status],[data-ranked-club]").forEach(e=>e.style.display="none"),'+s[b:]
a=s.index('const t=location.hostname.endsWith(".github.io")?""'); b=s.index(';',a)
s=s[:a]+s[b+1:]
for x,y in [('"CANCEL SEARCH":"FIND RANKED MATCH"','"CANCEL SEARCH":"FIND MATCH"'),
  ('(Cn?"Finding closest opponent… ":"")+ni.label()','ni.label()'),
  ('(wa?"FRIENDLY · ":"")+n.side','n.side'),
  ('" · UNRANKED FRIENDLY":" · VS "','" · ONLINE MATCH":" · VS "'),
  ('e?n+" · UNRANKED FRIENDLY":','e?n+" · ONLINE MATCH":')]:
    s=rep(s,x,y)
p.write_text(s,encoding='utf-8')
h=pathlib.Path('index.html'); t=h.read_text(encoding='utf-8')
t=rep(t,'<script type="module" crossorigin src="./assets/index-DH7GbyY6.js">','<script src="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js"></script>\n    <script type="module" crossorigin src="./assets/index-DH7GbyY6.js?v=peerjs1">')
h.write_text(t,encoding='utf-8')
fix()
