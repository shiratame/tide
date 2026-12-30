const onlineDelay=document.querySelector("meta[name=tide-api]")?2500:900
function render(){
 const limit=sum(g.pile),top=g.pile.at(-1),done=Math.max(...g.points)>=6
 const player=p=>{
   const hidden=p&&!g.end,s=score(g,p)
   return `<article><section><strong>${names[p]}　<b>${g.points[p]} / 6 点</b></strong>
   <span>合計 ${hidden?'？':s+(s>limit?' <small class="danger">超過 '+(s-limit)+'</small>':'')}</span></section>
   <div class="cards">${g.hands[p].map(n=>card(hidden?'◇':n,!p&&!g.end)).join('')||'手札なし'}</div>
   <small>取った札　${g.taken[p].map(n=>n===g.tide?n+'(+2)':n).join(' ・ ')||'—'}</small></article>`
 }
 document.querySelector('#round').textContent='第 '+g.round+' ラウンド'
 document.querySelector('#board').innerHTML=player(1)+`
 <div class="sea"><section><div>場の上限　<strong>${limit}</strong></div><b>潮目　${g.tide} を取ると +2</b></section>
 <div class="cards">${g.pile.map(n=>card(n)).join('')||'まだ場札がありません'}</div>
 <small>${g.log.slice(0,2).reverse().join(' → ')||'4枚を伏せて除外しました'}</small></div>
 <aside>${g.end||(g.turn?''+(online?'相手の番です':'CPUが考えています…')+'':'あなたの番 ｜ 手札を押して場に出すか、下の操作を選択')}</aside>`+player(0)+
 (g.end?`<button class="primary" id="next">${done?names[g.points[0]>=6?0:1]+'の優勝！　もう一度遊ぶ':'次のラウンドへ'}</button>`:
 `<nav>${[['take',top?top+' を取る':'場札を取る',top],['drop','6 を捨てる',g.hands[0].includes(6)],['fold','降参',true],['call','勝負',true]].map(([a,t,ok])=>'<button class="'+(a==='call'?'primary':'')+'" data-action="'+a+'" '+(!ok||g.turn?'disabled':'')+'>'+t+'</button>').join('')}</nav>`)
 if(online&&ready){
   $('#next').disabled=true
   $('#next').textContent='相手の準備を待っています'
 }
 if(!online&&!g.end&&g.turn)timer=setTimeout(()=>{play(g,cpu(g));render()},850)
}

const $=s=>document.querySelector(s)
let g=deal(),timer,online=false,ready=false,busy=false,version=-1
let queuedMove
let id=location.hash.slice(1),token=sessionStorage.getItem('room:'+id)
const card=(n,active=false)=>{
 const k=n==='◇'?0:n,tag=active?'button':'span'
 return `<${tag} class="card ${!k?'back':k===g.tide?'gold':''}" title="${species[k]}" 
 ${active?'data-action="'+k+'"':''} ${active&&g.turn?'disabled':''}>
 ${k?'<em>'+k+'</em>':''}${fish(k)}<label>${k?species[k]:'TIDE'}</label></${tag}>`
}
$('#ocean').innerHTML=fish(6)+fish(5)+Array.from({length:24},(_,i)=>
 `<i style="left:${i*37%100}%;animation-delay:-${i*2.7}s;animation-duration:${10+i%9}s"></i>`).join('')
$('#board').onclick=e=>{
 const el=e.target.closest('button')
 if(!el)return
 const a=el.id==='next'?'next':el.dataset.action
 if(online)return request('move',Number(a)||a)
 if(a==='next')g=Math.max(...g.points)>=6?deal():deal(g.round+1,g.points)
 else if(!g.turn&&!g.end)play(g,Number(a)||a)
 render()
}
async function request(op,action){
 if(busy){
   if(busy==='state'&&op==='move'&&!queuedMove)queuedMove={action,version}
   return
 }
 busy=op
 try{
   const response=await fetch(document.querySelector('meta[name=tide-api]')?.content || '/api',{method:'POST',headers:{'Content-Type':'application/json'},
     body:JSON.stringify({op,id,token,action,version}),signal:AbortSignal.timeout(7000)})
   const data=await response.json()
   if(!response.ok){
     clearInterval(timer)
     $('#notice').textContent=data
     return
   }
   $('#notice').textContent=''
   if(version===data.version)return
   if(version===-1){
     id=data.id
     token=data.token
     sessionStorage.setItem('room:'+id,token)
     history.replaceState(null,'','#'+id)
     const role=data.p?'ゲスト':'ホスト'
     names[0]='あなた（'+role+'）'
     names[1]=data.p?'ホスト':'ゲスト'
     $('#mode span').textContent='オンライン対戦 ｜ '+role
     $('#invite input').value=location.href
     $('#local').hidden=!['localhost','127.0.0.1','[::1]'].includes(location.hostname)
     timer=setInterval(()=>request('state'),onlineDelay)
   }
   version=data.version
   ready=data.ready
   g=data.game
   $('#invite').hidden=!data.waiting
   $('#board').hidden=data.waiting
   if(!data.waiting)render()
 }catch{
   $('#notice').textContent=version<0?'接続できません。再読み込みしてください。':'再接続しています…'
  }finally{
   busy=false
   const pending=queuedMove
   queuedMove=null
   if(pending&&pending.version===version)request('move',pending.action)
 }
}
function connect(op){
 clearTimeout(timer)
 online=true
 $('#round').textContent=''
 $('#board').hidden=true
 $('#mode').innerHTML='<span>接続中…</span><a href="./">CPU戦に戻る</a>'
 request(op)
}
$('#create').onclick=()=>connect('create')
$('#copy').onclick=async()=>{
 const input=$('#invite input')
 input.select()
 try{await navigator.clipboard.writeText(input.value);$('#copy').textContent='コピー済み'}
 catch{$('#notice').textContent='選択したリンクを手動でコピーしてください'}
}
if(id)connect(token?'state':'join')
else render()
