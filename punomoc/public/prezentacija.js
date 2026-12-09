const S=[...document.querySelectorAll('.slide')];let i=Math.max(0,Math.min(S.length-1,(parseInt(location.hash.slice(1))||1)-1));
function go(n){i=Math.max(0,Math.min(S.length-1,n));S.forEach((s,k)=>s.classList.toggle('on',k===i));document.getElementById('pg').textContent=(i+1)+' / '+S.length;history.replaceState(null,'','#'+(i+1));}
document.getElementById('prev').onclick=()=>go(i-1);document.getElementById('next').onclick=()=>go(i+1);
addEventListener('keydown',e=>{if(['ArrowRight','PageDown',' '].includes(e.key)){e.preventDefault();go(i+1)}if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();go(i-1)}});
// brojevi slajdova sami
S.forEach((s,k)=>{const n=s.querySelector('.foot span:last-child');if(n)n.textContent=k+1;});
// žive aplikacije: skaliraj 1200x680 u okvir slajda
const FR=[...document.querySelectorAll('.app-frame')];
function fit(){FR.forEach(fr=>{const ifr=fr.querySelector('iframe');if(!fr.offsetWidth||!ifr)return;const sc=Math.min(fr.clientWidth/1200,fr.clientHeight/680);ifr.style.transform='scale('+sc+')';ifr.style.left=((fr.clientWidth-1200*sc)/2)+'px';});}
FR.forEach(fr=>new ResizeObserver(fit).observe(fr));addEventListener('resize',fit);
// strelice rade i kad je fokus u aplikaciji (osim kad se piše u polje)
FR.forEach(fr=>{const ifr=fr.querySelector('iframe');ifr.addEventListener('load',()=>{try{ifr.contentWindow.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA/.test(e.target.tagName))return;if(['ArrowRight','PageDown'].includes(e.key)){e.preventDefault();go(i+1)}if(['ArrowLeft','PageUp'].includes(e.key)){e.preventDefault();go(i-1)}});}catch{}});});
const _go=go;go=function(n){_go(n);requestAnimationFrame(fit);};
go(i);
