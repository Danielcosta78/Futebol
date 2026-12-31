from pathlib import Path

BUNDLE = Path(__file__).resolve().parents[1] / "assets" / "index-DH7GbyY6.js"
s = BUNDLE.read_text(encoding="utf-8")

if "window.NovaCareerGame=" in s:
    raise SystemExit("Career engine bridge is already installed")


def replace_once(old: str, new: str) -> None:
    global s
    count = s.count(old)
    if count != 1:
        raise SystemExit(f"Expected exactly one engine anchor; found {count}: {old[:100]}")
    s = s.replace(old, new, 1)


# H is a hold-to-press input; leave the existing tackle, switch and pause keys unchanged.
replace_once('KeyG:"chip"}', 'KeyG:"chip",KeyH:"pressure"}')
replace_once('finesse:!1,chip:!1}', 'finesse:!1,chip:!1,pressure:!1}')
# The normal engine already assigns a second nearby defender when the ball carrier is
# under pressure. Let the new held input request that teammate press on demand.
replace_once('wh(i)&&(C=b.find', '(wh(i)||this._careerPress)&&(C=b.find')
# Never cancel the AI's best loose-ball interceptor merely because the human-controlled
# player might reach it first. The user still controls their own player; a teammate now
# responds instead of standing off.
replace_once('v&&o==="home"&&!this.autoplay&&e.passTeam!==o&&v!==this.controlledPlayer&&this._interceptTime(this.controlledPlayer,8.2,s)<b+.7&&(v=null)', '')
# Prevent the exhibition XI refresh from replacing career teams just before kickoff.
replace_once('if(!St||ge||bi||!a&&ke!=="menu")return;', 'if(window.__novaCareerLaunch||!St||ge||bi||!a&&ke!=="menu")return;')
# Expose a deliberately small bridge; all match simulation and rendering remain in Dw.
bridge = r'''window.NovaCareerGame={
ready:()=>!!(Ki?.ready&&St&&xt),
start(home,away){if(!Ki?.ready||ke!=="menu")return false;window.__novaCareerLaunch=true;try{of(Cr(home),Cr(away));xt.setCompetition?.("CAREER");Lr();return true}finally{window.__novaCareerLaunch=false}},
applyLineups(home,away){if(!St||!(ke==="playing"||ke==="paused"))return false;of(Cr(home),Cr(away));return true},
setPressure(value){if(St)St._careerPress=!!value},
pause(){if(ke==="playing")uc(true)},
resume(){if(ke==="paused")uc(false)},
returnToMenu(){if(xt){xt.setCompetition?.(null);dc()}},
onFulltime:null
};
'''
replace_once('oA();', bridge + 'oA();')
replace_once('xt.showFullTime?.(rf(),ge?hA():{});break}}', 'xt.showFullTime?.(rf(),ge?hA():{});window.NovaCareerGame?.onFulltime?.({home:St.state.score.home,away:St.state.score.away});break}}')
BUNDLE.write_text(s, encoding="utf-8")
print(f"Patched {BUNDLE}")
