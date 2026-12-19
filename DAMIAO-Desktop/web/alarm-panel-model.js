(function(root){
 const pad=n=>String(n).padStart(2,'0');
 function remaining(a,now=Date.now()){return Math.max(0,a.enabled?Math.ceil((a.due-now)/1000):Math.ceil(a.paused||0));}
 function duration(seconds){seconds=Math.max(0,Math.ceil(seconds));const h=Math.floor(seconds/3600),m=Math.floor(seconds/60)%60;return h?h+':'+pad(m)+':'+pad(seconds%60):Math.floor(seconds/60)+':'+pad(seconds%60);}
 function until(seconds){seconds=Math.max(0,Math.ceil(seconds));if(seconds<60)return seconds+' 秒后';const m=Math.ceil(seconds/60);return m<60?m+' 分钟后':Math.floor(m/60)+' 小时'+(m%60?' '+m%60+' 分钟':'')+'后';}
 function nextTime(h,m,repeat,now=Date.now()){const base=new Date(now),d=new Date(now);d.setHours(h,m,0,0);if(d<=base)d.setDate(d.getDate()+1);while(repeat==='weekdays'&&(d.getDay()===0||d.getDay()===6))d.setDate(d.getDate()+1);return d.getTime();}
 function card(a,now=Date.now()){const repeat={once:'仅一次',daily:'每日提醒',weekdays:'周一至周五'}[a.repeat]||'仅一次';return{time:a.kind==='alarm'?pad(a.hour)+':'+pad(a.minute):duration(a.enabled||a.paused?remaining(a,now):a.duration),meta:a.kind==='alarm'?repeat+(a.enabled?' · '+until(remaining(a,now)):' · 已关闭'):a.enabled?'倒计时进行中':a.paused?'已暂停 · 点击开关继续':'已结束 · 点击开关重新开始'};}
 const api={pad,remaining,duration,until,nextTime,card};root.AlarmPanelModel=api;if(typeof module!=='undefined')module.exports=api;
})(typeof window!=='undefined'?window:globalThis);
