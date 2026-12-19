using System;using System.Drawing;using System.Drawing.Drawing2D;using System.Runtime.InteropServices;using System.Windows.Forms;
sealed class GlovePointer:IDisposable {
 [StructLayout(LayoutKind.Sequential)]struct IconInfo{public bool icon;public int x,y;public IntPtr mask,color;}
 [DllImport("user32.dll")]static extern bool GetIconInfo(IntPtr icon,out IconInfo info);
 [DllImport("user32.dll")]static extern IntPtr CreateIconIndirect(ref IconInfo info);
 [DllImport("user32.dll")]static extern bool DestroyIcon(IntPtr icon);
 [DllImport("user32.dll")]static extern bool DestroyCursor(IntPtr cursor);
 [DllImport("gdi32.dll")]static extern bool DeleteObject(IntPtr obj);
 IntPtr handle;public Cursor Cursor{get;private set;}public bool HasClippedEdge{get;private set;}
 public GlovePointer(int frame=0,float pinch=0){using(var bitmap=new Bitmap(64,64))using(var g=Graphics.FromImage(bitmap)){
  g.SmoothingMode=SmoothingMode.AntiAlias;g.Clear(Color.Transparent);g.TranslateTransform(8,8);bool open=frame>0;float press=pinch>0?0:Math.Min(1,Math.Max(0,-frame/4f))*0.4f;float hx=open?15:9,hy=open?29:4;
  if(open){g.TranslateTransform(-3,0);float wave=(float)Math.Sin((frame-1)*Math.PI*2/12);g.TranslateTransform(hx,hy);g.ScaleTransform(1.2f,1.2f);g.TranslateTransform(wave*1.8f,0);g.RotateTransform(wave*2);g.ScaleTransform(1,1-wave*.025f);g.TranslateTransform(-hx,-hy);}
  using(var pen=new Pen(Color.FromArgb(77,72,68),2.2f)){
   pen.LineJoin=LineJoin.Round;pen.StartCap=pen.EndCap=LineCap.Round;
   // The cuff sits behind one uninterrupted hand silhouette.
   using(var cuff=new GraphicsPath()){
    if(open){cuff.AddBezier(39,13,42,12,45,12,46,14);cuff.AddBezier(46,14,47,19,47,24,46,28);cuff.AddBezier(46,28,43,27,41,27,39,28);cuff.CloseFigure();}else{cuff.AddBezier(22,34,27,33,35,31,39,32);cuff.AddBezier(39,32,44,35,44,39,40,41);cuff.AddBezier(40,41,35,45,27,47,24,43);cuff.CloseFigure();}
    using(var fill=new LinearGradientBrush(new Rectangle(21,31,24,16),Color.White,Color.FromArgb(230,225,216),90))g.FillPath(fill,cuff);g.DrawPath(pen,cuff);
   }
   using(var hand=new GraphicsPath()){
    if(open){
     // Right hand resting palm-down: joined fingers point left, thumb rests below.
     hand.AddBezier(41,15,30,12,17,17,8,23);hand.AddBezier(8,23,4,25,4,29,8,29);
     hand.AddBezier(8,29,9,32,13,33,16,30);hand.AddBezier(16,30,18,34,22,32,25,28);
     hand.AddBezier(25,28,27,26,29,25,31,25);
     // A broad thumb pad flows out of the palm, without a hooked web or pinched tip.
     hand.AddBezier(31,25,30,27,28,29,29,31);
     hand.AddBezier(29,31,30,34,33,34,35,32);
     hand.AddBezier(35,32,38,30,40,28,43,28);hand.AddBezier(43,28,44,24,43,18,41,15);
    }else{
     // Interpolate a continuous right-glove outline into a fingertip-and-thumb pinch.
     float[] normal={17,25,13+press*2,19,4+press*3,9+press*6,7+press*3,4+press*7,11+press*3,-1+press*7,15+press*2,8+press*4,22,15,24,10,29,11,32,15,35,11,40,16,42,22,46,29,42,34,37,36,31,40,23,39,18,36,12,35,7,40,4,36,1,31,5,25,17,25};
     // Taper only the thumb's distal segment slightly; keep its tip and index silhouette fixed.
     float[] pinched={17,25,13,19,4.5f,10.5f,7.5f,5.5f,11.5f,0.5f,15,8,22,15,24,10,29,11,32,15,35,11,40,16,42,22,46,29,42,34,37,36,31,40,23,39,18,34,10,32,1.3f,20.4f,5,16,9,12.2f,22,23,17,25};
     for(int i=0;i<normal.Length;i++)normal[i]+=(pinched[i]-normal[i])*pinch;
     for(int i=0;i<8;i++){int j=i*6;hand.AddBezier(normal[j],normal[j+1],normal[j+2],normal[j+3],normal[j+4],normal[j+5],normal[j+6],normal[j+7]);}
    }
    hand.CloseFigure();
    using(var fill=new LinearGradientBrush(new Rectangle(3,3,42,38),Color.White,Color.FromArgb(249,247,241),90))g.FillPath(fill,hand);g.DrawPath(pen,hand);
   }
   using(var crease=new Pen(Color.FromArgb(115,106,98),1.7f)){crease.StartCap=crease.EndCap=LineCap.Round;
    if(open){g.DrawBezier(crease,9,29,12,25,15,22,18,21);g.DrawBezier(crease,16,30,20,25,24,22,28,20);}
    else{g.DrawLine(crease,28,24,32,30);g.DrawLine(crease,33,22,36,28);g.DrawLine(crease,38,21,40,26);}
   }
  }
  for(int i=0;i<bitmap.Width;i++)if(bitmap.GetPixel(i,0).A>0||bitmap.GetPixel(i,bitmap.Height-1).A>0)HasClippedEdge=true;for(int i=0;i<bitmap.Height;i++)if(bitmap.GetPixel(0,i).A>0||bitmap.GetPixel(bitmap.Width-1,i).A>0)HasClippedEdge=true;
  IntPtr icon=bitmap.GetHicon();IconInfo info;
  if(!GetIconInfo(icon,out info)){DestroyIcon(icon);throw new InvalidOperationException("Cursor bitmap unavailable");}
  try{info.icon=false;info.x=open?20:17;info.y=open?37:12;handle=CreateIconIndirect(ref info);}finally{DestroyIcon(icon);DeleteObject(info.mask);DeleteObject(info.color);}
  if(handle==IntPtr.Zero)throw new InvalidOperationException("Cursor creation failed");Cursor=new Cursor(handle);
 }}
 public void Dispose(){if(Cursor!=null){Cursor.Dispose();Cursor=null;}if(handle!=IntPtr.Zero){DestroyCursor(handle);handle=IntPtr.Zero;}}
}
