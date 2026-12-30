(function(){
 const nav=document.getElementById('labRoomPurpose'), btn=document.getElementById('modeToggle');
 if(!nav||!btn)return;
 const sync=()=>{const t=document.body.dataset.roomType||'studio';nav.querySelectorAll('[data-room-purpose]').forEach(x=>{const yes=x.dataset.roomPurpose===t;x.setAttribute('aria-pressed',String(yes));});}
 new MutationObserver(sync).observe(document.body,{attributes:true,attributeFilter:['data-room-type']});
 nav.addEventListener('click',e=>{const target=e.target.closest('[data-room-purpose]');if(!target)return;const t=target.dataset.roomPurpose;if(t===document.body.dataset.roomType)return;document.dispatchEvent(new CustomEvent('acoustic:room-type',{detail:t}));sync();});
 // The existing application handler remains the single source of truth. Only prevent pointer clicks on the already selected segment; keyboard activation toggles normally.
 btn.addEventListener('click',e=>{if(e.detail!==0){const box=btn.getBoundingClientRect(),fraction=(e.clientX-box.left)/box.width, simple=document.body.classList.contains('client-mode');if((fraction<.47&&simple)||(fraction>.53&&!simple)){e.stopImmediatePropagation();e.preventDefault();}}},true);
 sync();
})();
