// Writes story-slice.json: the story's first five minutes played the way a player would (owner, 9 Dec, Model B).
// The marker is followed, the fist is the real button, the pour and the robbery are the big button.
const fs = require("fs"), path = require("path");
const S = [];
const shot = (name) => S.push({ do: "shot", name });
const wait = (s) => S.push({ do: "wait", s });
const state = () => S.push({ do: "eval", ms: 200, js: "const j=sc.jobs,n=window.__qaNext&&window.__qaNext();const vis=(id)=>{const e=document.getElementById(id);return e&&!e.hidden&&getComputedStyle(e).display!=='none'&&getComputedStyle(e).visibility!=='hidden'};return 'job='+(j?j.id:'none')+' marker='+(n?n.id:'none')+' plan=['+(vis('plan')?document.getElementById('plan').textContent:'')+'] card=['+(vis('jobCard')?document.getElementById('jobCard').textContent:'')+'] big=['+(vis('act')?document.getElementById('act').textContent:'')+'] hint=['+(vis('actHint')?document.getElementById('actHint').textContent:'')+'] £'+sc.pc.money+' hp='+Math.round(sc.pc.hp??-1)+' wanted='+sc.s.stadium.wanted.length+' phase='+sc.s.match.phase+' t='+Math.round(sc.s.tick/60)" });
// Press the fist (the real button, pointer down and up) up to n times, stopping when the man is out.
const fight = (id, n) => S.push({ do: "eval", ms: 300, js: `return new Promise(r=>{let k=0;const b=document.getElementById('combatBtn');const out=()=>{const m=sc.s.actors['${id}'];return !m||m.dead||!!m.effects.ko};const t=setInterval(()=>{if(out()||k>=${n}){clearInterval(t);r('${id} out='+out()+' after '+k+' presses')}else{k++;b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,cancelable:true,pointerId:1}));setTimeout(()=>{b.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}));window.dispatchEvent(new PointerEvent('pointerup',{bubbles:true,pointerId:1}))},90)}},700)})` });
const settle = () => S.push({ do: "eval", ms: 300, js: "return new Promise(r=>{let n=0,c=0;const t=setInterval(()=>{n++;c=(!sc.sceneOn&&!sc.cine&&!sc.jobsView.busy)?c+1:0;if(c>=6||n>160){clearInterval(t);r('settled after '+n*250+'ms')}},250)})" });

wait(2.5); shot("01-match-name");
wait(2.5); state(); shot("02-job-given");
wait(4); state(); shot("03-on-the-job");
// Job 1: to the marker (the man at the machine). He starts it.
S.push({ do: "follow", max: 14, r: 1.5 });
S.push({ do: "until", event: "struck", max: 12, every: 1 }); state(); shot("04-he-swings-first");
for (let i = 0; i < 7; i++) { fight("job_minder", 2); shot(`05-fight-${i + 1}`); }
wait(1.2); state(); shot("06-minder-down");
S.push({ do: "follow", max: 12, r: 1.2 }); wait(0.6); state(); shot("07-at-the-hatch");
S.push({ do: "act" });
S.push({ do: "until", event: "scheme_play", max: 10 }); wait(1.2); shot("08-payoff-1");
wait(2.6); shot("09-payoff-2"); wait(2.8); shot("10-payoff-3"); wait(2.6); shot("11-payoff-4");
S.push({ do: "eval", ms: 200, js: "return new Promise(r=>{let n=0;const t=setInterval(()=>{n++;if(!sc.sceneOn||n>80){clearInterval(t);r('scene over after '+n*250+'ms')}},250)})" });
wait(0.9); state(); shot("12-job-done");
wait(2.2); state(); shot("13-job-two-given");
settle(); wait(1); state(); shot("14-on-job-two");
// Job 2: the marker is the man with the money.
S.push({ do: "follow", max: 30, r: 1.5 }); wait(0.8); state(); shot("15-the-man-with-the-money");
S.push({ do: "until", event: "struck", max: 12, every: 1 }); state(); shot("15b-he-swings-first");
for (let i = 0; i < 8; i++) { fight("job_mark", 2); shot(`16-fight-${i + 1}`); }
wait(1.5); state(); shot("17-mark-down");
S.push({ do: "follow", max: 10, r: 0.8 }); wait(0.5); state(); shot("18-over-him");
S.push({ do: "option", match: "Take" }); wait(1.5); state(); shot("19-robbed");
S.push({ do: "follow", max: 30, r: 1.6 }); wait(0.6); state(); shot("20-at-del");
S.push({ do: "act" }); wait(1.2); shot("21-del-shop");
S.push({ do: "click", sel: "[data-buy=ticket]" }); wait(1); S.push({ do: "close" }); wait(0.6); state(); shot("22-ticket");
S.push({ do: "follow", max: 40, r: 1.6 }); wait(0.8); state(); shot("23-at-the-turnstile");
S.push({ do: "act" }); wait(1.5); state();
S.push({ do: "eval", ms: 200, js: "return new Promise(r=>{let n=0;const t=setInterval(()=>{n++;const j=sc.jobs;if((j&&j.id==='watch')||n>160){clearInterval(t);r('job='+(j&&j.id)+' after '+n*250+'ms admitted='+sc.s.stadium.admitted+' at '+sc.pc.x.toFixed(1)+','+sc.pc.y.toFixed(1))}else{const q=window.__qaNext&&window.__qaNext();if(q&&q.at&&!sc.walkTo)sc.walkTo={x:q.at.x,y:q.at.y-3,path:[],pathAt:0,until:performance.now()+20000}}},250)})" });
shot("24-in"); wait(1.2); state(); shot("25-youre-in-card");
wait(2.2); state(); shot("26-seated-skip");
S.push({ do: "until", event: "fb_kickoff", max: 400, every: 3 }); wait(1); state(); shot("27-kick-off");
S.push({ do: "until", event: "script_beat", max: 80, every: 2 }); wait(1.5); state(); shot("28-set-piece-begins");
S.push({ do: "until", event: "fb_assault", max: 40, every: 1 }); shot("29-the-punch"); wait(1.5); shot("30-after-the-punch");
S.push({ do: "until", event: "fb_headstamp", max: 80, every: 1 }); shot("31-the-stamp"); wait(1.5); state(); shot("32-after-the-stamp");
wait(3); shot("33-tail");
S.push({ do: "until", event: "jobs_end", max: 30, every: 2 }); wait(1.2); state(); shot("34-end-card");
S.push({ do: "click", sel: "[data-job=free]" }); wait(3); state(); shot("35-free-roam-from-here");
wait(8); shot("36-match-goes-on");
const out = { name: "story-slice", seed: "story-1", query: "story", about: "The story of jobs, first slice (owner, 9 Dec, Model B): the bag in England's tea, into the ground, kick-off and the first stamp on his powder; then the end card.", everyMs: 15000, maxShots: 140, steps: S };
fs.writeFileSync(path.join(__dirname, "story-slice.json"), JSON.stringify(out, null, 1));
console.log(S.length, "steps");
