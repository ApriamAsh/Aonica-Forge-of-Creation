using System;
using System.Windows;
using System.Windows.Media;
namespace Aonica {
static class Sky {
    static Color C(string code) => (Color)ColorConverter.ConvertFromString("#"+code);
    static Brush B(string code) => new SolidColorBrush(C(code));
    public static ImageSource Draw() {
        var world=new DrawingGroup();
        var rng=new Random(462);
        using(var d=world.Open()) {
            var sky=new LinearGradientBrush(C("0C2232"),C("FFC789"),90);
            sky.GradientStops.Add(new GradientStop(C("387179"),.42));
            sky.GradientStops.Add(new GradientStop(C("EAA574"),.69));
            d.DrawRectangle(sky,null,new Rect(0,0,1200,420));
            for(int i=0;i<260;i++) {
                double x=rng.Next(1200),y=rng.Next(170),r=rng.NextDouble()*1.25;
                d.DrawEllipse(B("C2FFE6B9"),null,new Point(x,y),r,r);
            }
            var sun=new Point(840,162);
            d.DrawEllipse(new RadialGradientBrush(C("D8FFDB90"),C("00FFCC89")),null,sun,230,230);
            d.DrawEllipse(B("FFE6A5"),null,sun,83,83);
            d.DrawEllipse(B("244653"),null,new Point(833,154),76,76);
            foreach(int radius in new[]{96,121,125})d.DrawEllipse(null,new Pen(B("9CFFE6A4"),1),sun,radius,radius);
            for(int i=0;i<48;i++){
                double a=i*Math.PI/24,x=Math.Cos(a),y=Math.Sin(a),n=i%6==0?140:128;
                d.DrawLine(new Pen(B("CBFFD88A"),1.4),sun+new Vector(x*119,y*119),sun+new Vector(x*n,y*n));
            }
            Action<string,Point[]> poly=(col,pts)=>{
                var g=new StreamGeometry();
                using(var ctx=g.Open()){ctx.BeginFigure(pts[0],true,true);for(int i=1;i<pts.Length;i++)ctx.LineTo(pts[i],true,false);}
                d.DrawGeometry(B(col),null,g);
            };
            for(int layer=0;layer<4;layer++){
                var col=new[]{"50676B","375259","203E48","102932"}[layer];
                for(int i=0;i<27;i++) {
                    double x=i*52-80,y=205+layer*42+rng.Next(-42,45)+65*Math.Cos((x-815)/90);
                    double w=rng.Next(68,155);
                    poly(col,new[]{new Point(x-w,420),new Point(x-w*.43,y+64),new Point(x-18,y+28),new Point(x,y),new Point(x+16,y+12),new Point(x+w,420)});
                    poly("1BFFDCAC",new[]{new Point(x,y),new Point(x-18,y+28),new Point(x-w*.43,y+64),new Point(x-12,y+34),new Point(x,y+15)});
                }
            }
            string dark="0D232C";
            for(int i=0;i<17;i++){
                double x=710+i*16,w=rng.Next(12,27),y=290-125*Math.Exp(-Math.Pow((x-839)/54,2))+rng.Next(-20,25);
                double height=i==8?95:rng.Next(14,50);
                d.DrawRectangle(B(dark),null,new Rect(x,y,w,420-y));
                poly(dark,new[]{new Point(x-4,y+2),new Point(x+w/2,y-height),new Point(x+w+4,y+2)});
                for(int j=0;j<4;j++)if(rng.Next(3)>0)d.DrawRectangle(B("FFD68F"),null,new Rect(x+6,y+j*17+9,3,7));
            }
            poly(dark,new[]{new Point(370,420),new Point(720,293),new Point(885,239),new Point(1014,314),new Point(1200,340),new Point(1200,420)});
            for(int i=0;i<170;i++){
                double x=rng.Next(1200),y=393-85*Math.Cos((x-500)/108)+rng.Next(-30,20),w=rng.Next(5,19);
                poly("091C25",new[]{new Point(x-w,420),new Point(x,y-w*4),new Point(x+w,420)});
            }
        }
        world.ClipGeometry=new RectangleGeometry(new Rect(0,0,1200,420));world.Freeze();return new DrawingImage(world);
    }
}
}
