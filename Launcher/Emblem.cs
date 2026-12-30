// Build-time vector artwork for the Windows shell. Small sizes have heavier strokes
// and a reduced silhouette so the mark reads at taskbar and title bar scales.
using System;
using System.IO;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;

static class Emblem {
    static Color ColorOf(string hex)=>(Color)ColorConverter.ConvertFromString("#"+hex);
    static Brush Solid(string hex)=>new SolidColorBrush(ColorOf(hex));
    static Brush Wash(params string[] colors) {
        var b=new LinearGradientBrush{StartPoint=new Point(.35,0),EndPoint=new Point(.65,1)};
        for(int i=0;i<colors.Length;i++)b.GradientStops.Add(new GradientStop(ColorOf(colors[i]),(double)i/(colors.Length-1)));
        return b;
    }
    static void Paint(DrawingContext d,int size) {
        bool tiny=size<=24;
        Action<string,Brush> fill=(p,b)=>d.DrawGeometry(b,null,Geometry.Parse(p));
        string rim="M128,3 L236,63 Q241,66 241,72 V184 Q241,190 236,193 L128,253 20,193 Q15,190 15,184 V72 Q15,66 20,63 Z";
        d.DrawGeometry(Wash("FFF6B4","FFD882","B86726","FFE097","A35B22"),new Pen(Solid("231A2A"),4),Geometry.Parse(rim));
        if(!tiny) {
            fill("M128,3 L128,22 32,79 16,68 Z",Solid("FFF1B0"));
            fill("M128,3 L239,68 221,78 128,22 Z",Wash("ECA454","FFECAC"));
            fill("M16,188 L34,176 128,232 128,253 Z",Wash("FFCA68","B7692A"));
            fill("M240,188 L221,176 128,232 128,253 Z",Wash("FFF0A3","D88A36"));
        }
        var well=Geometry.Parse("M128,16 L229,73 V183 L128,240 27,183 V73 Z");
        d.DrawGeometry(Wash("142044","113A51","081830","153953"),new Pen(Solid("602F1D"),tiny?1:4),well);
        d.PushClip(well);
        var glow=new RadialGradientBrush(ColorOf("3FB1AC"),ColorOf("00123B4A"));
        d.DrawEllipse(glow,null,new Point(128,142),117,130);
        if(!tiny) {
            var random=new Random(31);
            for(int i=0;i<66;i++){
                double r=.5+random.NextDouble();
                d.DrawEllipse(Solid("AFD4FAF3"),null,new Point(29+random.NextDouble()*200,35+random.NextDouble()*156),r,r);
            }
            d.DrawEllipse(null,new Pen(Solid("88FFDA89"),2),new Point(128,133),86,86);
            fill("M128,17 L133,30 128,43 123,30 Z",Solid("FFE886"));
        }
        string apex=tiny?"M128,32 L213,187 172,187 128,99 84,187 43,187 Z":
            "M128,34 L198,173 214,187 158,187 166,175 128,90 90,175 98,187 42,187 58,173 Z";
        d.DrawGeometry(Wash("FFFBD4","FFE38E","FFB94D","FFF9BA"),new Pen(Solid("341E1B"),tiny?1:5),Geometry.Parse(apex));
        if(!tiny) {
            fill("M128,35 L128,66 73,180 43,187 58,173 Z",Wash("FFFEE2","FFDB80","FFF3B3"));
            fill("M128,35 L198,173 214,187 182,180 128,66 Z",Wash("FFF4CA","E59230","F5AD43"));
            fill("M128,66 L128,90 90,175 98,187 73,180 Z",Wash("E9A13E","A64C1F","E99838"));
            fill("M128,66 L182,180 158,187 166,175 128,90 Z",Wash("FFF5BD","FFC15F","FFF7C6"));
            fill("M73,180 L98,187 H42 Z M182,180 L214,187 H158 Z",Solid("FFF7C3"));
        }
        // A sunlit planetary limb forms the crossbar.
        string arc=tiny?"M36,169 Q128,84 220,169 Q128,136 36,169 Z":"M31,169 Q128,94 225,169 Q128,130 31,169 Z";
        d.DrawGeometry(Wash("FFFEDE","FFDF77","E88726"),new Pen(Solid("3D2220"),tiny?2:4),Geometry.Parse(arc));
        fill(tiny?"M128,156 L138,179 158,186 138,193 128,222 118,193 98,186 118,179 Z":
            "M128,152 Q132,181 158,184 Q132,188 128,220 Q124,188 98,184 Q124,181 128,152 Z",Wash("FFFBDA","FCFFFF","6CF7F8"));
        if(!tiny){
            fill("M65,77 L68,87 79,90 68,93 65,104 62,93 51,90 62,87 Z",Solid("E6FFFF"));
            fill("M191,77 L193,85 201,87 193,89 191,97 189,89 181,87 189,85 Z",Solid("F8E8AC"));
        }
        d.Pop();
    }
    static RenderTargetBitmap Render(int w,int h,Action<DrawingContext> draw) {
        var visual=new DrawingVisual();
        using(var dc=visual.RenderOpen())draw(dc);
        var bmp=new RenderTargetBitmap(w,h,96,96,PixelFormats.Pbgra32);
        bmp.Render(visual);bmp.Freeze();return bmp;
    }
    static byte[] Png(BitmapSource image){
        var encoder=new PngBitmapEncoder();encoder.Frames.Add(BitmapFrame.Create(image));
        using(var buf=new MemoryStream()){encoder.Save(buf);return buf.ToArray();}
    }
    [STAThread] static void Main(string[] args){
        var sizes=new[]{16,20,24,32,40,48,64,96,128,256};
        var images=Array.ConvertAll(sizes,n=>Render(n,n,dc=>{
            dc.PushTransform(new ScaleTransform(n/256.0,n/256.0));Paint(dc,n);dc.Pop();
        }));
        var frames=Array.ConvertAll(images,x=>Png(x));
        using(var w=new BinaryWriter(File.Create(Path.Combine(args[0],"Aonica.ico")))){
            w.Write((short)0);w.Write((short)1);w.Write((short)sizes.Length);
            int offset=6+sizes.Length*16;
            for(int i=0;i<sizes.Length;i++){
                w.Write((byte)sizes[i]);w.Write((byte)sizes[i]);w.Write((short)0);
                w.Write((short)1);w.Write((short)32);w.Write(frames[i].Length);w.Write(offset);
                offset+=frames[i].Length;
            }
            foreach(var frame in frames)w.Write(frame);
        }
        var preview=Render(768,320,dc=>{
            for(int row=0;row<2;row++){
                dc.DrawRectangle(Solid(row==0?"0C1828":"ECEFF3"),null,new Rect(0,row*160,768,160));
                int x=308;
                foreach(int i in new[]{8,7,6,5,3,0}){
                    int n=sizes[i];dc.DrawImage(images[i],new Rect(x,80+160*row-n/2,n,n));x+=n+12;
                }
            }
            dc.DrawRectangle(Solid("101E30"),null,new Rect(0,0,292,320));
            dc.DrawImage(images[9],new Rect(18,32,256,256));
        });
        File.WriteAllBytes(Path.Combine(args[0],"Icon-preview.png"),Png(preview));
    }
}
