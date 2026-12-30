// Keeps the full desktop toolset available on small touch screens.
export function installMobileControls({getStep,setStep,viewer}){
 const bar=document.getElementById('mobileNav'),stage=document.getElementById('stage');
 const jump=(node)=>node?.scrollIntoView({block:'start',behavior:'smooth'});
 bar.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.dataset.mobile==='scene')jump(stage);
  else if(b.dataset.mobile==='params'){if(document.body.classList.contains('client-mode'))setStep(0,true);jump(document.querySelector('.controls'));}
  else if(b.dataset.mobile==='products'){setStep(2,true);jump(document.querySelector('.controls'));}
  else if(b.dataset.mobile==='analysis'){setStep(3,true);jump(document.querySelector(document.body.classList.contains('client-mode')?'.controls':'.analysis'));}
 });
 function leave(){stage.classList.remove('mobile-expanded');document.body.classList.remove('mobile-expanded-body');viewer.resize?.();}
 window.addEventListener('keydown',e=>{if(e.key==='Escape')leave();});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)viewer.resize?.();});
 return {toggleExpanded(){if(stage.classList.contains('mobile-expanded')){leave();return;}stage.classList.add('mobile-expanded');document.body.classList.add('mobile-expanded-body');requestAnimationFrame(()=>viewer.resize?.());}};
}
