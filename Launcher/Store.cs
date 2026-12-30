using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Diagnostics;
using System.Reflection;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using System.Web.Script.Serialization;

namespace Aonica {
public sealed class Release {
    internal string ChannelId;
    public string tag_name, body;
    public bool draft, prerelease;
    public Asset[] assets;
}
public sealed class BuildInfo {
    public string component,version,buildId,notes,digest;
    public long size;
}
public sealed class Asset {
    public string name, digest, state;
    public long size;
}
public sealed class Package {
    public string Kind, Tag, Name, Hash, Notes;
    public long Size;
    public Version Number => Version.Parse(Tag.Substring(Kind.Length+2));
    internal string ChannelId;
    internal bool FromChannel;
    public string Url => FromChannel ? Store.Channel + Name : Store.Repo + "/releases/download/" + Tag + "/" + Name;
}
public sealed class Slot {
    public string Id, Tag, BuildId;
    public Dictionary<string,string> Files = new Dictionary<string,string>();
}
public sealed class State {
    public Slot Game, PreviousGame, Launcher, PreviousLauncher;
    public bool AutoGame=true, AutoLauncher=true, Backup=true;
    public string LastCheck, LatestNotes;
}
public sealed class Store {
    public const string Repo="https://github.com/ApriamAsh/Aonica-Forge-of-Creation";
    public const string Feed="https://api.github.com/repos/ApriamAsh/Aonica-Forge-of-Creation/releases?per_page=100";
    public const string Channel="https://raw.githubusercontent.com/ApriamAsh/Aonica-Forge-of-Creation/main/Downloads/";
    public readonly string Root;
    public State Data;
    readonly HttpClient client;
    readonly JavaScriptSerializer json = new JavaScriptSerializer {MaxJsonLength=32000000};
    public string PathOf(string name) => Path.Combine(Root,name);
    public string Folder(Slot s) => Path.Combine(Root,"builds",s.Id);
    public string Exe(Slot s) => Path.Combine(Folder(s),s.Tag.StartsWith("game-")?"Aonica.exe":"AonicaLauncher.exe");
    public Store(string root, HttpMessageHandler handler=null) {
        Root=root;
        foreach(var d in new[]{"","builds","backups","saves","mods","logs"}) Directory.CreateDirectory(PathOf(d));
        client=handler==null?new HttpClient():new HttpClient(handler);
        client.Timeout=TimeSpan.FromSeconds(30);
        client.DefaultRequestHeaders.UserAgent.ParseAdd("AonicaLauncher/"+Assembly.GetExecutingAssembly().GetName().Version.ToString(3));
        Data=File.Exists(PathOf("state.json"))?json.Deserialize<State>(File.ReadAllText(PathOf("state.json"))):new State();
        if(Data==null) throw new InvalidDataException("Invalid launcher settings.");
    }
    public void Save(State next) {
        string dst=PathOf("state.json"), tmp=dst+".new";
        File.WriteAllText(tmp,json.Serialize(next));
        if(File.Exists(dst)) File.Replace(tmp,dst,dst+".bak"); else File.Move(tmp,dst);
        Data=next;
    }
    public State Copy() => json.Deserialize<State>(json.Serialize(Data));
    public void Log(string message) {
        try { File.AppendAllText(PathOf("logs/launcher.log"),DateTime.Now.ToString("s")+"  "+message+Environment.NewLine); } catch(IOException) {}
    }
    public static bool Newer(Package candidate,Slot current) {
        return candidate!=null && (current==null || candidate.Number>Version.Parse(current.Tag.Substring(candidate.Kind.Length+2)));
    }
    static bool CorrectId(string tag,string id) =>
        Regex.IsMatch(id??"","^"+Regex.Escape(tag)+@"\+[0-9a-f]{32}\z");
    public static Package Select(Release[] releases,string kind) {
        Package best=null;
        foreach(var r in releases) {
            if(r==null || r.draft || r.prerelease || !Regex.IsMatch(r.tag_name??"", "^"+kind+@"-v(0|[1-9][0-9]{0,4})(\.(0|[1-9][0-9]{0,4})){2}\z")) continue;
            string name=kind=="game"?"Aonica-win-x64.zip":"AonicaLauncher-win-x64.zip";
            var a=r.assets?.FirstOrDefault(x=>x!=null && x.name==name && x.state=="uploaded");
            if(a==null) continue;
            var p=new Package {Kind=kind,Tag=r.tag_name,Name=name,Size=a.size,Hash=a.digest,Notes=r.body??"",ChannelId=r.ChannelId,FromChannel=r.ChannelId!=null};
            if(p.Number.Major>65534||p.Number.Minor>65534||p.Number.Build>65534)continue;
            if(best!=null && p.Number==best.Number && p.ChannelId!=null) {
                if(best.Hash==null && best.Size==p.Size) {best=p;continue;}
                if(!String.Equals(best.Hash,p.Hash,StringComparison.OrdinalIgnoreCase)||best.Size!=p.Size)
                    throw new InvalidDataException("Different packages use "+p.Tag+". Publish a new version.");
                best.ChannelId=p.ChannelId;
            }
            if(best==null || p.Number>best.Number) best=p;
        }
        if(best!=null && (!Regex.IsMatch(best.Hash??"", @"^sha256:[a-fA-F0-9]{64}\z") || best.Size<1 || best.Size>8L<<30))
            throw new InvalidDataException("Missing SHA-256 or invalid package size for "+best.Tag);
        return best;
    }
    public async Task<Release[]> Check(CancellationToken token) {
        var result=new List<Release>();
        // The channel is restricted to fixed filenames in the same repository.
        // A manifest cannot redirect the updater to an arbitrary download URL.
        bool online=false;
        try {
            using(var response=await client.GetAsync(Feed,token)) {
                response.EnsureSuccessStatusCode();
                result.AddRange(json.Deserialize<Release[]>(await response.Content.ReadAsStringAsync()));
                online=true;
            }
        } catch(Exception ex) {token.ThrowIfCancellationRequested();Log("Release feed: "+ex.Message);}
        try {
            using(var response=await client.GetAsync(Channel+"stable.json",token)){
                response.EnsureSuccessStatusCode();
                var releases=json.Deserialize<Dictionary<string,BuildInfo>>(await response.Content.ReadAsStringAsync());
                foreach(string kind in new[]{"game","launcher"}) {
                    if(!releases.TryGetValue(kind,out var b)||b==null) continue;
                    string tag=kind+"-v"+b.version;
                    if(!CorrectId(tag,b.buildId))continue;
                    var asset=new Asset{name=kind=="game"?"Aonica-win-x64.zip":"AonicaLauncher-win-x64.zip",
                        state="uploaded",digest=b.digest,size=b.size};
                    result.Add(new Release{tag_name=tag,ChannelId=b.buildId,body=b.notes,assets=new[]{asset}});
                }
            }
        } catch(Exception ex) {token.ThrowIfCancellationRequested();if(!online)throw;Log("Stable channel: "+ex.Message);}
        return result.ToArray();
    }
    public static string Hash(string file) {
        using(var f=File.OpenRead(file))
        using(var sha=SHA256.Create()) return "sha256:"+BitConverter.ToString(sha.ComputeHash(f)).Replace("-","").ToLowerInvariant();
    }
    public static string Safe(string dir,string key) {
        if(key.Split('/').Any(s=>s.Length==0 || s=="." || s==".." || s.EndsWith(".") || s.EndsWith(" ") ||
            s.IndexOfAny(Path.GetInvalidFileNameChars())>=0 || s.Contains("\\") || s.Contains(":") ||
            Regex.IsMatch(s,@"^(con|prn|aux|nul|com\d|lpt\d)(\.|$)",RegexOptions.IgnoreCase)))
            throw new InvalidDataException("Unsafe package path: "+key);
        return Path.Combine(dir,key.Replace('/',Path.DirectorySeparatorChar));
    }
    public bool Valid(Slot slot) {
        if(slot==null || !File.Exists(Exe(slot)) || !slot.Files.ContainsKey(Path.GetFileName(Exe(slot)))) return false;
        return slot.Files.All(x=>File.Exists(Safe(Folder(slot),x.Key)) && Hash(Safe(Folder(slot),x.Key))==x.Value)
            && Directory.GetFiles(Folder(slot),"*",SearchOption.AllDirectories).Length==slot.Files.Count;
    }
    public static string VerifyBuild(string path,string kind,string tag,string expectedId=null) {
        string infoPath=Path.Combine(Path.GetDirectoryName(path),"build.json");
        if(!File.Exists(infoPath))throw new InvalidDataException("Missing build.json for "+tag);
        var b=new JavaScriptSerializer().Deserialize<BuildInfo>(File.ReadAllText(infoPath));
        var file=FileVersionInfo.GetVersionInfo(path);
        if(b==null || b.component!=kind || tag!=kind+"-v"+b.version || !CorrectId(tag,b.buildId)
           || (expectedId!=null && expectedId!=b.buildId) || file.ProductVersion!=b.buildId
           || file.FileVersion!=b.version+".0" || AssemblyName.GetAssemblyName(path).Version.ToString()!=b.version+".0")
            throw new InvalidDataException("Build ID or executable version differs from "+tag);
        return b.buildId;
    }
    public static Dictionary<string,string> Extract(string zip,string dir,CancellationToken cancel) {
        var result=new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
        using(var archive=ZipFile.OpenRead(zip)) {
            long left=16L<<30;
            if(archive.Entries.Count>60000) throw new InvalidDataException("Too many files.");
            foreach(var e in archive.Entries) {
                cancel.ThrowIfCancellationRequested();
                string path=Safe(dir,e.FullName.TrimEnd('/'));
                if(e.FullName.EndsWith("/")) continue;
                if((left-=e.Length)<0 || result.ContainsKey(e.FullName)) throw new InvalidDataException("Invalid archive.");
                Directory.CreateDirectory(Path.GetDirectoryName(path));
                using(var input=e.Open())
                using(var output=new FileStream(path,FileMode.CreateNew,FileAccess.Write)) {
                    byte[] buf=new byte[81920]; long remaining=e.Length; int n;
                    while((n=input.Read(buf,0,buf.Length))>0) {
                        cancel.ThrowIfCancellationRequested();
                        if((remaining-=n)<0) throw new InvalidDataException();
                        output.Write(buf,0,n);
                    }
                    if(remaining!=0) throw new InvalidDataException();
                }
                result.Add(e.FullName,Hash(path));
            }
        }
        return result;
    }
    public async Task<Slot> Stage(Package p,IProgress<int> progress,CancellationToken cancel) {
        var slot=new Slot{Id=Guid.NewGuid().ToString("N"),Tag=p.Tag};
        string dir=Folder(slot),zip=dir+".part";
        Directory.CreateDirectory(dir);
        try {
            using(var response=await client.GetAsync(p.Url,HttpCompletionOption.ResponseHeadersRead,cancel)) {
                response.EnsureSuccessStatusCode();
                using(var input=await response.Content.ReadAsStreamAsync())
                using(var output=new FileStream(zip,FileMode.CreateNew,FileAccess.Write)) {
                    byte[] buf=new byte[131072]; int n; long total=0; int shown=-1;
                    using(var timeout=CancellationTokenSource.CreateLinkedTokenSource(cancel)) {
                        while(true) {
                            timeout.CancelAfter(60000);
                            n=await input.ReadAsync(buf,0,buf.Length,timeout.Token);
                            if(n==0) break;
                            if((total+=n)>p.Size) throw new InvalidDataException("Oversized download.");
                            output.Write(buf,0,n);
                            int percent=(int)(total*100/p.Size);
                            if(percent!=shown) progress?.Report(shown=percent);
                        }
                    }
                    if(total!=p.Size) throw new InvalidDataException("Incomplete download.");
                }
            }
            if(!String.Equals(Hash(zip),p.Hash,StringComparison.OrdinalIgnoreCase)) throw new InvalidDataException("Package checksum mismatch.");
            cancel.ThrowIfCancellationRequested();
            slot.Files=Extract(zip,dir,cancel);
            if(!File.Exists(Exe(slot)) || !slot.Files.ContainsKey(Path.GetFileName(Exe(slot)))) throw new InvalidDataException("Missing application executable.");
            slot.BuildId=VerifyBuild(Exe(slot),p.Kind,p.Tag,p.ChannelId);
            cancel.ThrowIfCancellationRequested();
            return slot;
        } catch { Directory.Delete(dir,true); throw; }
        finally { if(File.Exists(zip)) File.Delete(zip); }
    }
    public string Backup() {
        string target=PathOf("backups/"+DateTime.Now.ToString("yyyyMMdd-HHmmss-fff")+".zip");
        ZipFile.CreateFromDirectory(PathOf("saves"),target+".tmp");
        File.Move(target+".tmp",target);
        return target;
    }
    public void Restore(string file) {
        var tmp=PathOf("restore-"+Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(tmp);
        Extract(file,tmp,CancellationToken.None);
        Backup();
        string old=tmp+"-old";
        Directory.Move(PathOf("saves"),old);
        try { Directory.Move(tmp,PathOf("saves")); }
        catch { Directory.Move(old,PathOf("saves")); throw; }
        Directory.Delete(old,true);
    }
    public void Activate(Slot s,bool recover=false) {
        var next=Copy();
        var previous=s.Tag.StartsWith("game-")?next.Game:next.Launcher;
        if(!recover && previous!=null && Version.Parse(s.Tag.Split('v')[1])<Version.Parse(previous.Tag.Split('v')[1]))
            throw new InvalidDataException("A downgrade requires explicit rollback.");
        if(previous!=null && previous.Tag==s.Tag && previous.BuildId!=null && previous.BuildId!=s.BuildId)
            throw new InvalidDataException("A different build already uses "+s.Tag+".");
        if(s.Tag.StartsWith("game-")) {
            if(next.Game!=null && next.Backup) Backup();
            if(next.Game==null || next.Game.Tag!=s.Tag) next.PreviousGame=next.Game;
            next.Game=s;
        } else {next.PreviousLauncher=next.Launcher; next.Launcher=s;}
        Save(next);
        Log("Installed "+s.Tag);
    }
    public void Rollback(bool game) {
        var n=Copy();
        if(game) {
            if(!Valid(n.PreviousGame)) throw new InvalidDataException("No valid prior game.");
            if(n.Backup) Backup();
            var old=n.Game; n.Game=n.PreviousGame; n.PreviousGame=old;n.AutoGame=false;
        } else {
            var old=n.Launcher; n.Launcher=n.PreviousLauncher;n.PreviousLauncher=old;n.AutoLauncher=false;
        }
        Save(n);
    }
}
}
