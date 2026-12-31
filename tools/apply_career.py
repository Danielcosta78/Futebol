# Aplica ao build compilado: pressão, bola solta e ligação ao modo carreira (assets/career.js)
import pathlib
p=pathlib.Path('assets/index-DH7GbyY6.js'); s=p.read_text(encoding='utf-8')
if 'NovaCareer' in s: raise SystemExit('já aplicado')
def rep(a,b):
    global s
    assert s.count(a)==1,(a,s.count(a))
    s=s.replace(a,b)

# --- controlo PRESSÃO (tecla F, botão no ecrã, RB no comando) ---
# F já é "run" com bola; sem bola, segurar F = pressão
rep('KeyT:"finesse",KeyG:"chip"}','KeyT:"finesse",KeyG:"chip",KeyF:"press"}')
rep('jockey:!1,finesse:!1,chip:!1},this.context="attack"','jockey:!1,finesse:!1,chip:!1,press:!1},this.context="attack"')
rep('i!=="sprint"&&i!=="jockey"&&this.edges.add(i)','i!=="sprint"&&i!=="jockey"&&i!=="press"&&this.edges.add(i)')
rep('i[n==="sprint"||n==="jockey"?n:`${n}Held`]=!0','i[n==="sprint"||n==="jockey"||n==="press"?n:`${n}Held`]=!0')
rep('n[5]&&(t.finesse=!0)','n[5]&&(t.finesse=!0),n[5]&&this.context==="defend"&&(t.press=!0)')
rep('OE=["sprint","jockey","chip","finesse",','OE=["sprint","jockey","chip","finesse","press",')
rep('<button type="button" class="touch-button pad-skill" data-action="skill"><b>SKILL</b></button>',
    '<button type="button" class="touch-button pad-skill" data-action="skill"><b>SKILL</b></button>\n              <button type="button" class="touch-button pad-press" data-action="press"><b>PRESS</b></button>')

# corre atrás do portador (ou da bola solta) e faz o desarme quando chega
rep('_standTackle(t){','''_press(o,t){const b=this.ball,h=b.holder,g=this._t1;if(h){g.copy(h.position).addScaledVector(h.velocity,.22),Lt(o.position,h.position)>2.2?g.z+=.7*h.attackDirection:g.copy(b.position)}else this._interceptTime(o,Qe.sprint*o.pace,g);const d=Lt(o.position,g),v=(o.stamina>.05?Qe.sprint*1.03:Qe.run)*o.pace;ce(o.position,g,this._t2),o.desired.copy(this._t2).multiplyScalar(Math.min(v,d*6+(h?Math.hypot(h.velocity.x,h.velocity.z):1.5))),d>.3&&Pi(o.facing,this._t2,14,t).normalize(),o.sprinting=d>2,o.stamina=st(o.stamina+(o.sprinting?-.06:.04)*t,0,1),(this._pressUntil??={})[o.team]=this.state.elapsed+.2,h&&!h.isGoalkeeper&&!o.act&&Lt(o.position,b.position)<1.6&&o.facing.dot(h.facing)<.8&&Math.random()<1-Math.exp(-9*t)&&this._standTackle(o)}_standTackle(t){''')
rep('else if(c){const M=!!l.sprint&&!l.jockey','else if(c&&l.press&&!o.hasBall&&!n.inHands&&!this.setPiece&&this.state.phase==="playing"&&(!s||s.team!==o.team))this._press(o,t),p=10,o.assistBall=!s;else if(c){const M=!!l.sprint&&!l.jockey')

# segundo homem ajuda na pressão (quando carregas em PRESS ou no próprio meio-campo)
rep('wh(i)&&(C=b.find(A=>A!==E&&!this._manual(A)&&Lt(A.position,n)<3.8)??null)',
    '(wh(i)||u<0||(this._pressUntil?.[o]??0)>this.state.elapsed)&&(C=b.find(A=>A!==E&&!this._manual(A)&&Lt(A.position,n)<((this._pressUntil?.[o]??0)>this.state.elapsed?14:wh(i)?3.8:9))??null)')
rep('st(1.15+I.animSpeed*.18,1.15,2.5)','st(.85+I.animSpeed*.14,.85,1.9)')

# --- bola solta ---
# só deixa a bola para o jogador controlado se ele estiver mesmo a ir buscá-la
rep('v!==this.controlledPlayer&&this._interceptTime(this.controlledPlayer,8.2,s)<b+.7&&(v=null)}let D=null;',
    'v!==this.controlledPlayer&&this._heading(this.controlledPlayer)&&this._interceptTime(this.controlledPlayer,8.2,s)<b+.7&&(v=null)}let V=null;if(!i&&!this.setPiece&&!e.shotTeam&&!e.intendedReceiver&&Math.hypot(e.velocity.x,e.velocity.z)<6){let b=1/0;for(const A of c){if(A===v||A.isGoalkeeper||A.stun>0||A.act||this._manual(A))continue;const R=this._interceptTime(A,8.2*A.pace,s);R<b&&(b=R,V=A)}}let D=null;')
rep('_runTactics(t){','_heading(t){const e=this.ball.position;return t.velocity.x*(e.x-t.position.x)+t.velocity.z*(e.z-t.position.z)>2.5*Lt(t.position,e)}_runTactics(t){')
rep('if(b.chasing=b===v,','if(b.chasing=b===v||b===V,')
rep('if(b===v){if(b.rescue){','if(b===V){this._interceptTime(b,8.2*b.pace,s),b.target.set(s.x,0,s.z);continue}if(b===v){if(b.rescue){')
# sem tocar no joystick, o teu jogador apanha a bola solta perto dele
rep('(n.intendedReceiver===o||n.passTeam===o.team&&o.chasing||o.rescue)){',
    '(n.intendedReceiver===o||n.passTeam===o.team&&o.chasing||o.rescue||f<.05&&n.lastTouch!==o&&!n.intendedReceiver&&Lt(o.position,n.position)<9)){')
# sprint para bolas soltas e para pressionar
rep('(o.rescue||o.pouncing?Qe.sprint:kw(C,M,D))','(o.rescue||o.pouncing||!n.holder&&o.chasing||o.pressing&&M>2.5?Qe.sprint:kw(C,M,D))')

# --- ligação ao modo carreira ---
rep('if(!St||ge||bi||!a&&ke!=="menu")return;','if(!St||ge||bi||window.NovaCareer?.active||!a&&ke!=="menu")return;')
rep('function Lr(){','function Lr(){if(window.NovaCareer?.locked())return;')
rep('ge?hA():{})','ge?hA():window.NovaCareer?.active?window.NovaCareer.fulltime(St):{})')
rep('a("continue",()=>{ge&&xa()})','a("continue",()=>{window.NovaCareer?.active?dc():ge&&xa()})')
rep('function dc(){if(bi){ty();return}','function dc(){if(bi){ty();return}window.NovaCareer?.active&&window.NovaCareer.leave();')
assert s.rstrip().endswith('oA();')
s=s.rstrip()[:-5]+'window.NovaGame={get St(){return St},get xt(){return xt},get Ki(){return Ki},get Ai(){return Ai},get phase(){return ke},setTeams:of,play:Lr,pause:uc,showMenu:dc};oA();\n'
p.write_text(s,encoding='utf-8')

c=pathlib.Path('assets/index-DtSQyTBC.css'); c.write_text(c.read_text(encoding='utf-8')+'\n.pad-press{display:none;right:162px;bottom:147px;width:66px;height:66px;border-color:#ff6b6bcc;background:#a3202f66}.pad-press b{font-size:10px}.nova-app.ctx-defend .pad-press{display:block}\n',encoding='utf-8')
h=pathlib.Path('index.html'); t=h.read_text(encoding='utf-8')
a='<script type="module" crossorigin src="./assets/index-DH7GbyY6.js?v=peerjs3"></script>'; assert a in t
t=t.replace(a,'<script src="./assets/career.js?v=1"></script>\n    <script type="module" crossorigin src="./assets/index-DH7GbyY6.js?v=career1"></script>')
t=t.replace('href="./assets/index-DtSQyTBC.css"','href="./assets/index-DtSQyTBC.css?v=career1"')
h.write_text(t,encoding='utf-8')
