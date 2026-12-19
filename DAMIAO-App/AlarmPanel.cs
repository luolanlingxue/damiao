using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using System.Collections.Generic;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
partial class Damiao {
 WebView2 alarmView;string alarmPanelLast="";
 internal static DateTime NextAlarmTime(int hour,int minute,string repeat,DateTime utcNow){
  var local=utcNow.ToLocalTime();var target=local.Date.AddHours(hour).AddMinutes(minute);if(target<=local)target=target.AddDays(1);
  while(repeat=="weekdays"&&(target.DayOfWeek==DayOfWeek.Saturday||target.DayOfWeek==DayOfWeek.Sunday))target=target.AddDays(1);
  return target.ToUniversalTime();
 }
 async void ShowAlarms(){
  if(!ready){MessageBox.Show("大喵还在准备，请稍后打开。","大喵闹钟");return;}
  if(alarmWindow!=null&&!alarmWindow.IsDisposed){alarmWindow.Show();alarmWindow.Activate();return;}
  var form=new Form{Text="大喵 · 暖暖的闹钟",Icon=Icon,ClientSize=new Size(480,720),MinimumSize=new Size(440,600),StartPosition=FormStartPosition.CenterScreen,BackColor=Color.FromArgb(249,247,243)};alarmWindow=form;alarmClock=null;
  var browser=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=Color.FromArgb(249,247,243)};alarmView=browser;form.Controls.Add(browser);form.FormClosed+=(s,e)=>{browser.Dispose();if(alarmView==browser)alarmView=null;alarmPanelLast="";};form.Show();
  try{await browser.EnsureCoreWebView2Async(view.CoreWebView2.Environment);if(form.IsDisposed)return;using(var dpi=Graphics.FromHwnd(form.Handle))browser.ZoomFactor=96.0/dpi.DpiX;
   browser.CoreWebView2.SetVirtualHostNameToFolderMapping("damiao.local",Path.Combine(root,"web"),CoreWebView2HostResourceAccessKind.DenyCors);browser.CoreWebView2.Settings.AreDefaultContextMenusEnabled=false;browser.CoreWebView2.Settings.AreDevToolsEnabled=false;browser.CoreWebView2.NewWindowRequested+=(s,e)=>e.Handled=true;browser.CoreWebView2.NavigationStarting+=(s,e)=>{if(e.Uri!="https://damiao.local/alarm-panel.html")e.Cancel=true;};
   browser.CoreWebView2.WebMessageReceived+=(s,e)=>{if(e.Source!="https://damiao.local/alarm-panel.html")return;try{var cmd=json.Deserialize<Dictionary<string,object>>(e.TryGetWebMessageAsString());AlarmPanelCommand(cmd);}catch(Exception ex){if(!form.IsDisposed)browser.CoreWebView2.PostWebMessageAsJson(json.Serialize(new{type="error",message=ex.Message}));}};
   browser.Source=new Uri("https://damiao.local/alarm-panel.html");
  }catch(Exception ex){if(!form.IsDisposed)MessageBox.Show(form,"闹钟窗口加载失败："+ex.Message,"大喵");}
 }
 async void VerifyModernAlarm(){
 var original=new List<CatAlarm>(alarms);var checks=Path.Combine(root,"checks","integration");Directory.CreateDirectory(checks);
 try{alarms.Clear();PublishAlarmPanel(true);await System.Threading.Tasks.Task.Delay(300);
 await alarmView.ExecuteScriptAsync("document.getElementById('add').click();document.getElementById('more-toggle').click();document.getElementById('title').value='暖暖的每日约定';document.getElementById('repeat').nextElementSibling.click();document.querySelector('.choice-menu [role=option]:nth-child(2)').click();document.getElementById('form').requestSubmit()");await System.Threading.Tasks.Task.Delay(450);
 if(alarms.Count!=1||alarms[0].Repeat!="daily"||alarms[0].Mode!="animation")throw new Exception("create/repeat/default mode failed");
 using(var file=File.Create(Path.Combine(checks,"alarm-modern-list.png")))await alarmView.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
 await alarmView.ExecuteScriptAsync("document.querySelector('.card-main').click()");await System.Threading.Tasks.Task.Delay(200);
 using(var file=File.Create(Path.Combine(checks,"alarm-modern-editor.png")))await alarmView.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
 await alarmView.ExecuteScriptAsync("document.getElementById('mode').nextElementSibling.click()");await System.Threading.Tasks.Task.Delay(120);var menuPosition=await alarmView.ExecuteScriptAsync("(()=>{const m=document.querySelector('.choice-menu'),b=document.getElementById('mode').nextElementSibling,r=m.getBoundingClientRect(),a=b.getBoundingClientRect();return m.closest('dialog')===document.getElementById('editor')&&m.matches(':popover-open')&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&Math.abs(r.left-a.left)<2})()");if(menuPosition!="true")throw new Exception("reminder menu is misplaced");using(var file=File.Create(Path.Combine(checks,"alarm-reminder-menu.png")))await alarmView.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);await alarmView.ExecuteScriptAsync("document.querySelector('.choice-menu [role=option]:nth-child(2)').click();document.getElementById('volume').value='42';document.getElementById('form').requestSubmit()");await System.Threading.Tasks.Task.Delay(250);if(alarms[0].Mode!="both"||alarms[0].Repeat!="daily"||alarms[0].Volume!=42)throw new Exception("daily popup+sound save failed");await alarmView.ExecuteScriptAsync("document.querySelector('.card-main').click()");await System.Threading.Tasks.Task.Delay(150);var soundSettings=await alarmView.ExecuteScriptAsync("document.getElementById('mode').value==='both'&&document.getElementById('repeat').value==='daily'&&!document.getElementById('volume-field').hidden");if(soundSettings!="true")throw new Exception("daily popup+sound editor restore failed");
 await alarmView.ExecuteScriptAsync("document.getElementById('cancel').click();document.getElementById('tab-countdown').click();document.querySelector('[data-preset=\"5\"]').click();document.getElementById('form').requestSubmit()");await System.Threading.Tasks.Task.Delay(350);
 if(alarms.Count!=2||alarms[1].DurationSeconds!=300)throw new Exception("quick countdown failed");
 await alarmView.ExecuteScriptAsync("document.querySelector('.toggle').click()");await System.Threading.Tasks.Task.Delay(200);if(alarms[1].Enabled||alarms[1].PausedSeconds<=290)throw new Exception("pause failed");
 await alarmView.ExecuteScriptAsync("document.querySelector('.toggle').click()");await System.Threading.Tasks.Task.Delay(200);if(!alarms[1].Enabled||(alarms[1].Due-DateTime.UtcNow).TotalSeconds<290)throw new Exception("resume failed");
 using(var file=File.Create(Path.Combine(checks,"alarm-modern-countdown.png")))await alarmView.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
 File.WriteAllText(Path.Combine(checks,"alarm-modern-check.txt"),"PASS: actual panel create, daily repeat, ringtone save/restore and volume, silent animated default, quick countdown, pause and resume");
 }catch(Exception ex){File.WriteAllText(Path.Combine(checks,"alarm-modern-check.txt"),ex.ToString());}finally{alarms.Clear();alarms.AddRange(original);SaveAlarms();if(confirmation!=null)confirmation.Close();}
 }
 WebView2 AlarmTarget{get{return hubPage=="alarms"&&hubView!=null&&!hubView.IsDisposed?hubView:alarmView;}}
 void PublishAlarmPanel(bool force=false){var target=AlarmTarget;if(target==null||target.IsDisposed||target.CoreWebView2==null)return;var rows=new List<object>();foreach(var a in alarms){var local=a.Due.ToLocalTime();rows.Add(new{id=a.Id,title=a.Title,kind=a.Kind,repeat=a.Repeat,mode=a.Mode,volume=a.Volume,enabled=a.Enabled,due=new DateTimeOffset(a.Due).ToUnixTimeMilliseconds(),duration=a.DurationSeconds,paused=a.PausedSeconds,hour=local.Hour,minute=local.Minute});}string payload=json.Serialize(new{type="state",alarms=rows});if(force||payload!=alarmPanelLast){alarmPanelLast=payload;target.CoreWebView2.PostWebMessageAsJson(payload);}}
 void AlarmPanelCommand(Dictionary<string,object> cmd){
  string action=Convert.ToString(cmd["type"]);if(action=="ready"){PublishAlarmPanel(true);if(diagnostics&&Array.IndexOf(Environment.GetCommandLineArgs(),"--pose=alarm-modern")>=0)VerifyModernAlarm();return;}
  string id=cmd.ContainsKey("id")?Convert.ToString(cmd["id"]):"";var a=alarms.Find(x=>x.Id==id);var now=DateTime.UtcNow;
  if(action=="delete"){if(a!=null)alarms.Remove(a);SaveAlarms();return;}
  if(action=="toggle"){
   if(a==null)return;bool enabled=Convert.ToBoolean(cmd["enabled"]);if(enabled){if(a.Kind=="alarm")a.Due=NextAlarmTime(a.Due.ToLocalTime().Hour,a.Due.ToLocalTime().Minute,a.Repeat,now);else{a.Due=now.AddSeconds(a.PausedSeconds>0?a.PausedSeconds:a.DurationSeconds);a.PausedSeconds=0;}a.Created=now;}else if(a.Kind=="countdown")a.PausedSeconds=Math.Max(0,(a.Due-now).TotalSeconds);a.Enabled=enabled;SaveAlarms();return;
  }
  if(action!="save")return;
  string kind=Convert.ToString(cmd["kind"]),repeat=Convert.ToString(cmd["repeat"]),mode=Convert.ToString(cmd["mode"]);if(kind!="alarm"&&kind!="countdown")throw new Exception("请选择闹钟或倒计时。");if(Array.IndexOf(new[]{"popup","sound","both","animation"},mode)<0)throw new Exception("请选择提醒方式。");if(Array.IndexOf(new[]{"once","daily","weekdays"},repeat)<0)throw new Exception("请选择重复方式。");
  int hour=Convert.ToInt32(cmd["hour"]),minute=Convert.ToInt32(cmd["minute"]),volume=Convert.ToInt32(cmd["volume"]);double duration=Convert.ToDouble(cmd["duration"]);if(hour<0||hour>23||minute<0||minute>59||volume<0||volume>100||double.IsNaN(duration)||double.IsInfinity(duration)||duration<1||duration>604800)throw new Exception("请检查时间，倒计时支持 1 秒至 7 天。");
  string title=Convert.ToString(cmd["title"]).Trim();if(title.Length>60)title=title.Substring(0,60);if(title==""||title=="暖暖的倒计时"||title=="暖暖的小约定")title="和暖暖的小约定";
  if(a==null){a=new CatAlarm();alarms.Add(a);}a.Kind=kind;a.Title=title;a.Repeat=kind=="alarm"?repeat:"once";a.Mode=mode=="sound"||mode=="both"?"both":"animation";a.Volume=volume;a.DurationSeconds=duration;a.PausedSeconds=0;a.Created=now;a.Due=kind=="alarm"?NextAlarmTime(hour,minute,repeat,now):now.AddSeconds(duration);a.Enabled=true;SaveAlarms();ConfirmAlarm();AlarmTarget.CoreWebView2.PostWebMessageAsJson("{\"type\":\"saved\"}");
 }
}
