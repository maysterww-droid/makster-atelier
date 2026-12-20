// Local preference only; no server or publication settings are changed.
(()=>{const key='makster-office-theme',allowed=['light','dark','system'],media=matchMedia('(prefers-color-scheme: dark)');let preference='light';
try{const saved=localStorage.getItem(key);if(allowed.includes(saved))preference=saved}catch{}
const apply=()=>{const theme=preference==='system'?(media.matches?'dark':'light'):preference;document.documentElement.dataset.theme=theme;document.documentElement.style.colorScheme=theme;const meta=document.querySelector('meta[name=theme-color]');if(meta)meta.content=theme==='dark'?'#171715':'#f6f2e9';const select=document.getElementById('officeTheme742');if(select)select.value=preference;};
window.MaksterTheme742={apply};apply();
media.addEventListener('change',()=>{if(preference==='system')apply()});
document.addEventListener('DOMContentLoaded',()=>{const select=document.getElementById('officeTheme742');apply();document.addEventListener('change',e=>{if(e.target.id!=='officeTheme742'||!allowed.includes(e.target.value))return;preference=e.target.value;try{localStorage.setItem(key,preference)}catch{}apply()})});
})();
