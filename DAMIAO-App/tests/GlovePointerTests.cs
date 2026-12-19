using System;
class GlovePointerTests {
 [STAThread]static void Main(){for(int i=-4;i<13;i++)using(var pointer=new GlovePointer(i)){
  if(pointer.HasClippedEdge||pointer.Cursor.Handle==IntPtr.Zero||pointer.Cursor.HotSpot.X!=(i<=0?17:20)||pointer.Cursor.HotSpot.Y!=(i<=0?12:37))throw new Exception("Invalid glove cursor hotspot");
 }for(int i=1;i<=6;i++)using(var pointer=new GlovePointer(-4,i/6f)){if(pointer.HasClippedEdge||pointer.Cursor.HotSpot.X!=17||pointer.Cursor.HotSpot.Y!=12)throw new Exception("Invalid pinch cursor frame");}Console.WriteLine("PASS: glove cursor creation, fingertip hotspot and disposal (pointing + 4 click frames + 12 open-palm frames)");}
}
