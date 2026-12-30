function deal(round=1, points=[0,0]){
  const deck=[1,2,3,4,5,1,2,3,4,5,6,6,6,6,6,6]
  for(let i=15;i>0;i--){
    const j=Math.floor(Math.random()*(i+1))
    ;[deck[i],deck[j]]=[deck[j],deck[i]]
  }
  return {round,points,tide:1+Math.floor(Math.random()*5),turn:(round-1)%2,
    hands:[deck.splice(0,6),deck.splice(0,6)],taken:[[],[]],pile:[],log:[],end:''}
}
const sum=a=>a.reduce((s,n)=>s+n,0)
const score=(g,p)=>sum(g.hands[p])+sum(g.taken[p].map(n=>n===g.tide?n+2:n))
function winner(a,b,limit){
  const x=a>limit?-1:a, y=b>limit?-1:b
  return x===y?-1:x>y?0:1
}
const names=['あなた','CPU']
function play(g,action,namesForGame=names){
  if(g.end)return
  const p=g.turn,h=g.hands[p],who=namesForGame[p]
  let msg
  if(typeof action==='number'&&h.includes(action)){
    g.pile.push(h.splice(h.indexOf(action),1)[0])
    msg=action+' を場に出した'
  }else if(action==='take'&&g.pile.length){
    const n=g.pile.pop()
    g.taken[p].push(n)
    msg=n+' を取った'
  }else if(action==='drop'&&h.includes(6)){
    h.splice(h.indexOf(6),1)
    msg='6 を捨てた'
  }else if(action==='call'||action==='fold'){
    const fold=action==='fold',w=fold?1-p:winner(score(g,0),score(g,1),sum(g.pile))
    const gain=fold?1:2
    if(w>=0)g.points[w]+=gain
    msg=fold?'降参':'勝負'
    g.end=who+'が'+msg+' ｜ '+(w<0?(score(g,0)>sum(g.pile)?'両者上限超過':'引き分け'):namesForGame[w]+' ＋'+gain+'点')
  }else return
  g.log.unshift(who+'が'+msg)
  g.turn=1-p
}
// 公開情報と相手の残り枚数だけから相手の合計を推定する
function cpu(g){
  const limit=sum(g.pile), me=score(g,1), hand=g.hands[1]
  const estimate=sum(g.taken[0].map(n=>n===g.tide?n+2:n))+4.1*g.hands[0].length
  if(me<=limit&&(me>=estimate-1||estimate>limit+1))return 'call'
  const top=g.pile.at(-1)
  if(top&&me+top+(top===g.tide?2:0)<=limit-top)return 'take'
  if(hand.includes(6)&&me>limit&&estimate<=limit+4)return 'drop'
  if(!hand.length)return me<=limit?'call':'fold'
  return hand.slice().sort((a,b)=>Math.abs(me-limit-2*a)-Math.abs(me-limit-2*b))[0]
}
if(typeof module!=='undefined')module.exports={deal,score,winner,play,cpu}
