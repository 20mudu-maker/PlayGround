const cards=[
 {name:'青眼の白龍',kind:'monster',art:'🐉',atk:3000,def:2500,text:'伝説の白き龍。圧倒的な攻撃力を誇る。',hp:0},
 {name:'ブラック・マジシャン',kind:'monster',art:'🧙',atk:2500,def:2100,text:'最高峰の魔道士。闇の魔力を操る。',hp:0},
 {name:'バスター・ブレイダー',kind:'monster',art:'⚔️',atk:2300,def:2600,text:'竜族を討ち続けた伝説の剣士。',hp:0},
 {name:'真紅眼の黒竜',kind:'monster',art:'🐲',atk:2400,def:2000,text:'赤き目に宿る情熱の炎を解放する。',hp:0},
 {name:'エルフの剣士',kind:'monster',art:'🗡️',atk:1400,def:1200,text:'森を守る妖精の剣士。',hp:0},
 {name:'ハーピィの羽根帚',kind:'spell',art:'🪶',atk:0,def:0,text:'相手フィールドの全魔法・罠を破壊。相手LPを300減少。'},
 {name:'ブラック・ホール',kind:'spell',art:'◉',atk:0,def:0,text:'フィールドの全カードを破壊し、相手に500ダメージ。'},
 {name:'竜の封印',kind:'trap',art:'🔒',atk:0,def:0,text:'相手の攻撃を無効にし、自分LPを回復。'}
];
const $=s=>document.querySelector(s);let state,selected=null,busy=false;
function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
function setup(){
 state={pLP:8000,eLP:8000,pDeck:shuffle(cards).slice(0,12),eDeck:shuffle(cards).slice(0,12),pHand:[],eHand:[],pMonster:null,eMonster:null,pGrave:0,eGrave:0,turn:1,busy:false};
 for(let i=0;i<5;i++)draw('p'),draw('e'); $('#modal').hidden=true; selected=null; busy=false; update(); setLog('自分のターン：カードを選んで召喚しよう！');
}
function draw(side){const deck=side==='p'?state.pDeck:state.eDeck,hand=side==='p'?state.pHand:state.eHand;if(deck.length&&hand.length<5)hand.push(deck.pop())}
function cardHtml(c,back=false){if(back)return '<div class="card back"></div>';return `<div class="card ${c.kind}" data-name="${c.name}"><div class="card-name">${c.name}</div><div class="card-art">${c.art}</div><div class="card-type">${c.kind==='monster'?'モンスター':c.kind==='spell'?'魔法':'罠'}</div><div class="card-text">${c.text}</div>${c.kind==='monster'?`<div class="card-stats">ATK/${c.atk}</div>`:''}</div>`}
function update(){
 $('#playerLp').textContent=state.pLP; $('#enemyLp').textContent=state.eLP; $('#turnNumber').textContent=state.turn;
 $('#playerGrave').textContent=state.pGrave;$('#enemyGrave').textContent=state.eGrave;
 $('#playerHand').innerHTML=state.pHand.map(c=>cardHtml(c)).join('');
 $('#enemyHand').innerHTML=Array.from({length:state.eHand.length},()=>'<div class="mini-card"></div>').join('');
 $('#playerMonster').innerHTML=state.pMonster?cardHtml(state.pMonster):'';
 $('#enemyMonster').innerHTML=state.eMonster?cardHtml(state.eMonster):'';
 document.querySelectorAll('#playerHand .card').forEach(el=>el.onclick=()=>selectCard(el.dataset.name));
}
function selectCard(name){if(busy)return;const c=state.pHand.find(x=>x.name===name);if(!c)return;selected=selected&&selected.name===name?null:c;document.querySelectorAll('#playerHand .card').forEach(el=>el.classList.toggle('selected',selected&&el.dataset.name===selected.name));if(selected)setLog(`${selected.name} を選択中。フィールドをタップして発動。`);else setLog('カードを選んで召喚、または魔法を発動。')}
function useSelected(){if(!selected||busy)return;const i=state.pHand.findIndex(c=>c.name===selected.name);if(i<0)return;if(selected.kind==='monster'){if(state.pMonster){toast('モンスターゾーンは使用中です');return}state.pMonster=selected;state.pHand.splice(i,1);setLog(`${selected.name} を召喚！ ATK ${selected.atk}`);toast(`${selected.name} 召喚`)}else if(selected.kind==='spell'||selected.kind==='trap'){state.pHand.splice(i,1);state.pGrave++;if(selected.name==='竜の封印'){state.pLP+=500;if(state.pLP>8000)state.pLP=8000;setLog('竜の封印発動！ライフポイントを500回復');toast('ライフ +500')}else{const dmg=selected.name==='ブラック・ホール'?500:300;state.eLP-=dmg;state.eMonster=null;setLog(`${selected.name} 発動！相手に ${dmg} ダメージ`);toast(`${dmg} ダメージ`)}}selected=null;update();checkEnd();}
$('#playerMonster').onclick=()=>{if(!busy&&selected){}};
$('#battlefield').onclick=e=>{if(e.target.closest('.card')||e.target.closest('.phase-btn'))return;if(selected&&e.target.closest('.player-row'))useSelected()};
// Also make selecting + tap a card in hand immediately play monster, and field tap spell
$('#playerHand').addEventListener('click',e=>{const card=e.target.closest('.card');if(card&&selected){const c=state.pHand.find(x=>x.name===card.dataset.name);if(c&&c.kind==='monster')useSelected();}});
function setLog(t){$('#logText').textContent=t}function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>e.classList.remove('show'),900)}
function checkEnd(){if(state.eLP<=0){showModal(true);return true}if(state.pLP<=0){showModal(false);return true}return false}
function showModal(win){busy=true;$('#modalTitle').textContent=win?'勝利！':'敗北';$('#modalText').textContent=win?'相手のライフポイントを0にした。':'ライフポイントが0になった。';$('#modalIcon').textContent=win?'⚡':'💀';$('#modal').hidden=false}
function enemyTurn(){busy=true;$('#turnBanner span').textContent='ENEMY TURN';$('#phaseBtn').disabled=true;setLog('相手のターン：相手が行動中…');setTimeout(()=>{const usable=state.eHand.filter(c=>c.kind==='monster');if(!state.eMonster&&usable.length){const c=usable[Math.floor(Math.random()*usable.length)],i=state.eHand.indexOf(c);state.eMonster=c;state.eHand.splice(i,1);state.eGrave+=0;setLog(`相手は ${c.name} を召喚！`);toast('相手が召喚');update()}else setLog('相手は様子を見ている…');setTimeout(enemyAttack,900)},700)}
function enemyAttack(){if(checkEnd())return;if(state.eMonster){const atk=state.eMonster.atk;if(state.pMonster){if(atk>state.pMonster.atk){const dmg=atk-state.pMonster.atk;state.pLP-=dmg;state.pMonster=null;state.pGrave++;setLog(`相手の ${state.eMonster.name} が勝利！ ${dmg} ダメージ`)}else if(atk<state.pMonster.atk){state.eMonster=null;state.eGrave++;setLog(`${state.pMonster.name} が相手モンスターを撃破！`)}else{state.pMonster=null;state.eMonster=null;state.pGrave++;state.eGrave++;setLog('両モンスターが戦闘で消滅！')}}else{state.pLP-=atk;setLog(`相手の攻撃！ ${atk} ダメージ`)}}else setLog('相手は攻撃しなかった');update();if(!checkEnd())setTimeout(playerTurn,900)}
function playerTurn(){if(checkEnd())return;state.turn++;busy=false;selected=null;draw('p');draw('e');$('#turnBanner span').textContent='YOUR TURN';$('#phaseBtn').disabled=false;update();setLog('自分のターン：カードを選んで召喚しよう！')}
$('#phaseBtn').onclick=()=>{if(!busy){enemyTurn()}};$('#newGameBtn').onclick=setup;$('#playAgainBtn').onclick=setup;setup();
