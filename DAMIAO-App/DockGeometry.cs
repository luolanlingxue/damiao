// Pure geometry shared by docking and its boundary checks.
using System;using System.Drawing;
static class DockGeometry {
 public static string Detect(Rectangle pet,Rectangle area,int scale,bool left,bool right,bool top){double s=scale/100.0;int dl=Math.Max(0,pet.Left+(int)(40*s)-area.Left),dr=Math.Max(0,area.Right-pet.Left-(int)(640*s));int best=29;string edge="";if(left&&dl<best){best=dl;edge="left";}if(right&&dr<best){best=dr;edge="right";}return edge;}
 public static Point Anchor(Rectangle pet,Rectangle area,string edge){int x=Math.Max(area.Left,Math.Min(area.Right-pet.Width,pet.Left)),y=Math.Max(area.Top,Math.Min(area.Bottom-pet.Height,pet.Top));if(edge=="left")x=area.Left;if(edge=="right")x=area.Right-pet.Width;if(edge=="top")y=area.Top;return new Point(x,y);}
}
