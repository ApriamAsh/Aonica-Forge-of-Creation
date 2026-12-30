using System;
using System.IO;
using System.Diagnostics;
using System.Linq;
using System.Reflection;
using System.Threading;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Markup;
using System.Windows.Threading;
using Microsoft.Win32;

[assembly: System.Runtime.Versioning.TargetFramework(".NETFramework,Version=v4.8")]
[assembly: AssemblyProduct("Aonica: Forge of Creation")]
namespace Aonica {
class App {
    public static readonly Version Version=Assembly.GetExecutingAssembly().GetName().Version;
    static bool Probe(string path){
        using(var process=Process.Start(new ProcessStartInfo(path,"--probe"){UseShellExecute=false}))
            return process.WaitForExit(15000) && process.ExitCode==0;
    }
    static readonly string self=Assembly.GetExecutingAssembly().Location;
    internal readonly Window ui;
    readonly Store store;
    readonly DispatcherTimer timer=new DispatcherTimer{Interval=TimeSpan.FromMinutes(30)};
    bool busy, loading, running;
    CancellationTokenSource cancel;
    Package game, launcher;
    T Find<T>(string id) where T:class => (T)ui.FindName(id);
    Button Btn(string id)=>Find<Button>(id);
    TextBlock Label(string id)=>Find<TextBlock>(id);
    void Status(string msg) {Label("Status").Text=msg;Label("Status").ToolTip=msg;}
    void On(string name, Action action) {
        Btn(name).Click+=(s,e)=>{try {action();}catch(Exception ex){Error(ex);}};
    }
    void Error(Exception e) {
        store.Log(e.ToString());
        Status(e is OperationCanceledException?"Transfer stopped. Your files are unchanged.":"Check logs  •  "+e.Message);
    }
    static void Open(string path)=>Process.Start(new ProcessStartInfo(path){UseShellExecute=true});
    bool Confirm(string msg)=>MessageBox.Show(ui,msg,"Aonica",MessageBoxButton.YesNo,MessageBoxImage.Question)==MessageBoxResult.Yes;
    bool GameOpen()=>running || Process.GetProcessesByName("Aonica").Length>0;
    static string Tag(Slot s)=>s?.Tag??"Not installed";
    bool NewGame=>Store.Newer(game,store.Data.Game);
    void Refresh(){
        loading=true;
        var d=store.Data;
        bool installed=d.Game!=null, available=installed && File.Exists(store.Exe(d.Game));
        string v=Version.ToString(3);
        Label("GameTitle").Text=installed?(available?"The First Tribe":"Game files missing"):(game==null?"Awaiting first release":"Ready to install");
        Label("Summary").Text=installed?(NewGame?"Update available   /   "+game.Tag:"Installed   /   "+Tag(d.Game)):
            (game==null?"No game is installed. Check for a published Windows build, or explore the release notes.":game.Tag+"   /   "+(game.Size/1048576.0).ToString("F1")+" MB");
        Btn("Play").Content=running?"In game":available?"Play Aonica":installed?"Repair game":"Install game";
        Btn("Play").IsEnabled=!busy&&!running&&(available||game!=null);
        Label("Builds").Text="Launcher   "+v+"     /     Game   "+Tag(d.Game)+"\nPrevious game   "+Tag(d.PreviousGame)+"     /     Previous launcher   "+Tag(d.PreviousLauncher);
        Label("Footer").Text="Launcher "+v+"    /    Windows x64    /    Stable    /    Last check   "+(d.LastCheck??"Never");
        Label("Location").Text=store.Root;
        Label("Notes").Text=d.LatestNotes??"Launcher "+v+"\n\nAutomatic updates, offline play, file verification, rollback and save backups.";
        Find<CheckBox>("AutoApp").IsChecked=d.AutoLauncher;
        Find<CheckBox>("AutoGame").IsChecked=d.AutoGame;
        Find<CheckBox>("AutoBackup").IsChecked=d.Backup;
        foreach(string id in "AutoApp AutoGame AutoBackup Check AppUpdate GameUpdate Clean Restore Backup".Split(' ')) Find<Control>(id).IsEnabled=!busy&&!running;
        Btn("GameFolder").IsEnabled=installed;
        Btn("Repair").IsEnabled=!busy&&!running&&installed;
        Btn("Verify").IsEnabled=!busy&&!running&&installed;
        Btn("Undo").IsEnabled=!busy&&!running&&d.PreviousGame!=null;
        Btn("UndoApp").IsEnabled=!busy&&!running&&d.PreviousLauncher!=null&&!Legacy(d.PreviousLauncher);
        Btn("UndoApp").ToolTip=Legacy(d.PreviousLauncher)?"This older version can loop at startup.":null;
        Btn("Cancel").Visibility=busy&&cancel!=null?Visibility.Visible:Visibility.Collapsed;
        loading=false;
    }
    public App(Store storage){
        store=storage;
        using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("Shell.xaml")) ui=(Window)XamlReader.Load(stream);
        Find<Image>("Scene").Source=Sky.Draw();
        var pages=new[]{"Home","NotesPage","ToolsPage","SettingsPage"};
        foreach(string page in pages){
            var b=new Button{Content=new[]{"Overview","Release notes","Manage","Settings"}[Array.IndexOf(pages,page)],Tag=page,Margin=new Thickness(0,0,6,0),Padding=new Thickness(11,7,11,7)};
            Find<StackPanel>("Nav").Children.Add(b);
            b.Click+=(s,e)=>ShowPage(page,pages);
        }
        ShowPage("Home",pages);
        foreach(var id in new[]{"AutoApp","AutoGame","AutoBackup"}) Find<CheckBox>(id).Click+=(s,e)=>{
            if(loading)return;
            try {
                var d=store.Copy();
                d.AutoLauncher=Find<CheckBox>("AutoApp").IsChecked==true;
                d.AutoGame=Find<CheckBox>("AutoGame").IsChecked==true;
                d.Backup=Find<CheckBox>("AutoBackup").IsChecked==true;
                store.Save(d); Status("Preferences saved.");
            }catch(Exception ex){Error(ex);Refresh();}
        };
        On("Check",()=>Run("check")); On("Cancel",()=>cancel?.Cancel());
        On("AppUpdate",()=>Run("launcher")); On("GameUpdate",()=>Run("game"));
        On("Play",()=>{var slot=store.Data.Game;if(slot==null)Run("game");else if(!File.Exists(store.Exe(slot)))Run("repair");else Play();});
        On("Verify",()=>Run("verify")); On("Repair",()=>Run("repair"));
        On("Undo",()=>{if(Confirm("Restore the previous game and pause automatic game updates?"))Run("undo");});
        On("UndoApp",()=>{if(Confirm("Restart with the previous launcher and pause its updates?"))Run("undoApp");});
        On("Backup",()=>Run("backup"));
        On("Restore",()=>{
            var picker=new OpenFileDialog{InitialDirectory=store.PathOf("backups"),Filter="Save backups|*.zip"};
            if(picker.ShowDialog(ui)==true && Confirm("Replace current saves with this backup? A safety copy will be made first.")) Run("restore",picker.FileName);
        });
        On("Clean",()=>{if(Confirm("Remove superseded build folders? Current and previous versions, mods and saves are kept."))Run("clean");});
        foreach(string id in new[]{"Saves","Mods","Backups","Logs"})On(id,()=>Open(store.PathOf(id.ToLowerInvariant())));
        On("GameFolder",()=>Open(store.Folder(store.Data.Game))); On("RootFolder",()=>Open(store.Root));
        On("Issues",()=>Open(Store.Repo+"/issues"));On("Releases",()=>Open(Store.Repo+"/releases"));On("Project",()=>Open(Store.Repo));
        On("Diagnostics",()=>{Clipboard.SetText(Label("Builds").Text+"\n"+Label("Footer").Text+"\n"+BuildStamp.Id+"\n"+store.Data.Game?.BuildId+"\nOS "+Environment.OSVersion.Version);Status("Version diagnostics copied. No save data included.");});
        timer.Tick+=(s,e)=>Auto();
        ui.Closing+=(s,e)=>{if(busy){e.Cancel=true;cancel?.Cancel();Status("Finishing safely. Close again when ready.");}};
        ui.Closed+=(s,e)=>timer.Stop();
        Status("Ready for offline use.");Refresh();
    }
    void ShowPage(string page,string[] pages){
        foreach(var id in pages)Find<Control>(id).Visibility=id==page?Visibility.Visible:Visibility.Collapsed;
        foreach(Button b in Find<StackPanel>("Nav").Children)b.Foreground=(string)b.Tag==page?Brushes.Wheat:Brushes.LightGray;
    }
    void Auto(){ if(!busy&&!GameOpen()&&(store.Data.AutoLauncher||store.Data.AutoGame))Run("auto"); }
    void Play(){
        if(GameOpen()){Status("Aonica is already running.");return;}
        var s=store.Data.Game;
        var start=new ProcessStartInfo(store.Exe(s)){WorkingDirectory=store.Folder(s),UseShellExecute=false};
        start.EnvironmentVariables["AONICA_SAVES"]=store.PathOf("saves");
        start.EnvironmentVariables["AONICA_MODS"]=store.PathOf("mods");
        var p=new Process{StartInfo=start,EnableRaisingEvents=true};
        p.Exited+=(o,e)=>ui.Dispatcher.BeginInvoke(new Action(()=>{running=false;Status("Game closed. Exit code "+p.ExitCode);Refresh();p.Dispose();Auto();}));
        p.Start();running=true;Status("Aonica is running.");Refresh();
    }
    void Restart(){
        var s=store.Data.Launcher;
        try {Process.Start(store.Exe(s),"--forwarded");}
        catch {store.Rollback(false);throw;}
        ui.Dispatcher.BeginInvoke(new Action(()=>ui.Close()));
    }
    async void Run(string mode,string path=null) {
        if(busy||GameOpen()){Status("Close the game before managing files.");return;}
        busy=true;
        bool online=new[]{"auto","check","launcher","game","repair"}.Contains(mode);
        cancel=online?new CancellationTokenSource():null;
        var bar=Find<ProgressBar>("Progress");bar.IsIndeterminate=true;
        Refresh(); Status(online?"Checking stable releases…":"Working…");
        try {
            if(!online) {
                if(mode=="verify") Status(await Task.Run(()=>store.Valid(store.Data.Game))?"All installed game files verified.":"File mismatch. Use Repair from release.");
                if(mode=="backup") {await Task.Run(()=>store.Backup());Status("Backup created.");}
                if(mode=="restore"){await Task.Run(()=>store.Restore(path));Status("Saves restored. Safety copy retained.");}
                if(mode=="clean"){await Task.Run(()=>Clean());Status("Unused builds removed.");}
                if(mode=="undo"||mode=="undoApp"){
                    if(mode=="undoApp" && !await Task.Run(()=>store.Valid(store.Data.PreviousLauncher)))throw new InvalidDataException("Previous launcher failed verification.");
                    await Task.Run(()=>store.Rollback(mode=="undo"));
                    if(mode=="undoApp")Restart(); else Status("Game rolled back. Automatic game updates paused.");
                }
                return;
            }
            var token=cancel.Token;
            var releases=await store.Check(token);
            launcher=game=null;
            string warning="";
            try {launcher=Store.Select(releases,"launcher");}
            catch(InvalidDataException ex){warning=ex.Message;store.Log(warning);}
            try {game=Store.Select(releases,"game");}
            catch(InvalidDataException ex){warning=ex.Message;store.Log(warning);}
            var d=store.Copy(); d.LastCheck=DateTime.Now.ToString("g");
            var published=new[]{launcher,game}.Where(x=>x!=null).ToArray();
            if(published.Length>0)d.LatestNotes=String.Join("\n\n",published.Select(x=>x.Tag+"\n"+x.Notes));
            store.Save(d);
            bool newer=launcher!=null && launcher.Number>new Version(Version.ToString(3));
            string result=published.Length==0?"No stable builds published yet.":newer?"Launcher update available in Settings.":NewGame?"Game release available.":"All installed components are current.";
            if(mode=="launcher"&&!newer)result="No newer launcher available.";
            if(mode=="game"&&!NewGame)result="No newer game available.";
            if(mode=="repair" && (game==null || !NewGame && d.Game.Tag!=game.Tag))
                throw new InvalidDataException("No matching or newer game package is available.");
            if(newer && (mode=="launcher"||mode=="auto"&&d.AutoLauncher)){
                await Install(launcher,token);Restart();return;
            }
            if(mode=="repair"||NewGame&&(mode=="game"||mode=="auto"&&d.AutoGame&&d.Game!=null)){
                if(mode=="repair" && d.Game.Tag!=game.Tag && !Confirm("Repair installs "+game.Tag+" instead of "+d.Game.Tag+". Continue?"))return;
                await Install(game,token);result="Ready to play   /   "+game.Tag;
            }
            Status(String.IsNullOrEmpty(warning)?result:warning);
        } catch(Exception ex){Error(ex);}
        finally {busy=false;cancel?.Dispose();cancel=null;bar.IsIndeterminate=false;bar.Value=0;Refresh();}
    }
    async Task Install(Package p,CancellationToken token){
        var bar=Find<ProgressBar>("Progress");bar.IsIndeterminate=false;
        Status("Downloading "+p.Tag);
        var progress=new Progress<int>(v=>{bar.Value=v;Status(v==100?"Verifying and unpacking…":"Downloading "+p.Tag+"   /   "+v+"%");});
        var s=await Task.Run(()=>store.Stage(p,progress,token));
        token.ThrowIfCancellationRequested();
        Btn("Cancel").Visibility=Visibility.Collapsed;
        if(GameOpen())throw new IOException("Game opened during download. Try again after closing it.");
        if(p.Kind=="launcher" && !await Task.Run(()=>Probe(store.Exe(s))))
            throw new InvalidDataException("The new launcher failed its startup check.");
        await Task.Run(()=>store.Activate(s));
    }
    void Clean(){
        var d=store.Data;
        var keep=new[]{d.Launcher,d.PreviousLauncher,d.Game,d.PreviousGame}.Where(x=>x!=null).Select(x=>x.Id).ToArray();
        foreach(var dir in Directory.GetDirectories(store.PathOf("builds"))){
            var id=Path.GetFileName(dir);
            if(Guid.TryParseExact(id,"N",out _) && !keep.Contains(id) && !self.StartsWith(dir+"\\",StringComparison.OrdinalIgnoreCase)
                && (File.GetAttributes(dir)&FileAttributes.ReparsePoint)==0) Directory.Delete(dir,true);
        }
    }
    // The starter may hand off once. A managed copy must never recursively start itself.
    internal enum Route { Open, Activate, Forward }
    internal static bool Legacy(Slot s)=>s!=null && (s.Tag=="launcher-v0.1.0"||s.Tag=="launcher-v0.1.1");
    internal static Route Startup(Store db,string path,bool recover,bool forwarded){
        var active=db.Data.Launcher;
        if(active==null||recover)return Route.Activate;
        path=Path.GetFullPath(path);
        if(String.Equals(path,Path.GetFullPath(db.Exe(active)),StringComparison.OrdinalIgnoreCase))return Route.Open;
        if(forwarded)throw new InvalidDataException("The selected launcher changed during startup. Reopen from Start.");
        bool starter=!path.StartsWith(Path.GetFullPath(db.PathOf("builds"))+Path.DirectorySeparatorChar,StringComparison.OrdinalIgnoreCase);
        // Installing the fixed MSI must repair even a paused legacy launcher. Leave its preference intact.
        if(starter && (db.Data.AutoLauncher||Legacy(active)) &&
           new Version(BuildStamp.Number)>new Version(active.Tag.Substring("launcher-v".Length)))return Route.Activate;
        if(Legacy(active))throw new InvalidDataException("Open the updated Aonica Launcher from Start to repair this copy.");
        return Route.Forward;
    }
    [STAThread] static void Main(string[] args){
        if(args.Contains("--probe")){
            Environment.ExitCode=1;
            try{
                using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("Shell.xaml")){
                    var window=(Window)XamlReader.Load(stream);
                    if(window.FindName("Play")!=null && Sky.Draw()!=null)Environment.ExitCode=0;
                }
            }catch(Exception){Environment.ExitCode=1;}
            return;
        }
        using(var gate=new Mutex(false,@"Local\Aonica.Forge.Launcher")){
            bool acquired=false;
            try {
                try {if(!gate.WaitOne(4000)){MessageBox.Show("The launcher is already open.");return;}}catch(AbandonedMutexException){}
                acquired=true;
                System.Net.ServicePointManager.SecurityProtocol=System.Net.SecurityProtocolType.Tls12;
                var root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Aonica","ForgeOfCreation");
                var db=new Store(root);
                var active=db.Data.Launcher;
                bool recover=args.Contains("--recover");
                var route=Startup(db,self,recover,args.Contains("--forwarded"));
                if(route==Route.Forward){
                    if(db.Valid(active)){Process.Start(db.Exe(active),"--forwarded");return;}
                    recover=true;
                }
                if(route==Route.Activate||recover){
                    var slot=new Slot{Id=Guid.NewGuid().ToString("N"),Tag="launcher-v"+Version.ToString(3),BuildId=BuildStamp.Id};
                    Directory.CreateDirectory(db.Folder(slot));File.Copy(self,db.Exe(slot));
                    slot.Files.Add("AonicaLauncher.exe",Store.Hash(self));
                    var metadata=Path.Combine(db.Folder(slot),"build.json");
                    File.WriteAllText(metadata,new System.Web.Script.Serialization.JavaScriptSerializer().Serialize(
                        new BuildInfo{component="launcher",version=BuildStamp.Number,buildId=BuildStamp.Id}));
                    slot.Files.Add("build.json",Store.Hash(metadata));
                    if(recover)db.Data.AutoLauncher=false;
                    db.Activate(slot,recover);
                }
                var app=new Application();
                var shell=new App(db);
                shell.ui.ContentRendered+=(s,e)=>{if(!shell.timer.IsEnabled){shell.timer.Start();shell.Auto();}};
                app.Run(shell.ui);
            }catch(Exception ex){MessageBox.Show(ex.Message+"\nStart the original launcher with --recover to reset the active version.","Aonica");}
            finally {if(acquired)gate.ReleaseMutex();}
        }
    }
}
}
