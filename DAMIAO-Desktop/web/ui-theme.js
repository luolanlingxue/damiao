(()=>{
 const key='damiao-ui-theme';let theme='light';try{theme=localStorage.getItem(key)==='dark'?'dark':'light';}catch{}
 function apply(value,save=false){theme=value==='dark'?'dark':'light';document.documentElement.dataset.theme=theme;if(save)try{localStorage.setItem(key,theme);}catch{}const button=document.getElementById('nav-theme');if(button){button.textContent=theme==='dark'?'☀':'☾';const title=theme==='dark'?'切换到日间模式':'切换到黑夜模式';button.title=title;button.setAttribute('aria-label',title);button.setAttribute('aria-pressed',String(theme==='dark'));}return theme;}
 window.DamiaoTheme={toggle:()=>apply(theme==='dark'?'light':'dark',true),refresh:()=>apply(theme),get current(){return theme;}};apply(theme);window.addEventListener('storage',e=>{if(e.key===key)apply(e.newValue);});
})();
