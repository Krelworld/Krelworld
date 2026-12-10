// Writes story.json: the whole story, five jobs, played the way a player would (owner, 9 Dec, Model B).
// The marker is followed, the fist is the real button, the pour and the robbery are the big button.
const fs = require("fs"), path = require("path");
const S = [];
const shot = (name) => S.push({ do: "shot", name });
const wait = (s) => S.push({ do: "wait", s });
const state = () => S.push({ do: "eval", ms: 200, js: "const j=sc.jobs,n=window.__qaNext&&window.__qaNext();const vis=(id)=>{const e=document.getElementById(id);return e&&!e.hidden&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'};return 'job='+(j?j.id:'none')+' marker='+(n?n.id:'none')+' plan=['+(vis('plan')?document.getElementById('plan').textContent:'')+'] card=['+(vis('jobCard')?document.getElementById('jobCard').textContent:'')+'] big=['+(vis('act')?document.getElementById('act').textContent:'')+'] hint=['+(vis('actHint')?document.getElementById('actHint').textContent:'')+'] £'+sc.pc.money+' hp='+Math.round(sc.pc.hp??-1)+' wanted='+sc.s.stadium.wanted.length+' phase='+sc.s.match.phase+' t='+Math.round(sc.s.tick/60)" });
// Press the fist (the real button, pointer down and up) up to n times, stopping when the man is out.
const fight = (id, n) => S.push({ do: "eval", ms: 300, js: `return new Promise(r=>{let k=0;const b=document.getElementById('combatBtn');const out=()=>{const m=sc.s.actors['${id}'];return !m||m.dead||!!m.effects.ko};const t=setInterval(()=>{if(out()||k>=${n}){clearInterval(t);r('${id} out='+out()+' after '+k+' presses')}else{k++;b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:1}));setTimeout(()=>{b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}))},90)}},500)})` });
// (A press every half second: at one every 0.7 s the script lost the three-man fight one time in about nine, and
// has no hands for the card that follows. A probe of six fights at 0.7 s: six won, lowest health 52. 10 Dec.)
// Press the fist while any of these men is up (whoever he is squared up to), up to n presses.
// (He walks up to the nearest of them still standing and swings; once they are all down it does nothing at all, so
// rounds left over cannot walk him off to the next job's marker and stand him there with his hands down. Film 6.)
const fightAny = (ids, n) => S.push({ do: "eval", ms: 300, js: `return new Promise(r=>{let k=0,w=0;const b=document.getElementById('combatBtn');const ids=${JSON.stringify(ids)};const up=()=>ids.map(id=>sc.s.actors[id]).filter(m=>m&&!m.dead&&!m.effects.ko);const t=setInterval(()=>{const men=up(),pc=sc.pc;if(!men.length||(sc.jobs&&sc.jobs.id==='watch')||k>=${n}||w>24||sc.s.stadium.ending){clearInterval(t);r('${ids.join("+")} out='+!men.length+' after '+k+' presses hp='+(sc.s.stadium.health??'full'));return}const m=men.sort((p,q)=>Math.hypot(p.x-pc.x,p.y-pc.y)-Math.hypot(q.x-pc.x,q.y-pc.y))[0],d=Math.hypot(m.x-pc.x,m.y-pc.y);if(d>1.7){w++;if(!sc.walkTo)sc.walkTo={x:m.x-0.9,y:m.y,path:[],pathAt:0};return}k++;b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:1}));setTimeout(()=>{b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}))},90)},500)})` });
// The job's men (the one with the name and the lads with him), whoever they are: read in the page (jobs.ts menOf).
const GANG = "(()=>{const j=sc.jobs;if(!j)return [];const own=j.id==='tea'?[j.minder]:j.id==='in'?[j.mark]:j.id==='bomb'?(j.firm||[]):j.id==='ref'?(j.refs||[]):j.id==='arm'?[j.hammer]:[];return own.concat((j.lads&&j.lads[j.id])||[])})()";
const fightGang = (n) => S.push({ do: "eval", ms: 300, js: `return new Promise(r=>{let k=0,w=0;const b=document.getElementById('combatBtn');const job=sc.jobs&&sc.jobs.id;const ids=${GANG};const up=()=>ids.map(id=>sc.s.actors[id]).filter(m=>m&&!m.dead&&!m.effects.ko);const t=setInterval(()=>{const men=up(),pc=sc.pc;if(!men.length||!sc.jobs||sc.jobs.id!==job||k>=${n}||w>24||sc.s.stadium.ending){clearInterval(t);r(job+' gang '+ids.length+' left='+men.length+' after '+k+' presses hp='+(sc.s.stadium.health??'full')+' hand='+(pc.hand?sc.s.items[pc.hand].def:'-'));return}const m=men.sort((p,q)=>Math.hypot(p.x-pc.x,p.y-pc.y)-Math.hypot(q.x-pc.x,q.y-pc.y))[0],d=Math.hypot(m.x-pc.x,m.y-pc.y);if(d>1.7){w++;if(!sc.walkTo)sc.walkTo={x:m.x-0.9,y:m.y,path:[],pathAt:0};return}w=0;k++;b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:1}));setTimeout(()=>{b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}))},90)},500)})` });
const gangFight = (rounds, tag) => { for (let i = 0; i < rounds; i++) { fightGang(3); shot(`${tag}-${i}`); } fightGang(70); };
// Kev's call: up, a line or two in, and then left to run (a player who listens).
const call = (tag) => { S.push({ do: "eval", ms: 200, js: "return new Promise(r=>{let n=0;const t=setInterval(()=>{n++;const c=document.querySelector('#app > .call');if(c||n>40){clearInterval(t);r('call up='+!!c+' after '+n*250+'ms')}},250)})" }); wait(1.6); shot(`${tag}-call-1`); wait(4.5); shot(`${tag}-call-2`); S.push({ do: "eval", ms: 200, js: "return new Promise(r=>{let n=0;const t=setInterval(()=>{n++;const c=document.querySelector('#app > .call');if(!c||n>200){clearInterval(t);r('call over after '+n*250+'ms')}},250)})" }); wait(0.7); state(); shot(`${tag}-the-job`); };
const brawl = (ids, rounds, tag) => { for (let i = 0; i < rounds; i++) { fightAny(ids, 3); if (i % 3 === 0) shot(`${tag}-${i}`); } };
const settle = () => S.push({ do: "eval", ms: 300, js: "return new Promise(r=>{let n=0,c=0;const t=setInterval(()=>{n++;c=(!sc.sceneOn&&!sc.cine&&!sc.jobsView.busy)?c+1:0;if(c>=6||n>160){clearInterval(t);r('settled after '+n*250+'ms')}},250)})" });

wait(2.5); shot("01-match-name");
call("02"); settle();
wait(1.5); state(); shot("03-on-the-job");
// Job 1: to the marker (the men at the machine). They start it.
S.push({ do: "follow", max: 14, r: 2.6 });
S.push({ do: "until", event: "struck", max: 12, every: 1 }); state(); shot("04-they-swing-first");
gangFight(5, "05-fight");
wait(1.2); state(); shot("06-gang-down");
S.push({ do: "follow", max: 12, r: 1.2 }); wait(0.6); state(); shot("07-at-the-hatch");
S.push({ do: "act" });
S.push({ do: "until", event: "scheme_play", max: 10 }); wait(1.2); shot("08-payoff-1");
wait(2.6); shot("09-payoff-2"); wait(2.8); shot("10-payoff-3"); wait(2.6); shot("11-payoff-4");
S.push({ do: "eval", ms: 200, js: "return new Promise(r=>{let n=0;const t=setInterval(()=>{n++;if(!sc.sceneOn||n>80){clearInterval(t);r('scene over after '+n*250+'ms')}},250)})" });
wait(0.9); state(); shot("12-job-passed");
call("13"); settle(); wait(1); state(); shot("14-on-job-two");
// Job 2: the marker is the man with the money.
S.push({ do: "follow", max: 30, r: 2.6 }); wait(0.8); state(); shot("15-the-man-with-the-money");
S.push({ do: "until", event: "struck", max: 12, every: 1 }); state(); shot("15b-they-swing-first");
gangFight(5, "16-fight");
wait(1.5); state(); shot("17-mark-down");
S.push({ do: "follow", max: 10, r: 0.8 }); wait(0.5); state(); shot("18-over-him");
S.push({ do: "option", match: "Take", ifNotStep: "del" }); wait(1.5); state(); shot("19-robbed");
S.push({ do: "follow", max: 30, r: 1.6 }); wait(0.6); state(); shot("20-at-del");
S.push({ do: "act" }); wait(1.2); shot("21-del-shop");
S.push({ do: "click", sel: "[data-buy=ticket]" }); wait(1); S.push({ do: "close" }); wait(0.6); state(); shot("22-ticket");
S.push({ do: "follow", max: 40, r: 1.6 }); wait(0.8); state(); shot("23-at-the-turnstile");
S.push({ do: "act" }); wait(1.5); state();
S.push({ do: "eval", ms: 200, js: "return new Promise(r=>{let n=0;const t=setInterval(()=>{n++;const j=sc.jobs;if((j&&j.id==='watch')||n>160){clearInterval(t);r('job='+(j&&j.id)+' after '+n*250+'ms admitted='+sc.s.stadium.admitted+' at '+sc.pc.x.toFixed(1)+','+sc.pc.y.toFixed(1))}else{const q=window.__qaNext&&window.__qaNext();if(q&&q.at&&!sc.walkTo)sc.walkTo={x:q.at.x,y:q.at.y-3,path:[],pathAt:0,until:performance.now()+20000}}},250)})" });
shot("24-in"); wait(0.9); shot("24b-job-passed"); wait(1.6); state(); shot("25-seated");
const untilJob = (id, max) => S.push({ do: "eval", ms: 200, js: `return new Promise(r=>{let n=0;const t=setInterval(()=>{n++;const j=sc.jobs;if((j&&j.id==='${id}')||n>${max * 4}){clearInterval(t);const m=sc.s.match;r('job='+(j&&j.id)+' after '+n*250+'ms score='+m.score+' phase='+m.phase+' bars='+document.body.classList.contains('setpiece'))}},250)})` });
const untilStep = (step, max) => S.push({ do: "eval", ms: 200, js: `return new Promise(r=>{let n=0;const t=setInterval(()=>{n++;const j=sc.jobs;if((j&&(j.step==='${step}'||j.id!=='watch'))||n>${max * 4}){clearInterval(t);r('step='+(j&&j.step)+' after '+n*250+'ms')}},250)})` });
const cards = () => { call(`c${S.length}`); settle(); wait(0.8); state(); };
// Act 1: kick-off, Portugal score, the punch and the stamp, England level.
S.push({ do: "until", event: "fb_kickoff", max: 400, every: 3 }); wait(1); state(); shot("27-kick-off");
untilStep("powder", 30); wait(0.6); state(); shot("29-bars-your-powder");
S.push({ do: "until", event: "fb_assault", max: 40, every: 1 }); shot("30-the-punch"); wait(1.5); shot("31-after-the-punch");
S.push({ do: "until", event: "fb_headstamp", max: 60, every: 1 }); shot("32-the-stamp"); wait(1.5); state(); shot("33-after-the-stamp");
S.push({ do: "until", event: "job_cue", max: 30, every: 1 }); shot("34a-goal-mouth"); wait(0.5); shot("34b-he-hits-it"); S.push({ do: "until", event: "fb_goal", max: 20, every: 1 }); shot("34c-in"); wait(0.8); state(); shot("34-england-score");
untilJob("bomb", 20); cards(); shot("35-on-job-three");
// Job 3: the hatch on the concourse, and Portugal's firm at it.
S.push({ do: "follow", max: 20, r: 2.6 }); wait(0.6); state(); shot("36-the-firm");
S.push({ do: "until", event: "struck", max: 12, every: 1 }); state(); shot("37-they-start-it");
gangFight(7, "38-firm");
wait(1); state(); shot("39-firm-down");
// (Their ball is on the man who brought it: the marker is on him, and the big button takes it. 10 Dec.)
S.push({ do: "follow", max: 12, r: 0.8 }); wait(0.5); state(); shot("39b-over-the-man-with-the-ball");
S.push({ do: "act" }); wait(1.2);
// (The button is the nearest pile's: with one of his lads down on top of him, the first press took the lad's pockets,
// the second took the ball, and nothing dropped it. Film 27.)
for (let i = 0; i < 2; i++) { S.push({ do: "follow", ifStep: "ball", max: 6, r: 0.8 }); S.push({ do: "act", ifStep: "ball" }); S.push({ do: "wait", ifStep: "ball", s: 1.2 }); }
state(); shot("39c-their-ball");
S.push({ do: "follow", max: 12, r: 0.9 }); wait(0.6); state(); shot("40-at-the-hatch");
S.push({ do: "act" }); wait(0.4); shot("41-down-the-hatch"); wait(1.4); state(); shot("42-cut-to-seat");
S.push({ do: "until", event: "fb_ball_ticking", max: 30, every: 1 }); wait(1.5); state(); shot("43-ticking"); wait(2.5); shot("44-ticking-2");
S.push({ do: "until", event: "fb_ball_exploded", max: 20, every: 1 }); shot("45-blast"); wait(0.8); shot("46-blast-2"); wait(1.5); state(); shot("47-after-blast");
S.push({ do: "until", event: "job_cue", max: 30, every: 1 }); shot("48a-goal-mouth"); S.push({ do: "until", event: "fb_goal", max: 20, every: 1 }); shot("48c-in"); wait(0.8); state(); shot("48-two-nil");
untilJob("ref", 20); cards(); shot("49-on-job-four");
// Job 4: half-time. The officials are at the concourse bar.
S.push({ do: "follow", max: 20, r: 2.6 }); wait(0.6); state(); shot("50-officials-at-the-bar");
S.push({ do: "until", event: "struck", max: 12, every: 1 }); state(); shot("51-the-linesmen-start-it");
gangFight(4, "52-officials");
wait(0.6); state(); shot("55-referee-down");
untilStep("second", 12); wait(1.2); state(); shot("56-new-referee");
S.push({ do: "until", event: "fb_kickoff", max: 30, every: 2 }); wait(1.2); state(); shot("57-second-half");
// (The pay-off: England's man butts one of theirs in front of the new referee, who gives nothing. 10 Dec.)
S.push({ do: "until", event: "fb_assault", max: 25, every: 1 }); shot("57b-the-headbutt"); wait(1.6); state(); shot("57c-nothing-given"); untilStep("blind", 12); wait(1.2); state(); shot("57d-no-whistle"); untilStep("throw", 8); wait(1.2); state(); shot("57e-the-throw");
untilJob("arm", 30); cards(); shot("58-on-job-five");
// Job 5: the man with the hammer; then the hammer over the hoarding to England's man at the throw.
S.push({ do: "follow", max: 20, r: 2.6 }); wait(0.6); state(); shot("59-the-man-with-the-hammer");
S.push({ do: "until", event: "struck", max: 12, every: 1 }); state(); shot("60-they-start-it");
gangFight(4, "61-hammer-man");
wait(1); state(); shot("62-hammer-man-down");
S.push({ do: "follow", max: 8, r: 0.8 }); wait(0.5); state(); shot("63-over-him");
S.push({ do: "act" }); wait(1.2); state(); shot("64-got-the-hammer");
S.push({ do: "follow", max: 25, r: 1.2 }); wait(0.8); state(); shot("65-at-the-hoarding");
S.push({ do: "act" }); wait(0.5); shot("66-hammer-given"); wait(1.5); state(); shot("67-cut-to-seat");
S.push({ do: "until", event: "fb_stabbed", max: 40, every: 1 }); shot("68-the-hammer"); wait(1.5); state(); shot("69-after-the-hammer");
S.push({ do: "until", event: "script_flee", max: 40, every: 1 }); wait(0.8); shot("70-they-run"); wait(1.2); state(); shot("71-they-run-2");
S.push({ do: "until", event: "job_cue", max: 30, every: 1 }); shot("72a-goal-mouth"); S.push({ do: "until", event: "fb_goal", max: 20, every: 1 }); shot("72c-in"); wait(0.8); state(); shot("72-three-nil");
S.push({ do: "until", event: "fb_match_end", max: 60, every: 2 }); wait(1.5); state(); shot("73-full-time");
// The win's own scene (the pitch fills, and it turns): seen for a while, then a tap ends it, as a player's would.
wait(7); shot("73b-the-pitch-fills"); wait(7); shot("73c-and-it-turns");
S.push({ do: "eval", ms: 200, js: "document.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,pointerId:1}));return 'tapped'" });
S.push({ do: "eval", ms: 200, js: "return new Promise(r=>{let n=0;const t=setInterval(()=>{n++;const e=document.getElementById('jobEnd');if((e&&!e.hidden)||n>240){clearInterval(t);r('bill up='+(e&&!e.hidden)+' after '+n*250+'ms: '+(e?e.innerText.replace(/\\n+/g,' | '):''))}},250)})" });
wait(0.8); shot("74-the-bill");
S.push({ do: "click", sel: "[data-job=on]" }); wait(5); state(); shot("75-the-evening"); wait(8); shot("76-the-evening-2"); wait(10); shot("77-the-evening-3"); wait(12); shot("78-the-evening-4");
const out = { name: "story", seed: "story-1", query: "story", evening: true, film: true, about: "The story of jobs, all five (owner, 9 and 10 Dec, Model B): the bag in England's tea; into the ground; a bomb on the pitch; the referee; something for England to hit with; the bill.", everyMs: 15000, maxShots: 260, steps: S };
fs.writeFileSync(path.join(__dirname, "story.json"), JSON.stringify(out, null, 1));
// The same play as far as the firm, and then he takes it: battered at the hatch, and the job again from beside them
// (the retry point moves up to a job's men when he first reaches them: jobs.ts nearSave). 10 Dec.
{
  const k = S.findIndex((x) => x.do === "shot" && x.name === "37-they-start-it"), T = S.slice(0, k + 1);
  // (Hands down: the gang's lads cost half what they did, and it takes them a while now.)
  const where = "const pc=sc.pc,f=['job_firm0','job_firm1','job_firm2','job_firm3','job_firm4'].map(id=>sc.s.actors[id]).filter(Boolean);return 'seated='+!!pc.seated+' nearest firm '+Math.min(...f.map(a=>Math.hypot(a.x-pc.x,a.y-pc.y))).toFixed(1)+' m, job='+(sc.jobs?sc.jobs.id:'none')+' ending='+(sc.s.stadium.ending?sc.s.stadium.ending.kind:'none')";
  T.push({ do: "eval", ms: 300, js: "return new Promise(r=>{let n=0;const t=setInterval(()=>{n++;const e=sc.s.stadium.ending;if(e||n>480){clearInterval(t);r('ending='+(e&&e.kind)+' after '+n*250+'ms')}},250)})" });
  T.push({ do: "wait", s: 3.5 }, { do: "shot", name: "r1-battered" }, { do: "click", sel: "#deadWays button[data-cp]" }, { do: "wait", s: 1.2 }, { do: "eval", ms: 200, js: where }, { do: "shot", name: "r2-back-beside-them" }, { do: "wait", s: 4 }, { do: "eval", ms: 200, js: where }, { do: "shot", name: "r3-on-the-job-again" });
  fs.writeFileSync(path.join(__dirname, "story-retry3.json"), JSON.stringify({ ...out, name: "story-retry3", evening: false, about: "The story: battered by the firm on the third job, and the job again from beside them, not from his seat.", steps: T, everyMs: 600000, maxShots: 80 }, null, 1));
}
console.log(S.length, "steps");
