using System;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Diagnostics;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using Aonica;

// Keep real and simulated downloads on the production Store path, with a disposable root.
class Smoke : HttpMessageHandler {
    string downloads;
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage req,CancellationToken cancel) {
        string url=req.RequestUri.AbsoluteUri;
        if(url==Store.Feed)return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK){Content=new StringContent("[]")});
        if(!url.StartsWith(Store.Channel))throw new Exception("Unexpected URL: "+url);
        return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK){
            Content=new ByteArrayContent(File.ReadAllBytes(Path.Combine(downloads,Path.GetFileName(url))))
        });
    }
    static void Require(bool ok,string msg){if(!ok)throw new Exception(msg);Console.WriteLine("OK "+msg);}
    static void Probe(Store storage,Slot slot) {
        var info=new ProcessStartInfo(storage.Exe(slot),"--probe"){UseShellExecute=false,WindowStyle=ProcessWindowStyle.Hidden};
        info.EnvironmentVariables["AONICA_SAVES"]=storage.PathOf("probe-"+slot.Id);
        using(var p=Process.Start(info))
            Require(p.WaitForExit(45000)&&p.ExitCode==0,"Startup probe for "+slot.Tag);
    }
    static void Main(string[] args) {
        ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
        string root=args[0],downloads=args[1];
        var st=new Store(root,args[2]=="live"?null:new Smoke{downloads=downloads});
        var token=CancellationToken.None;
        var feed=st.Check(token).GetAwaiter().GetResult();
        var versions=new JavaScriptSerializer().Deserialize<System.Collections.Generic.Dictionary<string,BuildInfo>>(
            File.ReadAllText(Path.Combine(downloads,"stable.json")));
        string save=st.PathOf("saves/first-tribe-manual.json");
        File.WriteAllText(save,"disposable-save-marker");
        foreach(var kind in new[]{"launcher","game"}){
            var p=Store.Select(feed,kind);
            var expected=versions[kind];
            Require(p!=null && p.Tag==kind+"-v"+expected.version && p.Hash==expected.digest,"Expected "+kind+" feed version and hash");
            bool game=kind=="game";
            var oldPath=Path.Combine(root,"baseline","Downloads",p.Name);
            if(File.Exists(oldPath)){
                string previous=Path.Combine(root,"baseline","Downloads","stable.json");
                var number=File.Exists(previous)?new JavaScriptSerializer().Deserialize<System.Collections.Generic.Dictionary<string,BuildInfo>>(
                    File.ReadAllText(previous))[kind].version:"0.1.0";
                var old=new Slot{Id=Guid.NewGuid().ToString("N"),Tag=kind+"-v"+number};
                Directory.CreateDirectory(st.Folder(old));
                old.Files=Store.Extract(oldPath,st.Folder(old),token);
                st.Activate(old);
                Require(st.Valid(old),"Original "+old.Tag+" inventory");
            }
            var prev=game?st.Data.Game:st.Data.Launcher;
            Require(Store.Newer(p,prev),"Install or update detected for "+p.Tag);
            var staged=st.Stage(p,null,token).GetAwaiter().GetResult();
            Require(st.Valid(staged)&&staged.BuildId==expected.buildId,"Verified "+kind+" serial and inventory");
            Probe(st,staged);
            st.Activate(staged);
            var restarted=new Store(root);
            var current=game?restarted.Data.Game:restarted.Data.Launcher;
            Require(restarted.Valid(current)&&!Store.Newer(p,current),"No repeat update after restart");
            if(prev!=null){
                st.Rollback(game);
                Require((game?st.Data.Game:st.Data.Launcher).Id==prev.Id && !(game?st.Data.AutoGame:st.Data.AutoLauncher),"Rollback and auto-update pause");
                st.Activate(staged);
            }
            Require(File.ReadAllText(save)=="disposable-save-marker","Preserved existing save");
        }
        Require(st.Valid(st.Data.Launcher)&&st.Valid(st.Data.Game),"Both components installed");
    }
}
