const cards=[
 {name:'青眼白龍',icon:'🐉',atk:3000,def:2500,kind:'monster'},
 {name:'黑魔導',icon:'🧙',atk:2500,def:2100,kind:'monster'},
 {name:'真紅眼',icon:'🐲',atk:2400,def:2000,kind:'monster'},
 {name:'元素英雄',icon:'⚡',atk:1900,def:1300,kind:'monster'},
 {name:'時間女神',icon:'🕯️',atk:2000,def:1700,kind:'monster'},
 {name:'亡者蘇生',icon:'☠️',atk:0,def:0,kind:'spell'},
 {name:'神聖防壁',icon:'🛡️',atk:0,def:0,kind:'spell'}
];
const state={playerLP:8000,enemyLP:8000,turn:1,phase:'準備階段',deck:[],hand:[],pMon:[],eMon:[],pSpells:[],eSpells:[],selected:null,summoned:false,attackers:[],sound:true,over:false};
const $=s=>document.querySelector(s);
function cloneDeck(){const deck=[];for(let i=0;i<18;i++){const c=cards[i%cards.length];deck.push({...c,uid:`c${i}-${Math.random()}`})}return deck.sort(()=>Math.random()-0.5)}
function cardHTML(c,zone='hand',index=0){return `<div class="card ${c.faceDown?'defense':''} ${state.selected&&state.selected.uid===c.uid?'selected':''}" data-uid="${c.uid}" data-zone="${zone}" data-index="${index}" title="${c.name}"><div class="name">${c.faceDown?'覆蓋卡':c.name}</div><div class="art">${c.faceDown?'?':c.icon}</div><div class="stats">${c.kind==='monster'?`ATK ${c.atk}<br>DEF ${c.def}`:'魔法／陷阱'}</div></div>`}
function toast(t){const el=$('#toast');el.textContent=t;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1800)}
function beep(f=440,d=.07){if(!state.sound)return;try{const x=new AudioContext(),o=x.createOscillator(),g=x.createGain();o.frequency.value=f;o.connect(g);g.connect(x.destination);g.gain.setValueAtTime(.025,x.currentTime);g.gain.exponentialRampToValueAtTime(.001,x.currentTime+d);o.start();o.stop(x.currentTime+d)}catch(e){}}
function slotHTML(){return '<div class="card-slot"></div>'}
function render(){
 $('#enemyLP').textContent=state.enemyLP.toLocaleString();$('#playerLP').textContent=state.playerLP.toLocaleString();$('#deckCount').textContent=state.deck.length;$('#turnNo').textContent=state.turn;$('#phaseName').textContent=state.phase;
 $('#hand').innerHTML=state.hand.map((c,i)=>cardHTML(c,'hand',i)).join('');
 const er=Array.from({length:4},(_,i)=>state.eMon[i]?cardHTML(state.eMon[i],'enemy',i):slotHTML()).join('');$('#enemyMonsters').innerHTML=er;
 const pr=Array.from({length:4},(_,i)=>state.pMon[i]?cardHTML(state.pMon[i],'player',i):slotHTML()).join('');$('#playerMonsters').innerHTML=pr;
 $('#enemySpells').innerHTML=Array.from({length:5},(_,i)=>`<div class="card-slot spell-slot">${state.eSpells[i]?cardHTML(state.eSpells[i],'enemySpell',i):''}</div>`).join('');
 $('#playerSpells').innerHTML=Array.from({length:5},(_,i)=>`<div class="card-slot spell-slot">${state.pSpells[i]?cardHTML(state.pSpells[i],'playerSpell',i):''}</div>`).join('');
 const c=state.selected;const monster=c&&c.kind==='monster';$('#summonBtn').disabled=!(monster&&state.phase==='準備階段'&&!state.summoned&&state.pMon.length<4);$('#setBtn').disabled=!c||state.phase!=='準備階段'||(monster&&state.summoned&&state.pMon.length>=4);$('#attackBtn').disabled=!state.pMon.some(m=>!state.attackers.includes(m.uid))||state.phase==='戰鬥階段';$('#drawBtn').disabled=state.phase==='準備階段'&&state.turn>1;
}
function draw(n=1){for(let i=0;i<n&&state.deck.length;i++){state.hand.push(state.deck.pop());}render()}
function start(){state.deck=cloneDeck();draw(5);state.phase='準備階段';render();toast('決鬥開始！選擇手牌進行召喚')}
function findSelected(uid){const i=state.hand.findIndex(c=>c.uid===uid);return i>=0?{c:state.hand[i],i,arr:'hand'}:null}
function summon(){if(!state.selected)return;if(state.pMon.length>=4)return toast('怪獸區已滿');const {i}=findSelected(state.selected.uid);if(i<0)return;const c=state.hand.splice(i,1)[0];c.faceDown=false;state.pMon.push(c);state.summoned=true;state.selected=null;state.phase='戰鬥階段';beep(330,.12);toast(`${c.name} 召喚！`);render()}
function setCard(){if(!state.selected)return;const p=findSelected(state.selected.uid);if(!p)return;const c=state.hand.splice(p.i,1)[0];if(c.kind==='monster'){c.faceDown=true;state.pMon.push(c);state.summoned=true}else{c.faceDown=true;state.pSpells.push(c)}state.selected=null;beep(220,.08);toast('卡片已設置');render()}
function attack(){if(state.over)return;const available=state.pMon.filter(m=>!state.attackers.includes(m.uid));if(!available.length)return toast('沒有可攻擊的怪獸');if(!state.phase.includes('戰鬥')){state.phase='戰鬥階段';render()}if(!state.selected){toast('請選擇我要攻擊的怪獸');return}
 const mine=state.pMon.find(m=>m.uid===state.selected.uid);if(!mine||mine.faceDown||state.attackers.includes(mine.uid))return toast('這隻怪獸無法攻擊');
 if(state.eMon.length){const target=[...state.eMon].sort((a,b)=>a.atk-b.atk)[0];const i=state.eMon.indexOf(target);if(mine.atk>target.atk){const bonus=mine.atk-target.atk;state.eMon.splice(i,1);toast(`${mine.name} 擊破了 ${target.name}`);beep(520,.12)}else if(mine.atk<target.atk){state.pMon=state.pMon.filter(m=>m.uid!==mine.uid);state.playerLP-=target.atk-mine.atk;toast(`${mine.name} 被擊破！`);beep(150,.18)}else{state.pMon=state.pMon.filter(m=>m.uid!==mine.uid);state.eMon.splice(i,1);toast('雙方怪獸互相擊破');beep(180,.15)}}else{state.enemyLP-=mine.atk;toast(`直接攻擊！造成 ${mine.atk} 傷害`);beep(600,.15)}state.attackers.push(mine.uid);state.selected=null;checkWin();render()
}
function endTurn(){if(state.over)return;state.phase='敵方回合';state.selected=null;render();toast('敵方準備攻擊');setTimeout(enemyTurn,700)}
function enemyTurn(){if(state.over)return;if(!state.eMon.length&&state.deck.length){const c=state.deck.pop();c.faceDown=false;state.eMon.push(c);toast(`敵方召喚了 ${c.name}`)}else if(state.eMon.length&&state.pMon.length){const foe=[...state.pMon].sort((a,b)=>a.atk-b.atk)[0];const ai=[...state.eMon].sort((a,b)=>b.atk-a.atk)[0];if(ai.atk>foe.atk){state.pMon=state.pMon.filter(m=>m.uid!==foe.uid);state.playerLP-=ai.atk-foe.atk;toast(`${ai.name} 攻擊了你的怪獸`)}else if(ai.atk===foe.atk){state.pMon=state.pMon.filter(m=>m.uid!==foe.uid);state.eMon=state.eMon.filter(m=>m.uid!==ai.uid)}}else if(state.eMon.length){const ai=[...state.eMon].sort((a,b)=>b.atk-a.atk)[0];state.playerLP-=ai.atk;toast(`敵方直接攻擊！`)}if(state.playerLP<=0){state.playerLP=0;checkWin();render();return}setTimeout(()=>{state.turn++;state.phase='準備階段';state.summoned=false;state.attackers=[];draw(1);render();toast(`回合 ${state.turn}：輪到你`)},650)}
function checkWin(){if(state.enemyLP<=0){state.enemyLP=0;state.over=true;toast('你贏得了決鬥！');setTimeout(()=>alert('決鬥勝利！'),100)}if(state.playerLP<=0){state.playerLP=0;state.over=true;toast('你敗北了');setTimeout(()=>alert('決鬥結束'),100)}}
$('#board').addEventListener('click',e=>{const el=e.target.closest('.card');if(!el)return;const uid=el.dataset.uid;const all=[...state.hand,...state.pMon,...state.eMon,...state.pSpells,...state.eSpells];const c=all.find(x=>x.uid===uid);if(!c)return;if(el.dataset.zone==='hand'||el.dataset.zone==='player'){state.selected=c;render()}else toast('只能選擇自己的手牌或怪獸')});
$('#hand').addEventListener('click',e=>{const el=e.target.closest('.card');if(!el)return;const c=state.hand.find(x=>x.uid===el.dataset.uid);if(c){state.selected=c;render()}});
$('#summonBtn').onclick=summon;$('#setBtn').onclick=setCard;$('#attackBtn').onclick=()=>{state.phase='戰鬥階段';render();toast('選擇要攻擊的怪獸，再點擊攻擊')};
$('#hand').addEventListener('dblclick',e=>{const el=e.target.closest('.card');if(!el)return;state.selected=state.hand.find(c=>c.uid===el.dataset.uid);summon()});
$('#endBtn').onclick=endTurn;$('#drawBtn').onclick=()=>{if(state.phase==='敵方回合')return;draw(1);toast('抽了一張卡');};
$('#rulesBtn').onclick=()=>$('#rulesModal').hidden=false;$('#closeRules').onclick=()=>$('#rulesModal').hidden=true;$('#rulesModal').onclick=e=>{if(e.target.id==='rulesModal')$('#rulesModal').hidden=true};$('#soundBtn').onclick=()=>{state.sound=!state.sound;$('#soundBtn').textContent=state.sound?'🔊':'🔇'};
start();
