const el=id=>document.getElementById(id)
const rate=([n,k])=>(100*k/n).toFixed(1)
const labels=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
const choices=[
 ['shared','Same bounties','15 bounties with claims in both windows.'],
 ['excludingLargest','Omit #1531','The same group without its largest contributor.'],
 ['returning','Same wallets','39 wallets with claims in both windows.']
]
function button(parent,label,fn){
 const b=document.createElement('button')
 b.textContent=label
 b.onclick=()=>{for(const t of parent.children)t.setAttribute('aria-pressed',String(t===b));fn()}
 parent.append(b)
 return b
}
fetch('results.json').then(r=>r.json()).then(d=>{
 for(const [key,label,caption] of choices){
 const b=button(el('controls'),label,()=>{
 let pic='<svg viewBox="0 0 420 252" role="img" aria-label="Agent keywords as a percentage of claims, November to December"><g font-family="Arial" fill="#18221e" font-size="17">'
 for(let i=0;i<=40;i+=10)pic+='<path d="M88 '+(213-i*4)+'h244" stroke="#cacbc2"/>'
 for(const [k,l,color] of [['all','All claims','#b83b1b'],[key,label,'#1841ba']]){
 const [a,z]=d[k].map(rate),y=213-a*4,h=213-z*4
 const j=k==='all'?24:-14
 pic+='<g fill="'+color+'"><path stroke="'+color+'" stroke-width="4" d="M88 '+y+' L332 '+h+'"/><circle cx="88" cy="'+y+'" r="6"/><circle cx="332" cy="'+h+'" r="6"/><g font-size="21" font-weight="bold"><text x="77" y="'+(y+(key==='shared'?j:7))+'" text-anchor="end">'+a+'%</text><text x="344" y="'+(h+7)+'">'+z+'%</text></g><text x="210" text-anchor="middle" y="'+((y+h)/2+(k==='all'&&key==='shared'?30:k==='all'?-24:key==='shared'?-15:29))+'" font-weight="bold">'+l+'</text></g>'
 }
 el('slope').innerHTML=pic+'<text x="88" y="239" text-anchor="middle">NOV 1–18</text><text x="332" y="239" text-anchor="middle">DEC 1–18</text></g></svg>'
 el('explain').textContent=caption+' '+d[key].map(([n,h])=>h+'/'+n).join(' → ')+'. All claims: 193/518 → 121/836.'
 })
 if(key==='shared')b.click()
 }
 d.monthly.forEach((r,i)=>{
 const [n,h,t,w,k]=r,p=rate(r)
 const b=button(el('bars'),labels[i],()=>el('readout').textContent=labels[i]+' · '+h+' of '+n+' claims ('+p+'%) matched. '+t+' used AI terms. '+w+' wallets across '+k+' bounties.')
 b.innerHTML='<span>'+p+'%</span><b style="height:'+p*1.95+'%"></b>'+labels[i]
 if(i===11)b.click()
 })
 for(const [id,rows] of Object.entries(d.byBounty)){
 const [chain,n]=id.split('/'),c=chain==='1'?'mainnet':'base'
 el('pairs').insertAdjacentHTML('beforeend','<tr><td><a href="https://poidh.xyz/'+c+'/bounty/'+n+'">'+c+' #'+n+'</a></td>'+rows.map(([a,b])=>'<td>'+b+' / '+a+'</td>').join('')+'</tr>')
 }
})
