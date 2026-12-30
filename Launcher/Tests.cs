using System;
using System.IO;
using System.IO.Compression;
using System.Net;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Web.Script.Serialization;

namespace Aonica {
class Tests : HttpMessageHandler {
    byte[] body;
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage req,CancellationToken cancel){
        cancel.ThrowIfCancellationRequested();
        return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK){Content=new ByteArrayContent(body)});
    }
    static void Check(bool success,string msg){
        if(!success)throw new Exception(msg);
        Console.WriteLine("OK "+msg);
    }
    static void Reject(Action action,string label){
        try{action();}catch(InvalidDataException){Check(true,label);return;}
        throw new Exception(label);
    }
    [STAThread] static int Main(){
        try{
            string root=Path.Combine(Path.GetTempPath(),"AonicaTests-"+Guid.NewGuid().ToString("N"));
            var fake=new Tests();
            var st=new Store(root,fake);
            var app=new Application();
            var shell=new App(st);
            var w=shell.ui;
            w.Show();w.UpdateLayout();
            var bmp=new RenderTargetBitmap((int)w.ActualWidth,(int)w.ActualHeight,96,96,PixelFormats.Pbgra32);
            bmp.Render(w);
            var png=new PngBitmapEncoder();png.Frames.Add(BitmapFrame.Create(bmp));
            string preview=Path.Combine(Path.GetTempPath(),"Aonica-preview-"+Guid.NewGuid().ToString("N")+".png");
            using(var output=new MemoryStream()){png.Save(output);File.WriteAllBytes(preview,output.ToArray());}
            Console.WriteLine(preview);
            w.Close();
            Check(bmp.PixelWidth>700,"Window render");
            var a=new Asset{name="Aonica-win-x64.zip",size=5,state="uploaded",digest="sha256:"+new string('0',64)};
            var feed=new[]{new Release{tag_name="game-v0.9.0",assets=new[]{a}},new Release{tag_name="game-v0.10.0",assets=new[]{a}},new Release{tag_name="game-v2.0.0",prerelease=true,assets=new[]{a}}};
            fake.body=System.Text.Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(feed));
            var p=Store.Select(st.Check(CancellationToken.None).GetAwaiter().GetResult(),"game");
            Check(p.Tag=="game-v0.10.0" && Store.Select(feed,"launcher")==null,"Separate stable feeds and numeric ordering");
            var zip=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"fixture-0.10.0.zip");
            fake.body=File.ReadAllBytes(zip);p.Size=fake.body.Length;
            Func<Slot> stage=()=>st.Stage(p,null,CancellationToken.None).GetAwaiter().GetResult();
            Reject(()=>stage(),"Bad digest refused");
            p.Hash=Store.Hash(zip);
            var one=stage();st.Activate(one);
            File.WriteAllText(st.PathOf("saves/one"),"year1");
            var backup=st.Backup();
            File.WriteAllText(st.PathOf("saves/one"),"year2");
            p.Tag="game-v0.11.0";
            Reject(()=>stage(),"Reject a newer tag wrapped around an old executable");
            Check(Store.Newer(p,st.Data.Game),"New game detected");
            zip=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"fixture-0.11.0.zip");
            fake.body=File.ReadAllBytes(zip);p.Size=fake.body.Length;p.Hash=Store.Hash(zip);
            p.ChannelId=p.Tag+"+"+new string('0',32);
            Reject(()=>stage(),"Mismatched build serial refused");
            p.ChannelId=null;
            st.Activate(stage());
            Check(!Store.Newer(p,st.Data.Game),"Current version does not reinstall");
            Reject(()=>st.Activate(one),"Unrequested downgrade refused");
            var duplicate=st.Copy().Game;
            duplicate.BuildId=p.Tag+"+"+new string('f',32);
            Reject(()=>st.Activate(duplicate),"Changed serial under an installed version refused");
            Check(new Store(root).Data.Game.Tag==p.Tag,"Installed version retained after restart");
            Check(File.ReadAllText(st.PathOf("saves/one"))=="year2","Save survived update");
            File.AppendAllText(st.Exe(st.Data.Game),"bad");
            Check(!st.Valid(st.Data.Game),"Tamper detected");
            st.Rollback(true);
            Check(st.Valid(st.Data.Game)&&st.Data.Game.Id==one.Id&&!st.Data.AutoGame,"Rollback and pause");
            st.Restore(backup);
            Check(File.ReadAllText(st.PathOf("saves/one"))=="year1","Backup restore");
            p.Size++;
            Reject(()=>stage(),"Truncated response");
            var c=new CancellationTokenSource();c.Cancel();
            try{st.Stage(p,null,c.Token).GetAwaiter().GetResult();throw new Exception("Cancellation");}catch(OperationCanceledException){}
            Check(st.Data.Game.Id==one.Id,"Cancelled transfer retains game");
            foreach(string k in new[]{"../bad","/root","..\\escape","C:/evil","test.exe:stream","CON"})Reject(()=>Store.Safe(root,k),"Unsafe name "+k);
            p.Kind="launcher";p.Tag="launcher-v"+BuildStamp.Number;p.Name="AonicaLauncher-win-x64.zip";
            zip=Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"AonicaLauncher-win-x64.zip");
            fake.body=File.ReadAllBytes(zip);p.Size=fake.body.Length;p.Hash=Store.Hash(zip);
            st.Activate(stage());
            Check(st.Valid(st.Data.Launcher)&&st.Valid(st.Data.Game),"Launcher install independent of game");
            var stamp=new BuildInfo{component="launcher",version=BuildStamp.Number,buildId=BuildStamp.Id,size=p.Size,digest=p.Hash};
            fake.body=System.Text.Encoding.UTF8.GetBytes(new JavaScriptSerializer().Serialize(new{launcher=stamp}));
            var channel=Store.Select(st.Check(CancellationToken.None).GetAwaiter().GetResult(),"launcher");
            Check(channel.Tag==p.Tag && channel.ChannelId==BuildStamp.Id && channel.Url==Store.Channel+p.Name,"Repository channel without release API");
            fake.body=File.ReadAllBytes(zip);
            using(var probe=System.Diagnostics.Process.Start(new System.Diagnostics.ProcessStartInfo(st.Exe(st.Data.Launcher),"--probe"){UseShellExecute=false})){
                Check(probe.WaitForExit(15000)&&probe.ExitCode==0,"Staged launcher starts and loads interface");
            }
            var id=st.Data.Launcher.Id;
            var starter=Path.Combine(root,"AonicaLauncher.exe");
            var managed=Path.Combine(root,"builds",id,"AonicaLauncher.exe");
            Check(App.Startup(new Store(root),starter,false,false)==App.Route.Forward,"Reopening from Start hands off once");
            Check(st.Exe(st.Data.Launcher)==managed && App.Startup(new Store(root),managed,false,false)==App.Route.Open,"Managed startup opens its window directly");
            Check(App.Startup(st,managed.Replace('\\','/').ToUpperInvariant(),false,true)==App.Route.Open,"Mixed slash and case cannot relaunch the same copy");
            Reject(()=>App.Startup(st,starter,false,true),"A second handoff is blocked");
            var old=new Store(root);
            old.Data.Launcher.Tag="launcher-v0.1.1";
            old.Data.AutoLauncher=false;
            Check(App.Startup(old,starter,false,false)==App.Route.Activate && !old.Data.AutoLauncher,"Installed fix supersedes paused looping version");
            Check(App.Startup(st,starter,true,false)==App.Route.Activate,"Explicit recovery activates starter");
            st.Activate(stage());st.Rollback(false);
            Check(st.Data.Launcher.Id==id&&!st.Data.AutoLauncher,"Launcher rollback");
            Directory.Delete(root,true);
            return 0;
        }catch(Exception e){Console.Error.WriteLine(e);return 1;}
    }
}
}
