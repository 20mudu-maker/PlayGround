const cardDefs=[
 {name:'ブルーアイズ・ドラゴン',atk:3000,def:2500,type:'monster',kind:'beast'},
 {name:'ダーク・マジシャン',atk:2500,def:2100,type:'monster',kind:'beast'},
 {name:'ブラック・ドラゴン',atk:2400,def:2000,type:'monster',kind:'beast'},
 {name:'バトル・オックス',atk:1700,def:1000,type:'monster',kind:'beast'},
 {name:'サイバー・ドラゴン',atk:2100,def:1600,type:'monster',kind:'beast'},
 {name:'トライゴン',atk:1800,def:1400,type:'monster',kind:'beast'},
 {name:'流星の魔導士',atk:1500,def:1200,type:'monster',kind:'beast'},
 {name:'竜騎士ガイア',atk:2300,def:2100,type:'monster',kind:'beast'},
 {name:'サンダー・ボルト',atk:0,def:0,type:'spell',kind:'spell',effect:'相手モンスターを1体破壊'},
 {name:'強欲な壺',atk:0,def:0,type:'spell',kind:'spell',effect:'ドローを2枚行う'},
 {name:'聖なるバリア',atk:0,def:0,type:'spell',kind:'trap',effect:'相手モンスターの攻撃を無効'},
 {name:'ブラック・ホール',atk:0,def:0,type:'spell',kind:'spell',effect:'相手フィールドを全体破壊'}
];
let state,selected=null;
const $=s=>document.querySelector(s);
function makeDeck(){let d=[];for(let i=0;i<20;i++)d.push({...cardDefs[i%cardDefs.length],uid:Math.random().toString(36).slice(2)});return d.sort(()=>Math.random()-0.5)}
function init(){state={pLP:8000,eLP:8000,pDeck:makeDeck(),eDeck:makeDeck(),pHand:[],eHand:[],pField:[],eField:[],turn:1,playerTurn:true,phase:'draw'};for(let i=0;i<5;i++){state.pHand.push(state.pDeck.pop());state.eHand.push(state.eDeck.pop())}selected=null;update();log('フィールドがセットされました。ドローフェイズです。')}
function log(t){$('#battleLog').textContent=t}
function cardHTML(c,zone=false){const pos=c.position==='defense?'defense':'';return `<div class="card ${c.kind||''} ${pos}" data-id="${c.uid}"><div class="card-art"></div><div class="card-name">${c.name}</div><div class="atk">ATK ${c.atk}</div></div>`}
function update(){
 $('#playerLP').textContent=state.pLP;$('#enemyLP').textContent=state.eLP;$('#playerDeckCount').textContent=state.pDeck.length;$('#enemyDeckCount').textContent=state.eDeck.length;$('#turnCount').textContent=`ターン ${state.turn}`;
 $('#playerHand').innerHTML=state.pHand.map(c=>cardHTML(c)).join('');
 $('#playerMonsters').innerHTML=state.pField.map(c=>cardHTML(c,true)).join('');
 $('#enemyMonsters').innerHTML=state.eField.map(c=>cardHTML(c,true)).join('');
 $('#playerSpells').innerHTML=state.pHand.filter(c=>c.type==='spell').slice(0,3).map(c=>`<div class="card ${c.kind}"><div class="card-art"></div><div class="card-name">${c.name}</div></div>`).join('');
 $('#enemySpells').innerHTML=state.eField.filter(c=>c.type==='spell').map(c=>`<div class="card ${c.kind}"><div class="card-art"></div></div>`).join('');
 document.querySelectorAll('.phase').forEach(p=>p.classList.toggle('active',p.dataset.phase===state.phase));
}
function drawCard(side='player'){const deck=side==='player'?state.pDeck:state.eDeck,hand=side==='player'?state.pHand:state.eHand;if(!deck.length)return false;hand.push(deck.pop());return true}
function summon(c){if(state.phase==='draw'&&state.playerTurn){log('ドローフェイズです。メインフェイズへ進んで召喚してください。');return}if(state.phase==='battle'&&state.playerTurn){log('バトルフェイズでは召喚できません。フィールドのモンスターを攻撃させてください。');return}if(state.pField.length>=5){log('モンスターゾーンは満員です。');return}if(c.type==='monster'){c.position='attack';state.pField.push(c);state.pHand=state.pHand.filter(x=>x.uid!==c.uid);log(`${c.name} を召喚しました。`)}else{useSpell(c)}selected=null;update()}
function useSpell(c){if(c.name==='聖なるバリア'){log('聖なるバリアをセットしました。')}else if(c.name==='強欲な壺'){drawCard();drawCard();log('強欲な壺発動！カードを2枚ドロー。')}else if(c.name==='サンダー・ボルト'||c.name==='ブラック・ホール'){if(state.eField.length){state.eField=[];log(`${c.name}発動！相手フィールドを破壊。`)}else log(`${c.name}は発動しましたが、破壊対象がありません。`)}else{log(`${c.name}を発動しました。`)}state.pHand=state.pHand.filter(x=>x.uid!==c.uid)}
function battle(){if(!state.playerTurn){log('相手ターンです。');return}if(state.phase==='draw'||state.phase==='main'){state.phase='battle';update();log('バトルフェイズ：モンスターをタップして攻撃！') ;return}if(!state.pField.length){log('攻撃できるモンスターがありません。');return}const card=state.pField[state.pField.length-1];let target=state.eField.length?state.eField.shift():null;if(target){if(card.atk>target.atk){state.eLP-=card.atk-target.atk;log(`${card.name} が ${target.name} を破壊！ 相手LP減少`) }else if(card.atk<target.atk){state.pLP-=target.atk-card.atk;log(`${target.name} が守り抜いた！ プレイヤーLP減少`)}else log('対決はドロー！両モンスターは破壊されませんでした。')}else{state.eLP-=card.atk;log(`${card.name} の直接攻撃！`)}card.class='used';checkWin();update()}
function enemyTurn(){state.playerTurn=false;state.phase='main';log('相手ターン：闇のデュエリストが行動中...');setTimeout(()=>{if(state.eHand.length&&state.eField.length<4){const c=state.eHand.find(x=>x.type==='monster');if(c){c.position='attack';state.eField.push(c);state.eHand=state.eHand.filter(x=>x.uid!==c.uid);log(`相手が ${c.name} を召喚！`)}}update()},450);setTimeout(()=>{if(state.eField.length){const c=state.eField[state.eField.length-1],target=state.pField.length?state.pField.shift():null;if(target){if(c.atk>target.atk)state.pLP-=c.atk-target.atk;else if(c.atk<target.atk)state.eLP-=target.atk-c.atk}else state.pLP-=c.atk;log('相手のモンスターが攻撃！');checkWin();update()}},1100);setTimeout(()=>{if(!state.playerTurn){state.turn++;state.playerTurn=true;state.phase='draw';drawCard();update();log(`ターン ${state.turn}：ドローフェイズ。カードを1枚ドローしました。`) }},1800)}
function checkWin(){if(state.eLP<=0){endGame(true)}else if(state.pLP<=0){endGame(false)}}
function endGame(win){$('#gameOver').classList.remove('hidden');$('#resultTitle').textContent=win?'勝利':'敗北';$('#resultText').textContent=win?'闇のデュエリストを打ち破りました。':'ライフポイントが0になりました。' }

document.addEventListener('click',e=>{
 const handCard=e.target.closest('#playerHand .card');if(handCard){const c=state.pHand.find(x=>x.uid===handCard.dataset.id);if(!c)return;if(selected&&selected.uid===c.uid){selected=null;handCard.classList.remove('selected')}else{selected=c;document.querySelectorAll('#playerHand .card').forEach(x=>x.classList.remove('selected'));handCard.classList.add('selected');showModal(c)}}
 const pm=e.target.closest('#playerMonsters .card');if(pm&&state.phase==='battle')battle();
});
function showModal(c){$('#modalCard').innerHTML=`<h3>${c.name}</h3><div class="card-art big-art ${c.kind||''}"></div><p>${c.effect||`攻撃力 ${c.atk} /守備力 ${c.def}`}</p><p style="color:#dac281">タップしてフィールドへ</p>`;$('#cardModal').classList.remove('hidden')}
$('#cardModal').addEventListener('click',e=>{if(e.target.classList.contains('modal-backdrop')||e.target.closest('.modal-card')){$('#cardModal').classList.add('hidden');if(selected)summon(selected)}});
 document.querySelectorAll('.phase[data-phase]').forEach(p=>p.addEventListener('click',()=>{if(!state.playerTurn)return;if(p.dataset.phase==='draw'){if(state.phase==='draw')return;state.phase='draw'}else if(p.dataset.phase==='main'){if(state.phase==='battle')return;state.phase='main';log('メインフェイズ：モンスター召喚または魔法カード発動')}else if(p.dataset.phase==='battle'){state.phase='battle';update();log('バトルフェイズ：フィールドのモンスターをタップして攻撃')}update()}));
 $('#endTurn').addEventListener('click',()=>{if(state.playerTurn)enemyTurn()});
 $('#restartBtn').addEventListener('click',()=>{$('#gameOver').classList.add('hidden');init()});
 $('#menuBtn').addEventListener('click',()=>log('メニュー：カードを選ぶ → フィールドへ → ターン終了で対戦'));
 init();