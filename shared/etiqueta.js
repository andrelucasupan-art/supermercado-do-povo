/* Supermercado do Povo — etiquetas de preço (gôndola) para impressora térmica de 80 mm
   Gera o código de barras (EAN-13 ou Code 128) em SVG, sem biblioteca externa. */
window.ETQ=(()=>{
'use strict';
/* ---------- EAN-13 ---------- */
const EL=['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const ER=EL.map(s=>s.replace(/./g,c=>c==='0'?'1':'0'));
const EG=ER.map(s=>s.split('').reverse().join(''));
const PAR=['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
function digitoEan(d12){let s=0;for(let i=0;i<12;i++)s+=(+d12[i])*(i%2?3:1);return (10-s%10)%10}
function eanValido(c){if(/^\d{12}$/.test(c))c='0'+c;return /^\d{13}$/.test(c)&&digitoEan(c)===+c[12]?c:null}
function ean13(c){const p=PAR[+c[0]];let m='101';
  for(let i=1;i<=6;i++)m+=(p[i-1]==='L'?EL:EG)[+c[i]];m+='01010';
  for(let i=7;i<=12;i++)m+=ER[+c[i]];return m+'101'}

/* ---------- Code 128 (B para texto, C para números) ---------- */
const C128='212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112'.split(' ');
function code128(t){let v;
  if(/^\d+$/.test(t)&&t.length>=4){v=[105];const n=t.length-t.length%2;for(let i=0;i<n;i+=2)v.push(+t.substr(i,2));if(n<t.length)v.push(100,t.charCodeAt(n)-32)}
  else{t=t.replace(/[^\x20-\x7e]/g,'?');v=[104,...[...t].map(ch=>ch.charCodeAt(0)-32)]}
  let s=v[0];for(let i=1;i<v.length;i++)s+=v[i]*i;v.push(s%103,106);
  let m='';for(const x of v){const w=C128[x];for(let i=0;i<w.length;i++)m+=(i%2?'0':'1').repeat(+w[i])}return m}

/* Monta o SVG. A largura de cada barra é um número inteiro de pontos da impressora (203 dpi = 8 pontos/mm). */
function barras(codigo,maxMm){codigo=String(codigo||'').trim();if(!codigo)return '';
  const e=eanValido(codigo);const mods=e?ean13(e):code128(codigo);const quiet=e?9:10;const total=mods.length+quiet*2;
  const pts=Math.max(1,Math.min(3,Math.floor(maxMm*8/total)));const mod=pts/8;const w=total*mod;
  let r='';for(let i=0;i<mods.length;){if(mods[i]==='1'){let j=i;while(mods[j]==='1')j++;r+=`<rect x="${quiet+i}" y="0" width="${j-i}" height="1"/>`;i=j}else i++}
  return `<svg class="bc" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} 1" preserveAspectRatio="none" style="width:${w.toFixed(3)}mm" shape-rendering="crispEdges">${r}</svg><div class="bcn">${esc(e||codigo)}</div>`}

const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const moeda=n=>(+n||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const qtd=n=>(+n||0).toLocaleString('pt-BR',{maximumFractionDigits:3});

/* Uma etiqueta igual à do mercado: nome em cima, "R$" + preço grande à esquerda, código de barras à direita */
function html(p){const un=p.unidade&&p.unidade!=='UN'?`<span class="un">/${esc(p.unidade.toLowerCase())}</span>`:'';
  const at=+p.atacado_qtd>0&&+p.atacado_preco>0?`<div class="at">A partir de ${qtd(p.atacado_qtd)}: R$ ${moeda(p.atacado_preco)}</div>`:'';
  let nm=String(p.nome||'').toUpperCase().trim();if(nm.length>62)nm=nm.slice(0,60).trim()+'…';
  return `<div class="etq"><div class="nm${nm.length>30?' lg':''}">${esc(nm)}</div><div class="ln"><div class="pr"><div><span class="rs">R$</span><span class="vl">${moeda(p.preco)}</span>${un}</div>${at}</div><div class="cb">${barras(p.codigo,40)}</div></div></div>`}

/* lista = [{produto, copias}] ; cortar = true (cada etiqueta separada) ou false (tudo numa tira) */
function imprimir(lista,cortar){let area=document.getElementById('etqArea');
  if(!area){area=document.createElement('div');area.id='etqArea';document.body.appendChild(area)}
  const itens=[];lista.forEach(i=>{for(let k=0;k<Math.max(1,Math.min(50,+i.copias||1));k++)itens.push(html(i.produto))});
  if(!itens.length)return false;
  area.className=cortar?'cortar':'tira';area.innerHTML=itens.join('');
  let st=document.getElementById('etqPage');if(!st){st=document.createElement('style');st.id='etqPage';document.head.appendChild(st)}
  st.textContent=cortar?'@media print{@page{size:80mm 30mm;margin:0}}':'@media print{@page{margin:2mm 0}}';
  document.body.classList.add('imp-etq');
  const fim=()=>{document.body.classList.remove('imp-etq');st.textContent='';area.innerHTML='';removeEventListener('afterprint',fim)};
  addEventListener('afterprint',fim);setTimeout(()=>{try{window.print()}catch(e){fim()}},150);return true}

return {html,imprimir,barras,eanValido};
})();
