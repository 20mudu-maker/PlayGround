const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const TYPES={monster:'モンスター',spell:'魔法',trap:'罠'};
let deck,enemyDeck,hand,enemyHand,field,enemyField,lp,enemyLp,turn,phase,selected,gameOver,enemyAct;
const CARD=[
{name:'青眼の白竜',type:'monster',atk:3000,def:2500,icon:'🐉',text:'伝説の、まっ白な龍。無敵の攻撃力。'},
{name:'ブラック・マジシャン',type:'monster',atk:2500,def:2100,icon:'🧙',text:'魔法使いの最高峰。闇の力を解放する。'},
{name:'真紅眼の黒竜',type:'monster',atk:2400,def:2000,icon:'🐲',text:'高い戦闘力を誇る黒竜。'},
{name:'エルフの剣士',type:'monster',atk:1400,def:1200,icon:'🗡️',text:'森を守るエルフの剣士。'},
{name:'メタルドラゴン',type:'monster',atk:1700,def:1400,icon:'🤖',text:'鋼の鎧をまとったドラゴン。'},
{name:'ラストバランス',type:'monster',atk:4000,def:4000,icon:'⚔️',text:'罪禍の三幻魔－降雷皇ハモン。特殊召喚できる間は効果発動を封じる。'},
{name:'サンダー・ボルト',type:'spell',atk:0,def:0,icon:'⚡',text:'相手フィールドを一掃する雷の魔法。'},
{name:'黒魔術の連撃',type:'spell',atk:0,def:0,icon:'📖',text:'カードを2枚ドローする魔法。'},
{name:'聖なる結界',type:'trap',atk:0,def:0,icon:'✨',text:'相手モンスターを選んで破壊する罠。'},
{name:'バリア・ブレイク',type:'trap',atk:0,def:0,icon:'🛡️',text:'相手の攻撃を無効にする罠。'}
];
function shuffle(a){return [...a].sort(()=>Math.random()-.5)}
function makeDeck(){return shuffle(Array.from({length:22},(_,i)=>({...CARD[i%CARD.length],uid:Math.random().toString(36).slice(2)})))}
function init(){deck=makeDeck();enemyDeck=makeDeck();hand=deck.splice(0,5);enemyHand=enemyDeck.splice(0,5);field=[];enemyField=[];lp=8000;enemyLp=8000;turn='player';phase=1;selected=null;gameOver=false;enemyAct=false;$('#log').textContent='ターンを開始せよ。';render()}
function cardHTML(c,where='hand',mode='attack'){if(!c)return'';return `<div class="card ${c.type} ${where==='field'?'in-field':''} ${mode==='defense'?'defense':''}" data-uid="${c.uid}" title="${c.text}"><div class="card-name">${c.name}</div><div class="card-art">${c.icon}</div><div class="card-text">${c.text}</div>${c.type==='monster'?`<div class="card-stats">${c.atk}/${c.def}</div>`:''}</div>`}
function render(){
 $('#playerLp').textContent=lp;$('#enemyLp').textContent=enemyLp;$('#playerLpBar').style.width=(lp/80)+'%';$('#enemyLpBar').style.width=(enemyLp/80)+'%';
 $('#playerHand').innerHTML=hand.map(c=>cardHTML(c)).join('');$('#enemyHand').innerHTML=enemyHand.map(()=>'<div class="card back"></div>').join('');
 $('#playerField').innerHTML=Array.from({length:5},(_,i)=>field[i]?cardHTML(field[i].card,'field',field[i].mode):'<div class="empty-slot"></div>').join('');
 $('#enemyField').innerHTML=Array.from({length:5},(_,i)=>enemyField[i]?cardHTML(enemyField[i].card,'field',enemyField[i].mode):'<div class="empty-slot"></div>').join('');
 bindCards();
 const btn=$('#phaseBtn');if(phase===1){btn.querySelector('b').textContent='メインフェイズ 1';btn.querySelector('em').textContent='ターン終了'}else{btn.querySelector('b').textContent='バトルフェイズ';btn.querySelector('em').textContent='ターン終了'}
}
function bindCards(){
 $('#playerHand').querySelectorAll('.card').forEach(el=>el.onclick=()=>{if(turn==='player'&&!gameOver)chooseCard(el.dataset.uid)});
 $('#playerField').querySelectorAll('.card').forEach(el=>el.onclick=()=>{if(turn==='player'&&!gameOver&&phase===2)attackWith(el.dataset.uid)});
 $('#enemyField').querySelectorAll('.card').forEach(el=>el.onclick=()=>{if(selected&&turn==='player')attackTarget(el.dataset.uid)});
}
function chooseCard(uid){selected=uid;$$('.card').forEach(c=>c.classList.remove('selected'));$(`.card[data-uid="${uid}"]`)?.classList.add('selected');const c=hand.find(x=>x.uid===uid);if(!c)return;if(c.type==='monster')summon(c);else if(c.type==='spell')castSpell(c);else if(c.type==='trap')castTrap(c)}
function summon(c){if(field.length>=5){toast('フィールドがいっぱいです');return}hand=hand.filter(x=>x.uid!==c.uid);field.push({card:c,mode:'attack',summoned:true});$('#log').textContent=`${c.name} を召喚！`;selected=null;render()}
function castSpell(c){hand=hand.filter(x=>x.uid!==c.uid);if(c.name==='サンダー・ボルト'){enemyField=[];toast('サンダー・ボルト発動！')}else{const draw=deck.splice(0,2);hand.push(...draw);toast('2枚ドロー！')}selected=null;render()}
function castTrap(c){hand=hand.filter(x=>x.uid!==c.uid);if(c.name==='聖なる結界'&&enemyField.length){enemyField.pop();toast('聖なる結界 発動！')}else{lp+=500;toast('ライフポイント回復！')}selected=null;render()}
let attacking=null;
function attackWith(uid){attacking=uid;toast('攻撃する相手モンスターを選択');$('#log').textContent='ターゲットを選べ。'}
function attackTarget(uid){const a=field.find(x=>x.card.uid===attacking);const d=enemyField.find(x=>x.card.uid===uid);if(!a||!d)return;resolveAttack(a,d)}
function resolveAttack(a,d){if(d.mode==='defense'){const damage=a.card.atk-d.card.def;if(damage>0){enemyField=enemyField.filter(x=>x!==d);enemyLp-=damage>0?0:0;toast('守備表示モンスターを破壊！')}else if(damage<0){lp+=damage;toast(`${-damage}ダメージ！`)}else toast('戦闘は互角！')}else{if(a.card.atk>d.card.atk){enemyField=enemyField.filter(x=>x!==d);enemyLp-=a.card.atk-d.card.atk;toast('相手モンスターを破壊！')}else if(a.card.atk<d.card.atk){lp-=d.card.atk-a.card.atk;field=field.filter(x=>x!==a);toast('自分モンスターが破壊された！')}else{field=field.filter(x=>x!==a);enemyField=enemyField.filter(x=>x!==d);toast('モンスター同士が消滅！')}}attacking=null;selected=null;checkWin();render()}
function phaseButton(){if(gameOver)return;if(turn==='player'&&phase===1){phase=2;$('#log').textContent='バトルフェイズ';render();return}if(turn==='player'&&phase===2){endTurn()}}
function endTurn(){turn='enemy';phase=1;attacking=null;selected=null;enemyAct=true;$('#log').textContent='相手ターン';render();setTimeout(enemyTurn,700)}
function enemyTurn(){if(gameOver)return;if(enemyField.length<5&&enemyHand.length){const m=enemyHand.find(c=>c.type==='monster')||enemyHand[0];enemyHand=enemyHand.filter(c=>c!==m);enemyField.push({card:m,mode:'attack'});toast('相手がモンスターを召喚');render();setTimeout(enemyTurn,700);return}if(enemyField.length&&field.length){const a=enemyField.find(x=>x.mode==='attack'),d=field[0];if(a&&d){resolveEnemyAttack(a,d);setTimeout(enemyTurn,700);return}}if(enemyField.length){lp-=enemyField.reduce((s,x)=>s+x.card.atk,0);checkWin();render()}toast('相手ターン終了');setTimeout(playerTurn,800)}
function resolveEnemyAttack(a,d){if(a.card.atk>d.card.atk){field=field.filter(x=>x!==d);lp-=a.card.atk-d.card.atk}else if(a.card.atk<d.card.atk){enemyField=enemyField.filter(x=>x!==a);enemyLp-=d.card.atk-a.card.atk}else{field=field.filter(x=>x!==d);enemyField=enemyField.filter(x=>x!==a)}checkWin();render()}
function playerTurn(){if(gameOver)return;turn='player';phase=1;enemyAct=false;if(deck.length)hand.push(deck.shift());if(enemyDeck.length&&!enemyAct)enemyHand.push(enemyDeck.shift());$('#log').textContent='自分ターン — メインフェイズ';render()}
function checkWin(){if(lp<=0){lp=0;gameOver=true;$('#log').textContent='敗北……'}else if(enemyLp<=0){enemyLp=0;gameOver=true;$('#log').textContent='勝利！'}if(gameOver)setTimeout(()=>toast($('#log').textContent),300)}
function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('show');clearTimeout(e.timer);e.timer=setTimeout(()=>e.classList.remove('show'),1300)}
$('#phaseBtn').onclick=phaseButton;$('#restart').onclick=init;init();
