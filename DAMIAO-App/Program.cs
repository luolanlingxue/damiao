using System;
using System.IO;
using System.IO.Compression;
using System.Drawing;
using System.Drawing.Imaging;
using System.Windows.Forms;
using System.Web.Script.Serialization;
using System.Collections.Generic;
using System.Runtime.InteropServices;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;

class Preferences {
 public bool FollowMouse=true; public bool AnimationSounds=true; public bool PianoMode=false; public int PianoVolume=60,PianoOctave=0; public string KeySoundStyle="classic"; public int KeySoundVolume=70; public int Scale=70, KeyboardScale=0, MouseScale=0, X=-1,Y=-1; public bool GloveCursor=true; public bool TapSound=false; public bool Top=true,KeySound=false,Stars=true,PopSound=true,CatView=true;
 public string PackFolder="",Atlas=""; public bool EdgeHide=true;
}
partial class Damiao:Form {
 readonly string root=AppDomain.CurrentDomain.BaseDirectory;
 readonly JavaScriptSerializer json=new JavaScriptSerializer{MaxJsonLength=32*1024*1024};
 Form pianoWindow;WebView2 pianoView;bool pianoEditing;
 readonly WebView2 view=new WebView2(); readonly Form renderer=new Form();
 readonly Timer frames=new Timer(),events=new Timer(); readonly Queue<object> pending=new Queue<object>();
 readonly Dictionary<int,string> codes=new Dictionary<int,string>(); readonly HashSet<string> held=new HashSet<string>();
 readonly Timer pointerTimer=new Timer();GlovePointer[] petGloves,clickGloves,pinchGloves;int gloveFrame,pointerPress,pointerPinch;DateTime pointerHeldSince=DateTime.MinValue;bool pointerWasDown;DateTime pointerPressUntil=DateTime.MinValue;GlovePointer glove; Preferences prefs=new Preferences(); NotifyIcon tray; ContextMenuStrip menu; Form settings,developer; Label developerState; string animationState="loading";readonly System.Diagnostics.Stopwatch fpsWatch=System.Diagnostics.Stopwatch.StartNew();int paintedFrames;
 bool entryPending;Timer entryFallback;bool exitPending,exitApproved;Point exitLocation;Timer exitFallback;bool landingActive;bool grabbed; DateTime dockAfter=DateTime.MinValue; bool ready,busy,closing,through,paused,dragging,dragPending,assetsReady; int frameCount,keyEvents,mouseEvents; readonly bool diagnostics=Array.IndexOf(Environment.GetCommandLineArgs(),"--diagnostics")>=0; Point dragAt,windowAt,lastMouse; Bitmap picture;
 string dockEdge="";double dockValue; DateTime dockHover=DateTime.MinValue,dockLeave=DateTime.UtcNow,dockHold=DateTime.MinValue,dockTick=DateTime.UtcNow;
 IntPtr keyboardHook,mouseHook; Native.HookProc keyProc,mouseProc; ToolStripMenuItem throughItem,pauseItem,pianoItem;
 [STAThread]static void Main(){bool fresh;using(var mutex=new System.Threading.Mutex(true,"Local\\DAMIAO.Desktop.v2",out fresh)){if(!fresh){MessageBox.Show("大喵已经在运行，请通过系统托盘打开设置。","DAMIAO");return;}Native.SetProcessDPIAware();Application.EnableVisualStyles();Application.SetCompatibleTextRenderingDefault(false);Application.Run(new Damiao());}}
 protected override CreateParams CreateParams{get{var p=base.CreateParams;p.ExStyle|=0x80000;if(!diagnostics)p.ExStyle|=0x80;return p;}}
 public Damiao(){
  Icon=new Icon(Path.Combine(root,"assets","damiao.ico"));Text="大喵 DAMIAO";FormBorderStyle=FormBorderStyle.None;ShowInTaskbar=diagnostics;
  try{prefs=json.Deserialize<Preferences>(File.ReadAllText(Path.Combine(root,"data","settings.json")))??new Preferences();}catch{}prefs.PianoMode=false;prefs.Scale=Math.Max(60,Math.Min(100,prefs.Scale));prefs.KeyboardScale=Math.Max(60,Math.Min(100,prefs.KeyboardScale==0?prefs.Scale:prefs.KeyboardScale));prefs.MouseScale=Math.Max(60,Math.Min(100,prefs.MouseScale==0?prefs.Scale:prefs.MouseScale));
  glove=new GlovePointer();petGloves=new GlovePointer[12];for(int i=0;i<12;i++)petGloves[i]=new GlovePointer(i+1);
  clickGloves=new GlovePointer[4];for(int i=0;i<4;i++)clickGloves[i]=new GlovePointer(-i-1);
  pinchGloves=new GlovePointer[6];for(int i=0;i<6;i++)pinchGloves[i]=new GlovePointer(-4,(i+1)/6f);
  pointerTimer.Interval=25;pointerTimer.Tick+=(sender,args)=>{
   bool over=Visible&&!through&&Native.WindowFromPoint(System.Windows.Forms.Cursor.Position)==Handle;
   // The WebView owns its arrow/text/resize cursor. Never refresh the pet glove over UI windows.
   if(!over&&!grabbed){gloveFrame=pointerPress=pointerPinch=0;pointerWasDown=false;pointerHeldSince=DateTime.MinValue;return;}
   bool down=(Control.MouseButtons&MouseButtons.Left)!=0;
   if(down&&(over||grabbed)&&!pointerWasDown)pointerHeldSince=DateTime.UtcNow;
   bool pinching=down&&(grabbed||over)&&((DateTime.UtcNow-pointerHeldSince).TotalMilliseconds>=280);
   pointerPinch=pinching?Math.Min(6,pointerPinch+1):Math.Max(0,pointerPinch-1);
   if(down&&over&&!pointerWasDown){pointerPress=1;pointerPressUntil=DateTime.UtcNow.AddMilliseconds(65);}
   else if(pointerPress>0)pointerPress=(DateTime.UtcNow<pointerPressUntil)?Math.Min(4,pointerPress+1):Math.Max(0,pointerPress-1);
   pointerWasDown=down;
   bool petting=over&&!dragging&&dockEdge==""&&animationState=="pet";
   var desired=prefs.GloveCursor?(pointerPinch>0?pinchGloves[pointerPinch-1].Cursor:pointerPress>0?clickGloves[pointerPress-1].Cursor:petting?petGloves[(gloveFrame++/2)%12].Cursor:glove.Cursor):Cursors.Default;
   if(Cursor.Handle!=desired.Handle)Cursor=desired;
   if(!petting)gloveFrame=0;
  };pointerTimer.Start();Cursor=prefs.GloveCursor?glove.Cursor:Cursors.Default;TopMost=prefs.Top;ClientSize=DesktopSize();
  var area=Screen.PrimaryScreen.WorkingArea;StartPosition=FormStartPosition.Manual;
  Location=prefs.X>=area.Left&&prefs.X<area.Right-60&&prefs.Y>=area.Top&&prefs.Y<area.Bottom-60?new Point(prefs.X,prefs.Y):new Point(area.Right-Width-24,area.Bottom-Height-12);
  VisibleChanged+=(s,e)=>Script("window.desktopVisible="+(Visible?"true":"false"));
  BuildMenu();InitAlarms();InitKeys();gameInput=new GameInput();lastMouse=Cursor.Position;sentMouse=lastMouse;
  renderer.Text="DAMIAO 动画引擎";renderer.FormBorderStyle=FormBorderStyle.None;renderer.ShowInTaskbar=false;renderer.StartPosition=FormStartPosition.Manual;renderer.Bounds=new Rectangle(-20000,-20000,800,650);renderer.Controls.Add(view);view.Dock=DockStyle.Fill;view.DefaultBackgroundColor=Color.Transparent;
  Load+=async(s,e)=>{try{
   renderer.Show();
   var options=new CoreWebView2EnvironmentOptions("--disable-background-timer-throttling --disable-renderer-backgrounding --disable-features=CalculateNativeWinOcclusion --autoplay-policy=no-user-gesture-required");
   var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"data","webview-desktop"),options);
   await view.EnsureCoreWebView2Async(env);using(var dpi=Graphics.FromHwnd(renderer.Handle))view.ZoomFactor=96.0/dpi.DpiX;
   view.CoreWebView2.SetVirtualHostNameToFolderMapping("damiao.local",Path.Combine(root,"web"),CoreWebView2HostResourceAccessKind.DenyCors);
   view.CoreWebView2.Settings.AreDevToolsEnabled=false;view.CoreWebView2.Settings.AreDefaultContextMenusEnabled=false;
   view.CoreWebView2.WebMessageReceived+=(o,a)=>{if(!a.Source.StartsWith("https://damiao.local/"))return;string message=a.TryGetWebMessageAsString();if(diagnostics&&message=="alarm-verify"){VerifyAlarm();return;}if(message=="entry-started"){entryPending=true;if(entryFallback!=null){entryFallback.Stop();entryFallback.Dispose();}entryFallback=new Timer{Interval=8000};entryFallback.Tick+=(es,ee)=>{entryFallback.Stop();entryPending=false;Script("window.EntryAnimation.cancel()");};entryFallback.Start();return;}if(message=="entry-complete"){entryPending=false;if(entryFallback!=null)entryFallback.Stop();return;}if(message=="exit-complete"&&exitPending){FinishExit(true);return;}if(message.StartsWith("piano-panel:")){if(hubPage=="piano"&&hubView!=null&&!hubView.IsDisposed&&hubView.CoreWebView2!=null)hubView.CoreWebView2.PostWebMessageAsJson(message.Substring(12));if(pianoView!=null&&!pianoView.IsDisposed&&pianoView.CoreWebView2!=null)pianoView.CoreWebView2.PostWebMessageAsJson(message.Substring(12));return;}if(diagnostics&&message.StartsWith("suite-result:")){Directory.CreateDirectory(Path.Combine(root,"checks","integration"));File.WriteAllText(Path.Combine(root,"checks","integration","latest-suite.json"),message.Substring(13));}if(diagnostics&&message.StartsWith("check-export:")){var shot=json.Deserialize<Dictionary<string,string>>(message.Substring(13));if(Array.IndexOf(new[]{"sleep","forced-seek","idle","drag","landing","dock","dock-drag","glass","exit-portal","exit-cute","exit-pull","exit-cross","entry-roll","entry-lid","entry-peek","entry-emerge"},shot["name"])>=0){string checks=Path.Combine(root,"checks","integration");Directory.CreateDirectory(checks);File.WriteAllBytes(Path.Combine(checks,shot["name"]+".png"),Convert.FromBase64String(shot["png"]));}}if(diagnostics&&message.StartsWith("art-export:")){var layers=json.Deserialize<Dictionary<string,string>>(message.Substring(11));string folder=Path.Combine(root,"assets","approved-layers");Directory.CreateDirectory(folder);foreach(string name in new[]{"approved-atlas.png","cape-front.png","cape-rear.png"})if(layers.ContainsKey(name))File.WriteAllBytes(Path.Combine(folder,name),Convert.FromBase64String(layers[name]));}if(message.StartsWith("state:")){animationState=message.Substring(6);if(developerState!=null&&!developerState.IsDisposed)developerState.Text="当前动作："+animationState;}if(message.StartsWith("runtime-error:"))File.AppendAllText(Path.Combine(root,"data","runtime-errors.txt"),DateTime.Now.ToString("s")+" "+message+Environment.NewLine);if(message=="lift-complete")landingActive=false;if(message.StartsWith("frame:")){try{PaintFrame(Convert.FromBase64String(message.Substring(6)));}catch{}view.CoreWebView2.PostWebMessageAsJson("{\"ack\":true}");}};view.CoreWebView2.NewWindowRequested+=(o,a)=>a.Handled=true;
   view.CoreWebView2.NavigationStarting+=(o,a)=>{if(!a.Uri.StartsWith("https://damiao.local/"))a.Cancel=true;};
   view.CoreWebView2.NavigationCompleted+=async(o,a)=>{if(!a.IsSuccess){MessageBox.Show("动画页面加载失败："+a.WebErrorStatus);return;}ready=true;await view.ExecuteScriptAsync("window.desktopReady=true;document.body.classList.add('desktop-mode')");ApplyOptions();if(Array.IndexOf(Environment.GetCommandLineArgs(),"--alarms")>=0)ShowAlarms();if(Array.IndexOf(Environment.GetCommandLineArgs(),"--hub")>=0)ShowHub(new Point(Screen.PrimaryScreen.WorkingArea.Right-440,120));if(diagnostics)Script("window.EntryAnimation.cancel()");if(diagnostics&&Array.IndexOf(Environment.GetCommandLineArgs(),"--verify-exit")>=0){var verifyTimer=new Timer{Interval=2500};verifyTimer.Tick+=(vs,ve)=>{verifyTimer.Stop();verifyTimer.Dispose();RequestExit();};verifyTimer.Start();}if(diagnostics){if(!Array.Exists(Environment.GetCommandLineArgs(),argument=>argument.StartsWith("--dock=")||argument.StartsWith("--pose=")))ShowSettings();foreach(string arg in Environment.GetCommandLineArgs())if(arg=="--pose=lift"||arg=="--pose=dizzy"){Script("window.setDesktopLift(true)"+(arg=="--pose=dizzy"?";window.desktopDizzyUntil=performance.now()+600000":""));SetThrough(true);}else if(arg=="--pose=inputs"){Script("press(\"KeyA\",true);press(\"Enter\",true);document.querySelector(\"[data-mouse=\u00270\u0027]\").classList.add(\"down\");document.querySelector(\"[data-mouse=\u00272\u0027]\").classList.add(\"down\")");SetThrough(true);}else if(arg=="--pose=stability"){Script("window.runPetStabilitySuite()");SetThrough(true);}else if(arg=="--pose=glass"){Script("window.demoGlassSeeking();seeking.demoGraceUntil=performance.now()+600000");SetThrough(true);}else if(arg=="--pose=hub-night")ShowHub(new Point(100,80));else if(arg=="--pose=hub-navigation")ShowHub(new Point(100,80));else if(arg=="--pose=size-check")VerifySizes();else if(arg=="--pose=hub-tabs")ShowHub(new Point(100,80));else if(arg=="--pose=hub-check")ShowHub(new Point(Screen.PrimaryScreen.WorkingArea.Right-440,120));else if(arg=="--pose=alarm-modern")ShowAlarms();else if(arg=="--pose=alarm-effects")VerifyReminderEffects();else if(arg=="--pose=click-check")VerifyPetClick();else if(arg=="--pose=alarm-check")Script("setTimeout(()=>window.chrome.webview.postMessage('alarm-verify'),1600)");else if(arg=="--pose=entry-preview")Script("window.entryCapture=true;setTimeout(()=>window.previewDesktopEntry(),1500)");else if(arg=="--pose=exit-preview")Script("window.exitCapture=true;setTimeout(()=>window.previewDesktopExit(),3000)");else if(arg=="--pose=grip")Script("mouseUntil=performance.now()+600000;gripAmount=1");else if(arg.StartsWith("--dock=")){BeginDock(arg.Substring(7));dockHold=DateTime.UtcNow.AddMinutes(10);SetThrough(true);}}if(prefs.PackFolder!="")ApplyPack(prefs.PackFolder,prefs.Atlas);if(diagnostics)Script("setTimeout(()=>window.exportApprovedArt(),2000)");};
   view.Source=new Uri("https://damiao.local/animation.html");
   keyProc=OnKey;mouseProc=OnMouse;keyboardHook=Native.SetWindowsHookEx(13,keyProc,Native.GetModuleHandle(null),0);mouseHook=Native.SetWindowsHookEx(14,mouseProc,Native.GetModuleHandle(null),0);
   if((keyboardHook==IntPtr.Zero||mouseHook==IntPtr.Zero)&&(gameInput==null||!gameInput.Ready))throw new Exception("全局键鼠监听安装失败");
   Native.RegisterHotKey(Handle,1,0x4003,0x44);
   frames.Interval=25;frames.Tick+=RenderFrame;frames.Start();events.Interval=16;events.Tick+=Flush;events.Start();
  }catch(Exception ex){MessageBox.Show(ex.Message,"DAMIAO 启动失败");Close();}};
  MouseDown+=(s,e)=>{if(e.Button==MouseButtons.Left){pointerPress=1;pointerPressUntil=DateTime.UtcNow.AddMilliseconds(65);}if(e.Button==MouseButtons.Right)ShowHub(Cursor.Position);};
  FormClosing+=(s,e)=>{if(!exitApproved&&ready&&e.CloseReason==CloseReason.UserClosing){e.Cancel=true;RequestExit();}};
  FormClosed+=(s,e)=>{closing=true;if(gameInput!=null)gameInput.Dispose();if(entryFallback!=null){entryFallback.Stop();entryFallback.Dispose();}if(exitFallback!=null){exitFallback.Stop();exitFallback.Dispose();}if(hub!=null&&!hub.IsDisposed)hub.Close();if(pianoWindow!=null&&!pianoWindow.IsDisposed)pianoWindow.Close();pointerTimer.Stop();pointerTimer.Dispose();frames.Stop();events.Stop();if(keyboardHook!=IntPtr.Zero)Native.UnhookWindowsHookEx(keyboardHook);if(mouseHook!=IntPtr.Zero)Native.UnhookWindowsHookEx(mouseHook);Native.UnregisterHotKey(Handle,1);Save();Cursor=Cursors.Default;if(glove!=null)glove.Dispose();if(pinchGloves!=null)foreach(var item in pinchGloves)if(item!=null)item.Dispose();if(clickGloves!=null)foreach(var item in clickGloves)if(item!=null)item.Dispose();if(petGloves!=null)foreach(var item in petGloves)if(item!=null)item.Dispose();Native.ReleasePaint();tray.Dispose();renderer.Close();if(picture!=null)picture.Dispose();};
 }
 void FinishExit(bool rendered=false){if(exitApproved)return;if(diagnostics)File.WriteAllText(Path.Combine(root,"data","exit-check.txt"),rendered?"renderer-complete":"fallback-close");exitApproved=true;if(exitFallback!=null)exitFallback.Stop();Close();}
 async void VerifyPetClick(){var dir=Path.Combine(root,"checks","integration");Directory.CreateDirectory(dir);try{await System.Threading.Tasks.Task.Delay(2500);OnMouseDown(new MouseEventArgs(MouseButtons.Left,1,335*prefs.Scale/100,200*prefs.Scale/100,0));await System.Threading.Tasks.Task.Delay(130);var moving=await view.ExecuteScriptAsync("petClickImpulses.length>=1&&petClickShake(performance.now()).y<-2");if(moving!="true")throw new Exception("click animation did not move: "+await view.ExecuteScriptAsync("JSON.stringify({count:petClickImpulses.length,locked:window.desktopInteractionLocked,dock:window.desktopDock,pose:petClickShake(performance.now()),fn:typeof window.bumpPetClick,ready:window.desktopReady})"));picture.Save(Path.Combine(dir,"pet-click-bounce.png"));OnMouseDown(new MouseEventArgs(MouseButtons.Left,1,335*prefs.Scale/100,200*prefs.Scale/100,0));await System.Threading.Tasks.Task.Delay(80);var repeated=await view.ExecuteScriptAsync("petClickImpulses.length>=2");if(repeated!="true")throw new Exception("repeated click did not stack");await System.Threading.Tasks.Task.Delay(1000);var settled=await view.ExecuteScriptAsync("petClickShake(performance.now()).y===0");if(settled!="true")throw new Exception("click bounce did not settle");File.WriteAllText(Path.Combine(dir,"pet-click-check.txt"),"PASS: native MouseDown reaches renderer, visible bounce, repeated clicks stack, settles to zero");}catch(Exception ex){File.WriteAllText(Path.Combine(dir,"pet-click-check.txt"),ex.ToString());}}
 void RequestExit(){
  if(exitPending)return;if(!ready){exitApproved=true;Close();return;}
  if(hub!=null)hub.Hide();exitLocation=Location;exitPending=true;Save();held.Clear();pending.Clear();grabbed=dragging=dragPending=false;
  if(pianoWindow!=null&&!pianoWindow.IsDisposed)pianoWindow.Close();if(settings!=null&&!settings.IsDisposed)settings.Hide();if(developer!=null&&!developer.IsDisposed)developer.Hide();
  Show();var area=Screen.FromControl(this).WorkingArea;Location=new Point(Math.Max(area.Left,Math.Min(Left,area.Right-Width)),Math.Max(area.Top,Math.Min(Top,area.Bottom-Height)));TopMost=true;SetThrough(true);
  exitFallback=new Timer{Interval=7500};exitFallback.Tick+=(s,e)=>FinishExit();exitFallback.Start();Script("window.beginDesktopExit()");
 }
 void BuildMenu(){
  menu=new ContextMenuStrip();menu.Items.Add("暖暖的闹钟与倒计时…",null,(s,e)=>ShowAlarms());menu.Items.Add("大喵设置…",null,(s,e)=>ShowSettings());
  menu.Items.Add("开发者模式…",null,(s,e)=>ShowDeveloper());
  pianoItem=new ToolStripMenuItem("钢琴演奏模式",null,(s,e)=>{prefs.PianoMode=!prefs.PianoMode;ApplyAudioOptions();}){Checked=prefs.PianoMode};menu.Items.Add(pianoItem);
  menu.Items.Add("打开钢琴小屋…",null,(s,e)=>ShowPianoPanel());
  menu.Items.Add("钢琴键位与设置…",null,(s,e)=>ShowPianoSettings());

  pauseItem=new ToolStripMenuItem("暂停键鼠交互",null,(s,e)=>{paused=!paused;pauseItem.Checked=paused;held.Clear();Script("release();mouseRelease()");});menu.Items.Add(pauseItem);
  throughItem=new ToolStripMenuItem("鼠标穿透（Ctrl+Alt+D恢复）",null,(s,e)=>SetThrough(!through));menu.Items.Add(throughItem);
  menu.Items.Add("导入资源包 ZIP…",null,(s,e)=>ImportPack());menu.Items.Add("恢复内置角色",null,(s,e)=>{prefs.PackFolder=prefs.Atlas="";Script("parts.src='expression-base-v1.png'");Save();});
  menu.Items.Add("显示 / 隐藏大喵",null,(s,e)=>{if(Visible)Hide();else{Show();SetThrough(false);}});menu.Items.Add("退出",null,(s,e)=>RequestExit());
  tray=new NotifyIcon{Icon=Icon,Text="大喵 DAMIAO · 右键设置",Visible=true};tray.MouseUp+=(s,e)=>{if(e.Button==MouseButtons.Right)ShowHub(Cursor.Position);};tray.DoubleClick+=(s,e)=>{Show();SetThrough(false);ShowHub(Cursor.Position);};
 }
 void SetThrough(bool on){through=on;throughItem.Checked=on;int style=Native.GetWindowLong(Handle,-20);Native.SetWindowLong(Handle,-20,on?style|0x20:style&~0x20);}
 void ShowDeveloper(){
  if(developer!=null&&!developer.IsDisposed){developer.Show();developer.Activate();return;}
  developer=new Form{Text="大喵 · 开发者模式",Icon=Icon,ClientSize=new Size(360,450),StartPosition=FormStartPosition.CenterScreen,FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false,MinimizeBox=false,TopMost=true};
  var panel=new FlowLayoutPanel{Dock=DockStyle.Fill,FlowDirection=FlowDirection.TopDown,WrapContents=false,AutoScroll=true,Padding=new Padding(16)};developer.Controls.Add(panel);
  panel.Controls.Add(new Label{Text="动画演示",AutoSize=true,Font=new Font("Microsoft YaHei",12,FontStyle.Bold)});developerState=new Label{Text="当前动作："+animationState,AutoSize=true};panel.Controls.Add(developerState);
  panel.Controls.Add(new Label{Text="寻觅演示持续循环，操作键鼠后退出。\n五分钟演示无需实际等待，不修改正常触发规则。",AutoSize=true,Margin=new Padding(0,8,0,12)});
  AddDemo(panel,"恢复默认待机","window.resetAnimationDemo()");
  AddDemo(panel,"摸头微笑","window.resetAnimationDemo();setMotion('pet')");
  AddDemo(panel,"睡觉","window.resetAnimationDemo();setMotion('sleep')");
  AddDemo(panel,"睡觉 → 正常唤醒","window.resetAnimationDemo();setMotion('sleep');window.animationDemoTimer=setTimeout(()=>setMotion('wake'),2600)");
  AddDemo(panel,"寻觅（歪头 / 问号）","window.demoSeeking()");
  AddDemo(panel,"五分钟无操作 → 寻觅拍玻璃","window.demoGlassSeeking()");
  AddDemo(panel,"睡觉 → 强制寻觅（不微笑）","window.resetAnimationDemo();window.demoSleepToSeeking()");
  AddDemo(panel,"提起 → 放下","window.resetAnimationDemo();window.setDesktopLift(true);window.animationDemoTimer=setTimeout(()=>window.setDesktopLift(false),2600)");
  AddDemo(panel,"蓝白传送门退场（预览，不退出）","window.previewDesktopExit()");
  AddDemo(panel,"纸箱滚入 → 探头入场","window.previewDesktopEntry()");
  var alarmDemo=new Button{Text="闹钟提醒（无声预览）",Width=320,Height=32};alarmDemo.Click+=(s,e)=>PreviewAlarm();panel.Controls.Add(alarmDemo);
  developer.Show();
 }
 void AddDemo(Control panel,string title,string script){var button=new Button{Text=title,Width=320,Height=32};button.Click+=(s,e)=>{Undock();Script("window.runDeveloperDemo(function(){"+script+"})");};panel.Controls.Add(button);}
 protected override void WndProc(ref Message m){if(m.Msg==0x312){if(exitPending)return;Show();SetThrough(false);ShowHub(Cursor.Position);return;}base.WndProc(ref m);}
 void Save(){try{prefs.X=exitPending?exitLocation.X:Left;prefs.Y=exitPending?exitLocation.Y:Top;Directory.CreateDirectory(Path.Combine(root,"data"));File.WriteAllText(Path.Combine(root,"data","settings.json"),json.Serialize(prefs));}catch{}}
 void Script(string s){if(ready&&!closing)view.ExecuteScriptAsync(s);}
 Size DesktopSize(){return new Size((int)Math.Floor(Math.Max(800.0*prefs.Scale,175.0*prefs.Scale+480.0*prefs.KeyboardScale+40.0*Math.Max(0,prefs.MouseScale-prefs.Scale))/100),(int)Math.Floor(Math.Max(650.0*prefs.Scale,465.0*prefs.Scale+205.0*prefs.KeyboardScale)/100));}
 void ApplyOptions(){ClientSize=DesktopSize();TopMost=prefs.Top;if(dockEdge!="")AnchorDock();assetsReady=false;Script("window.applyDesktopOptions("+json.Serialize(prefs)+")");Save();}
 void ApplyAudioOptions(){if(pianoItem!=null)pianoItem.Checked=prefs.PianoMode;Script("window.applyKeyAudioOptions("+json.Serialize(prefs)+")");Save();}
 void ShowSettings(){
  SetThrough(false);if(settings!=null&&!settings.IsDisposed){settings.Show();settings.Activate();return;}
  settings=new Form{Text="大喵设置",Icon=Icon,Size=new Size(400,600),StartPosition=FormStartPosition.CenterScreen,FormBorderStyle=FormBorderStyle.FixedDialog,MaximizeBox=false,MinimizeBox=false,TopMost=true};
  var panel=new FlowLayoutPanel{Dock=DockStyle.Fill,FlowDirection=FlowDirection.TopDown,WrapContents=false,AutoScroll=true,Padding=new Padding(18)};settings.Controls.Add(panel);
  panel.Controls.Add(new PictureBox{Image=Image.FromFile(Path.Combine(root,"assets","damiao-logo.png")),SizeMode=PictureBoxSizeMode.Zoom,Size=new Size(330,70)});panel.Controls.Add(new Label{Text="大喵 DAMIAO · 桌面宠物",AutoSize=true,Font=new Font("Microsoft YaHei",13,FontStyle.Bold)});
  var label=new Label{Text="显示大小："+prefs.Scale+"%",AutoSize=true};panel.Controls.Add(label);
  var scale=new TrackBar{Minimum=60,Maximum=100,Value=Math.Max(60,Math.Min(100,prefs.Scale)),TickFrequency=10,Width=330};scale.ValueChanged+=(s,e)=>{prefs.Scale=scale.Value;label.Text="显示大小："+prefs.Scale+"%";ApplyOptions();};panel.Controls.Add(scale);
  AddCheck(panel,"白色手套指针",prefs.GloveCursor,v=>{prefs.GloveCursor=v;Save();});AddCheck(panel,"靠左 / 右侧自动隐藏",prefs.EdgeHide,v=>{prefs.EdgeHide=v;if(!v)Undock();Save();});AddCheck(panel,"始终置顶",prefs.Top,v=>{prefs.Top=v;ApplyOptions();});AddCheck(panel,"键盘音效",prefs.KeySound,v=>{prefs.KeySound=v;ApplyAudioOptions();});
  var soundNames=new[]{"原版轻敲","清脆卡牌","青轴清脆","红轴轻柔","低沉手鼓"};var soundIds=new[]{"classic","kurocat","blue","red","thock"};
  panel.Controls.Add(new Label{Text="按键音色",AutoSize=true});
  var soundStyle=new ComboBox{DropDownStyle=ComboBoxStyle.DropDownList,Width=320};soundStyle.Items.AddRange(soundNames);int soundIndex=Array.IndexOf(soundIds,prefs.KeySoundStyle);soundStyle.SelectedIndex=soundIndex<0?0:soundIndex;soundStyle.SelectedIndexChanged+=(s,e)=>{prefs.KeySoundStyle=soundIds[soundStyle.SelectedIndex];ApplyAudioOptions();};panel.Controls.Add(soundStyle);
  var volumeLabel=new Label{Text="按键音量："+Math.Max(0,Math.Min(100,prefs.KeySoundVolume))+"%",AutoSize=true};panel.Controls.Add(volumeLabel);
  var keyVolume=new TrackBar{Minimum=0,Maximum=100,Value=Math.Max(0,Math.Min(100,prefs.KeySoundVolume)),TickFrequency=10,Width=320};keyVolume.ValueChanged+=(s,e)=>{prefs.KeySoundVolume=keyVolume.Value;volumeLabel.Text="按键音量："+keyVolume.Value+"%";ApplyAudioOptions();};panel.Controls.Add(keyVolume);
  var previewSound=new Button{Text="试听按键音效",Width=320,Height=30};previewSound.Click+=(s,e)=>Script("window.previewKeySound()");panel.Controls.Add(previewSound);
  AddCheck(panel,"奇想星按键气泡",prefs.Stars,v=>{prefs.Stars=v;ApplyOptions();});AddCheck(panel,"唤醒破泡音效",prefs.PopSound,v=>{prefs.PopSound=v;ApplyOptions();});AddCheck(panel,"键盘镜像反转",prefs.CatView,v=>{prefs.CatView=v;ApplyOptions();});
  var pianoSettings=new Button{Text="钢琴演奏设置与键位…",Width=320,Height=32};pianoSettings.Click+=(s,e)=>ShowPianoSettings();panel.Controls.Add(pianoSettings);
  var import=new Button{Text="导入资源包 ZIP…",Width=330,Height=32};import.Click+=(s,e)=>ImportPack();panel.Controls.Add(import);
  panel.Controls.Add(new Label{Text="拖动大喵移动位置，右键打开菜单。\nCtrl+Alt+D 恢复交互并打开设置。",AutoSize=true,Margin=new Padding(0,12,0,0)});settings.Show();
 }
 async void ShowPianoPanel(){
  if(!ready){MessageBox.Show("大喵还在加载，请稍后打开钢琴。","大喵钢琴");return;}
  if(pianoWindow!=null&&!pianoWindow.IsDisposed){pianoWindow.Show();pianoWindow.Activate();return;}
  if(paused){paused=false;pauseItem.Checked=false;}prefs.PianoMode=true;ApplyAudioOptions();
  pianoWindow=new Form{Text="大喵的钢琴小屋",Icon=Icon,Size=new Size(1240,800),MinimumSize=new Size(760,600),StartPosition=FormStartPosition.CenterScreen,BackColor=Color.FromArgb(251,245,233),TopMost=prefs.Top};
  var form=pianoWindow;var panelView=new WebView2{Dock=DockStyle.Fill,DefaultBackgroundColor=Color.FromArgb(251,245,233)};pianoView=panelView;form.Controls.Add(panelView);
  form.FormClosed+=(s,e)=>{pianoEditing=false;held.Clear();Script("window.pianoPanelOpen=false;window.Piano.stop();release()");panelView.Dispose();};
  form.Show();
  try{
   await panelView.EnsureCoreWebView2Async(view.CoreWebView2.Environment);if(form.IsDisposed)return;
   panelView.CoreWebView2.SetVirtualHostNameToFolderMapping("damiao.local",Path.Combine(root,"web"),CoreWebView2HostResourceAccessKind.DenyCors);
   panelView.CoreWebView2.Settings.AreDefaultContextMenusEnabled=false;panelView.CoreWebView2.Settings.AreDevToolsEnabled=false;
   panelView.CoreWebView2.NavigationStarting+=(s,e)=>{if(e.Uri!="https://damiao.local/piano-panel.html")e.Cancel=true;};panelView.CoreWebView2.NewWindowRequested+=(s,e)=>e.Handled=true;
   panelView.CoreWebView2.WebMessageReceived+=(s,e)=>{
    if(e.Source!="https://damiao.local/piano-panel.html")return;
    try{
     var cmd=json.Deserialize<Dictionary<string,object>>(e.TryGetWebMessageAsString());if(!cmd.ContainsKey("type"))return;string type=cmd["type"] as string;
     if(type=="editing"){pianoEditing=cmd.ContainsKey("value")&&Convert.ToBoolean(cmd["value"]);if(pianoEditing){held.Clear();Script("window.Piano.stop();release()");}return;}
     if(type=="ready"){Script("window.pianoPanelOpen=true;window.PianoPerformance.publish(true)");return;}
     if(type=="mode"){prefs.PianoMode=Convert.ToBoolean(cmd["enabled"]);ApplyAudioOptions();return;}
     if(type=="volume"){prefs.PianoVolume=Math.Max(0,Math.Min(100,Convert.ToInt32(cmd["value"])));ApplyAudioOptions();return;}
     if(type=="octave"){prefs.PianoOctave=Math.Max(-1,Math.Min(1,Convert.ToInt32(cmd["value"])));ApplyAudioOptions();return;}
     if(type=="play"||type=="note"){if(paused){paused=false;pauseItem.Checked=false;}if(!prefs.PianoMode){prefs.PianoMode=true;ApplyAudioOptions();}}
     if(Array.IndexOf(new[]{"play","stop","note","release-pointer"},type)>=0)Script("window.PianoPanelCommand("+json.Serialize(cmd)+")");
    }catch(Exception ex){MessageBox.Show("无法处理钢琴操作："+ex.Message,"大喵钢琴");}
   };
   panelView.Source=new Uri("https://damiao.local/piano-panel.html");
  }catch(Exception ex){if(!form.IsDisposed)MessageBox.Show("钢琴窗口加载失败："+ex.Message,"大喵钢琴");}
 }
 Form pianoSettings;
 void ShowPianoSettings(){
  if(pianoSettings!=null&&!pianoSettings.IsDisposed){pianoSettings.Activate();return;}
  pianoSettings=new Form{Text="大喵 · 本地钢琴",Icon=Icon,Size=new Size(580,650),StartPosition=FormStartPosition.CenterScreen,TopMost=true};
  var panel=new FlowLayoutPanel{Dock=DockStyle.Fill,FlowDirection=FlowDirection.TopDown,WrapContents=false,AutoScroll=true,Padding=new Padding(16)};pianoSettings.Controls.Add(panel);
  panel.Controls.Add(new Label{Text="本地原始钢琴采样 · 支持和弦、长按与延音",AutoSize=true,Font=new Font("Microsoft YaHei",12,FontStyle.Bold)});
  AddCheck(panel,"启用钢琴模式（替代按键音效）",prefs.PianoMode,v=>{prefs.PianoMode=v;ApplyAudioOptions();});
  var label=new Label{Text="钢琴音量："+prefs.PianoVolume+"%",AutoSize=true};panel.Controls.Add(label);
  var volume=new TrackBar{Minimum=0,Maximum=100,Value=Math.Max(0,Math.Min(100,prefs.PianoVolume)),Width=500,TickFrequency=10};volume.ValueChanged+=(s,e)=>{prefs.PianoVolume=volume.Value;label.Text="钢琴音量："+volume.Value+"%";ApplyAudioOptions();};panel.Controls.Add(volume);
  panel.Controls.Add(new Label{Text="音域（相对标准键位）",AutoSize=true});var octave=new ComboBox{Width=250,DropDownStyle=ComboBoxStyle.DropDownList};octave.Items.AddRange(new[]{"降低一个八度","标准 C2～C7","升高一个八度"});octave.SelectedIndex=Math.Max(0,Math.Min(2,prefs.PianoOctave+1));octave.SelectedIndexChanged+=(s,e)=>{prefs.PianoOctave=octave.SelectedIndex-1;ApplyAudioOptions();};panel.Controls.Add(octave);
  var buttons=new FlowLayoutPanel{Width=500,Height=38};var preview=new Button{Text="试听钢琴",Width=130};preview.Click+=(s,e)=>Script("window.Piano.preview()");buttons.Controls.Add(preview);panel.Controls.Add(buttons);
  panel.Controls.Add(new Label{Text="Shift + 对应白键：升半音（黑键）\n空格：按住延音，松开踏板释放\n保留正常键盘输入，建议在空白文档或桌面演奏。\nCtrl / Alt / Win 组合键不演奏新音符。",AutoSize=true});
  var table=new ListView{Width=500,Height=255,View=View.Details,FullRowSelect=true};table.Columns.Add("电脑按键",160);table.Columns.Add("标准音名",150);table.Columns.Add("图示黑键（Shift）",180);
  string order="1234567890qwertyuiopasdfghjklzxcvbnm";int[] steps={0,2,4,5,7,9,11};string[] notes={"C","C#","D","D#","E","F","F#","G","G#","A","A#","B"};for(int i=0;i<order.Length;i++){int n=36+i/7*12+steps[i%7];bool black=n<96&&(n%12==0||n%12==2||n%12==5||n%12==7||n%12==9);table.Items.Add(new ListViewItem(new[]{order[i].ToString().ToUpper(),notes[n%12]+(n/12-1),black?((i<10?"!@#$%^&*()"[i]:Char.ToUpper(order[i])).ToString()+" → "+notes[(n+1)%12]+(n/12-1)):"—"}));}panel.Controls.Add(table);
  pianoSettings.Show();
 }
 void AddCheck(Control panel,string text,bool value,Action<bool> change){var c=new CheckBox{Text=text,Checked=value,AutoSize=true,Margin=new Padding(0,5,0,5)};c.CheckedChanged+=(s,e)=>change(c.Checked);panel.Controls.Add(c);}
 async void RenderFrame(object sender,EventArgs e){if(!ready||busy||closing||assetsReady)return;busy=true;try{
  await view.ExecuteScriptAsync("window.prepareDesktopAssets()");await System.Threading.Tasks.Task.Delay(100);
  string boardPixels;using(var memory=new MemoryStream()){await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,memory);boardPixels=Convert.ToBase64String(memory.ToArray());}if(closing)return;
  await view.ExecuteScriptAsync("window.prepareDesktopMouse()");await System.Threading.Tasks.Task.Delay(100);
  using(var memory=new MemoryStream()){await view.CoreWebView2.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,memory);if(closing)return;await view.ExecuteScriptAsync("window.setDesktopAssets("+json.Serialize(boardPixels)+","+json.Serialize(Convert.ToBase64String(memory.ToArray()))+")");assetsReady=true;}
 }catch(Exception ex){if(!closing){frames.Stop();MessageBox.Show(ex.Message,"桌宠显示失败");}}finally{busy=false;}}
 void PaintFrame(byte[] bytes){if(closing||!Visible)return;using(var memory=new MemoryStream(bytes))using(var source=Image.FromStream(memory)){
  var next=picture!=null&&picture.Width==Width&&picture.Height==Height?picture:new Bitmap(Width,Height,PixelFormat.Format32bppPArgb);using(var g=Graphics.FromImage(next)){g.CompositingMode=System.Drawing.Drawing2D.CompositingMode.SourceCopy;g.InterpolationMode=System.Drawing.Drawing2D.InterpolationMode.HighQualityBicubic;if(source.Width==Width&&source.Height==Height)g.DrawImageUnscaled(source,0,0);else g.DrawImage(source,new Rectangle(0,0,Width,Height));}
  if(diagnostics&&++frameCount%80==1){next.Save(Path.Combine(root,"data","desktop-check.png"),ImageFormat.Png);File.WriteAllText(Path.Combine(root,"data","render-status.txt"),"frames="+frameCount+";state="+animationState+";edge="+dockEdge+";keyEvents="+keyEvents+";mouseEvents="+mouseEvents+";size="+next.Size+";cornerAlpha="+next.GetPixel(0,0).A+";centerAlpha="+next.GetPixel(next.Width/2,next.Height/2).A);}
  Native.Paint(Handle,next,Location);if(diagnostics){paintedFrames++;if(fpsWatch.ElapsedMilliseconds>=2000){File.WriteAllText(Path.Combine(root,"data","render-fps.txt"),(paintedFrames/fpsWatch.Elapsed.TotalSeconds).ToString("F1"));paintedFrames=0;fpsWatch.Restart();}}var old=picture;picture=next;if(old!=null&&!Object.ReferenceEquals(old,next))old.Dispose();
 }} void InitKeys(){for(int k=65;k<=90;k++)codes[k]="Key"+(char)k;for(int k=48;k<=57;k++)codes[k]="Digit"+(char)k;for(int k=112;k<=123;k++)codes[k]="F"+(k-111);int[] v={8,9,13,20,27,32,33,34,35,36,37,38,39,40,44,45,46,145,19,160,161,162,163,164,165,91,92,93,186,187,188,189,190,191,192,219,220,221,222};string[] c={"Backspace","Tab","Enter","CapsLock","Escape","Space","PageUp","PageDown","End","Home","ArrowLeft","ArrowUp","ArrowRight","ArrowDown","PrintScreen","Insert","Delete","ScrollLock","Pause","ShiftLeft","ShiftRight","ControlLeft","ControlRight","AltLeft","AltRight","MetaLeft","MetaRight","ContextMenu","Semicolon","Equal","Comma","Minus","Period","Slash","Backquote","BracketLeft","Backslash","BracketRight","Quote"};for(int i=0;i<v.Length;i++)codes[v[i]]=c[i];}
 IntPtr OnKey(int n,IntPtr w,IntPtr l){if(gameInput!=null&&gameInput.Ready)return Native.CallNextHookEx(IntPtr.Zero,n,w,l);if(diagnostics&&Array.Exists(Environment.GetCommandLineArgs(),argument=>argument.StartsWith("--pose=")))return Native.CallNextHookEx(IntPtr.Zero,n,w,l);if(n>=0&&InputAllowed()){keyEvents++;int vk=Marshal.ReadInt32(l),flags=Marshal.ReadInt32(l,8);if(vk==16)vk=Marshal.ReadInt32(l,4)==54?161:160;if(vk==17)vk=(flags&1)!=0?163:162;if(vk==18)vk=(flags&1)!=0?165:164;string code;if(codes.TryGetValue(vk,out code)){bool on=w.ToInt32()==0x100||w.ToInt32()==0x104;if(on?held.Add(code):held.Remove(code))pending.Enqueue(new{type="key",code=code,down=on});}}return Native.CallNextHookEx(IntPtr.Zero,n,w,l);}
 IntPtr OnMouse(int n,IntPtr w,IntPtr l){if(diagnostics&&Array.Exists(Environment.GetCommandLineArgs(),argument=>argument.StartsWith("--pose=")))return Native.CallNextHookEx(IntPtr.Zero,n,w,l);if(n>=0&&!exitPending&&!entryPending){mouseEvents++;var p=(Native.MouseData)Marshal.PtrToStructure(l,typeof(Native.MouseData));int msg=w.ToInt32();if((msg==0x201||msg==0x204||msg==0x207)&&hub!=null&&hub.Visible&&!hub.KeepOpen&&!hub.AdjustingSlider&&!hub.Bounds.Contains(p.pt))hub.Hide();if(msg==0x201&&!through&&Native.WindowFromPoint(p.pt)==Handle){grabbed=true;dragging=false;dragAt=p.pt;windowAt=Location;dockAfter=DateTime.MinValue;}if(grabbed&&msg==0x200){if(!dragging&&(Math.Abs(p.pt.X-dragAt.X)>5||Math.Abs(p.pt.Y-dragAt.Y)>5)){Undock();dragging=true;landingActive=true;pending.Enqueue(new{type="drag",down=true});}if(dragging){lastMouse=p.pt;dragPending=true;}}if(grabbed&&msg==0x202){grabbed=false;if(dragging){lastMouse=p.pt;dragPending=true;dragging=false;pending.Enqueue(new{type="drag",down=false});dockAfter=DateTime.UtcNow.AddMilliseconds(550);}}if(paused||(gameInput!=null&&gameInput.Ready))return Native.CallNextHookEx(IntPtr.Zero,n,w,l);if(msg==0x200){lastMouse=p.pt;}else if(msg==0x20a||msg==0x20e)pending.Enqueue(new{type="wheel",delta=(short)(p.data>>16)});else{string code=msg==0x201||msg==0x202?"0":msg==0x204||msg==0x205?"2":"1";bool on=msg==0x201||msg==0x204||msg==0x207;if(msg==0x201||msg==0x202||msg==0x204||msg==0x205||msg==0x207||msg==0x208)pending.Enqueue(new{type="mouse",code=code,down=on});}}return Native.CallNextHookEx(IntPtr.Zero,n,w,l);}
 Point sentMouse;void Flush(object s,EventArgs e){DrainGameInput();if(exitPending||entryPending){pending.Clear();return;}if(dragPending){Location=new Point(windowAt.X+lastMouse.X-dragAt.X,windowAt.Y+lastMouse.Y-dragAt.Y);dragPending=false;if(!dragging)Save();}if(!ready||closing){pending.Clear();return;}if(!landingActive&&dockAfter!=DateTime.MinValue&&DateTime.UtcNow>=dockAfter){dockAfter=DateTime.MinValue;CheckDock();}TickDock();var batch=new List<object>();while(pending.Count>0&&batch.Count<256)batch.Add(pending.Dequeue());if(!paused&&(gameInput==null||!gameInput.Ready)&&lastMouse!=sentMouse){var p=PointToClient(lastMouse);batch.Add(new{type="move",x=lastMouse.X-sentMouse.X,y=lastMouse.Y-sentMouse.Y,px=p.X*100.0/prefs.Scale,py=p.Y*100.0/prefs.Scale});sentMouse=lastMouse;}if(batch.Count>0)view.CoreWebView2.PostWebMessageAsJson(json.Serialize(batch));}
 void Undock(){dockEdge="";dockValue=0;pending.Enqueue(new{type="dock",edge="",amount=0.0});}
 bool OuterEdge(Screen screen,string edge){int x=edge=="left"?screen.Bounds.Left-1:edge=="right"?screen.Bounds.Right:Left+Width/2;int y=edge=="top"?screen.Bounds.Top-1:Top+Height/3;foreach(var other in Screen.AllScreens)if(other.DeviceName!=screen.DeviceName&&other.Bounds.Contains(x,y))return false;return true;}
 void CheckDock(){if(!prefs.EdgeHide)return;var screen=Screen.FromRectangle(Bounds);string edge=DockGeometry.Detect(Bounds,screen.WorkingArea,prefs.Scale,OuterEdge(screen,"left"),OuterEdge(screen,"right"),false);if(edge!="")BeginDock(edge);}
 void AnchorDock(){var area=Screen.FromRectangle(Bounds).WorkingArea;var anchor=DockGeometry.Anchor(Bounds,area,dockEdge);if(dockEdge=="right")anchor.X=area.Right-800*prefs.Scale/100;Location=anchor;}
 void BeginDock(string edge){if(edge!="left"&&edge!="right")return;dockEdge=edge;dockTick=DateTime.UtcNow;AnchorDock();dockHover=DateTime.MinValue;dockLeave=DateTime.UtcNow;dockHold=DateTime.UtcNow.AddMilliseconds(850);}
 void TickDock(){if(dockEdge==""||dragging)return;var now=DateTime.UtcNow;bool inside=Native.WindowFromPoint(Cursor.Position)==Handle;bool panel=menu.Visible||(settings!=null&&!settings.IsDisposed&&settings.Visible);if(inside){if(dockHover==DateTime.MinValue)dockHover=now;dockLeave=now;}else{dockHover=DateTime.MinValue;}
  bool expand=panel||(now>dockHold&&inside&&now-dockHover>TimeSpan.FromMilliseconds(300));double target=expand?.55:now-dockLeave>TimeSpan.FromMilliseconds(1000)||now<dockHold?1:dockValue;
  if(diagnostics&&Array.IndexOf(Environment.GetCommandLineArgs(),"--peek")>=0)target=.55;double step=Math.Min(.05,Math.Max(0,(now-dockTick).TotalSeconds))/.4;dockTick=now;double next=dockValue+Math.Sign(target-dockValue)*Math.Min(Math.Abs(target-dockValue),step);if(Math.Abs(next-target)<.002)next=target;if(Math.Abs(next-dockValue)>.00001){dockValue=next;pending.Enqueue(new{type="dock",edge=dockEdge,amount=dockValue*dockValue*(3-2*dockValue)});}
 }
 void ApplyPack(string folder,string atlas){try{if(!Directory.Exists(folder))return;view.CoreWebView2.SetVirtualHostNameToFolderMapping("pack.local",folder,CoreWebView2HostResourceAccessKind.Allow);Script("parts.src="+json.Serialize("data:image/png;base64,"+Convert.ToBase64String(File.ReadAllBytes(Path.Combine(folder,atlas)))));}catch{}}
void ImportPack(){using(var dialog=new OpenFileDialog{Filter="DAMIAO 资源包 (*.zip)|*.zip"}){if(dialog.ShowDialog()!=DialogResult.OK)return;string dest=Path.Combine(root,"packs",Guid.NewGuid().ToString("N"));try{using(var zip=ZipFile.OpenRead(dialog.FileName)){if(zip.Entries.Count>128)throw new Exception("资源包文件数量超过128个");long total=0;foreach(var entry in zip.Entries){total+=entry.Length;if(total>32*1024*1024||entry.Length>16*1024*1024)throw new Exception("资源包过大");string full=Path.GetFullPath(Path.Combine(dest,entry.FullName));if(!full.StartsWith(dest+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase))throw new Exception("资源包含无效路径");if(entry.Name.Length==0)continue;string ext=Path.GetExtension(full).ToLowerInvariant();if(ext!=".json"&&ext!=".png"&&ext!=".webp"&&ext!=".jpg")throw new Exception("资源包仅接受JSON和图片");}var manifest=zip.GetEntry("manifest.json");if(manifest==null)throw new Exception("缺少manifest.json");Dictionary<string,object> info;using(var reader=new StreamReader(manifest.Open()))info=json.Deserialize<Dictionary<string,object>>(reader.ReadToEnd());if(!info.ContainsKey("format")||(string)info["format"]!="damiao-pack"||Convert.ToInt32(info["version"])!=1)throw new Exception("不支持的资源包版本");if(!info.ContainsKey("renderer")||(string)info["renderer"]!="damiao-atlas-v1")throw new Exception("不支持的角色渲染器");string atlas=(string)info["atlas"];if(atlas!=Path.GetFileName(atlas)||zip.GetEntry(atlas)==null)throw new Exception("atlas必须是包内根目录图片");using(var imageStream=zip.GetEntry(atlas).Open()){using(var memory=new MemoryStream()){imageStream.CopyTo(memory);memory.Position=0;using(var image=Image.FromStream(memory)){if(image.Width!=1312||image.Height!=1199)throw new Exception("v1图集尺寸必须为1312×1199");}}}Directory.CreateDirectory(dest);zip.ExtractToDirectory(dest);view.CoreWebView2.SetVirtualHostNameToFolderMapping("pack.local",dest,CoreWebView2HostResourceAccessKind.Allow);ApplyPack(dest,atlas);prefs.PackFolder=dest;prefs.Atlas=atlas;Save();MessageBox.Show("资源包已导入。当前v1要求与内置图集尺寸、分区一致。","DAMIAO");}}catch(Exception ex){MessageBox.Show(ex.Message,"资源包导入失败");}}}

}
static class Native {
 public delegate IntPtr HookProc(int n,IntPtr w,IntPtr l);
 [StructLayout(LayoutKind.Sequential)]public struct MouseData{public Point pt;public uint data,flags,time;public UIntPtr extra;}
 [StructLayout(LayoutKind.Sequential,Pack=1)]struct Blend{public byte op,flags,alpha,format;}
 [DllImport("user32.dll")]public static extern bool SetProcessDPIAware();[DllImport("user32.dll")]public static extern IntPtr WindowFromPoint(Point point);
 [DllImport("user32.dll",SetLastError=true)]public static extern IntPtr SetWindowsHookEx(int kind,HookProc proc,IntPtr module,uint thread);
 [DllImport("kernel32.dll",CharSet=CharSet.Auto)]public static extern IntPtr GetModuleHandle(string name);
 [DllImport("user32.dll")]public static extern bool UnhookWindowsHookEx(IntPtr hook);
 [DllImport("user32.dll")]public static extern IntPtr CallNextHookEx(IntPtr hook,int n,IntPtr w,IntPtr l);
 [DllImport("user32.dll")]public static extern int GetWindowLong(IntPtr h,int i);
 [DllImport("user32.dll")]public static extern int SetWindowLong(IntPtr h,int i,int v);
 [DllImport("user32.dll")]public static extern bool RegisterHotKey(IntPtr h,int id,uint mods,uint key);
 [DllImport("user32.dll")]public static extern bool UnregisterHotKey(IntPtr h,int id);
 [DllImport("user32.dll")]static extern IntPtr GetDC(IntPtr h);
 [DllImport("user32.dll")]static extern int ReleaseDC(IntPtr h,IntPtr dc);
 [DllImport("gdi32.dll")]static extern IntPtr CreateCompatibleDC(IntPtr dc);
 [DllImport("gdi32.dll")]static extern IntPtr SelectObject(IntPtr dc,IntPtr obj);
 [DllImport("gdi32.dll")]static extern bool DeleteObject(IntPtr obj);
 [DllImport("gdi32.dll")]static extern bool DeleteDC(IntPtr dc);
 [DllImport("user32.dll",SetLastError=true)]static extern bool UpdateLayeredWindow(IntPtr h,IntPtr dest,ref Point at,ref Size size,IntPtr src,ref Point origin,int key,ref Blend blend,int flags);
 [StructLayout(LayoutKind.Sequential)]struct BitmapHeader{public uint Size;public int Width,Height;public ushort Planes,Bits;public uint Compression,ImageSize;public int X,Y;public uint Used,Important;}
 [DllImport("gdi32.dll")]static extern IntPtr CreateDIBSection(IntPtr dc,ref BitmapHeader header,uint usage,out IntPtr bits,IntPtr section,uint offset);
 static IntPtr paintDc,paintBitmap,paintPrevious,paintBits;static Size paintSize;static byte[] paintBytes;
 public static void ReleasePaint(){if(paintDc!=IntPtr.Zero){SelectObject(paintDc,paintPrevious);DeleteObject(paintBitmap);DeleteDC(paintDc);}paintDc=paintBitmap=paintBits=IntPtr.Zero;paintBytes=null;}
 public static void Paint(IntPtr handle,Bitmap image,Point at){IntPtr screen=GetDC(IntPtr.Zero);try{if(paintDc==IntPtr.Zero||paintSize!=image.Size){ReleasePaint();paintDc=CreateCompatibleDC(screen);var header=new BitmapHeader{Size=40,Width=image.Width,Height=-image.Height,Planes=1,Bits=32};paintBitmap=CreateDIBSection(screen,ref header,0,out paintBits,IntPtr.Zero,0);if(paintBitmap==IntPtr.Zero){ReleasePaint();throw new System.ComponentModel.Win32Exception();}paintPrevious=SelectObject(paintDc,paintBitmap);paintSize=image.Size;paintBytes=new byte[image.Width*image.Height*4];}
 var locked=image.LockBits(new Rectangle(Point.Empty,image.Size),ImageLockMode.ReadOnly,PixelFormat.Format32bppPArgb);try{int row=image.Width*4;if(locked.Stride==row)Marshal.Copy(locked.Scan0,paintBytes,0,paintBytes.Length);else for(int y=0;y<image.Height;y++)Marshal.Copy(IntPtr.Add(locked.Scan0,y*locked.Stride),paintBytes,y*row,row);Marshal.Copy(paintBytes,0,paintBits,paintBytes.Length);}finally{image.UnlockBits(locked);}Size size=image.Size;Point origin=Point.Empty;var blend=new Blend{alpha=255,format=1};if(!UpdateLayeredWindow(handle,screen,ref at,ref size,paintDc,ref origin,0,ref blend,2))throw new System.ComponentModel.Win32Exception();}finally{ReleaseDC(IntPtr.Zero,screen);}}

}
