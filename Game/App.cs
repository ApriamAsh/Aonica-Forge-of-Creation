using System;
using System.IO;
using System.Drawing;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

static class Game {
    // Keep an older WebView cache from serving scripts from a different build.
    static readonly string Host = "aonica-" + BuildStamp.Id.Substring(BuildStamp.Id.Length-32) + ".example";
    static readonly string Page = "https://"+Host+"/index.html";
    [STAThread] static int Main(string[] args) {
        bool probe = args.Length==1 && args[0]=="--probe";
        var root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Aonica","ForgeOfCreation");
        var saves=Environment.GetEnvironmentVariable("AONICA_SAVES")??Path.Combine(root,"saves");
        var cache=probe?Path.Combine(saves,"TestRuntime"):Path.Combine(root,"Runtime");
        Application.EnableVisualStyles();
        var form=new Form {Text="Aonica • Forge of Creation   v"+BuildStamp.Number, MinimumSize=new Size(1000,720),Size=new Size(1440,940),StartPosition=FormStartPosition.CenterScreen,BackColor=Color.FromArgb(10,23,28)};
        if(probe){form.Opacity=0; form.ShowInTaskbar=false;}
        var windowState=FormWindowState.Normal;
        var view=new WebView2 {Dock=DockStyle.Fill};
        form.Controls.Add(view);
        int result=1;
        var timeout=new Timer{Interval=30000};
        timeout.Tick+=(o,e)=>form.Close();
        form.Shown+=async (sender,ev)=>{
          try {
            if(probe)timeout.Start();
            Directory.CreateDirectory(saves);
            var env=await CoreWebView2Environment.CreateAsync(null,cache);
            await view.EnsureCoreWebView2Async(env);
            var core=view.CoreWebView2;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.SetVirtualHostNameToFolderMapping(Host,Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"Web"),CoreWebView2HostResourceAccessKind.DenyCors);
            core.NavigationStarting+=(o,e)=>e.Cancel=e.Uri!=Page;
            core.NewWindowRequested+=(o,e)=>e.Handled=true;
            core.WebMessageReceived+=(o,e)=>{
              if(e.Source!=Page)return;
              try {
                var parts=e.TryGetWebMessageAsString().Split(new[]{'|'},2);
                if(parts[0]=="fullscreen"){
                  bool enter=form.FormBorderStyle!=FormBorderStyle.None;
                  if(enter)windowState=form.WindowState;
                  form.WindowState=FormWindowState.Normal;
                  form.FormBorderStyle=enter?FormBorderStyle.None:FormBorderStyle.Sizable;
                  form.WindowState=enter?FormWindowState.Maximized:windowState;
                  core.PostWebMessageAsString(enter?"screen|full":"screen|window");
                  return;
                }
                if(parts.Length!=2 || (parts[0]!="auto" && parts[0]!="manual"))return;
                var file=Path.Combine(saves,(probe?"probe-":"first-tribe-")+parts[0]+".json");
                if(parts[1]==""){
                  core.PostWebMessageAsString(parts[0]+"|"+(File.Exists(file)?File.ReadAllText(file):""));
                  return;
                }
                var temp=file+"."+Guid.NewGuid()+".tmp";
                File.WriteAllText(temp,parts[1]);
                if(File.Exists(file)) File.Replace(temp,file,file+".bak");
                else File.Move(temp,file);
                core.PostWebMessageAsString("status|Saved · "+parts[0]);
                if(probe && parts[0]=="manual" && File.ReadAllText(file).Contains("\"turn\":1")){
                    result=0;form.Close();
                }
              }catch{core.PostWebMessageAsString("status|Save access failed");}
            };
            if(probe)core.NavigationCompleted+=async(o,e)=>{
              await core.ExecuteScriptAsync(@"
                const probeTimer=setInterval(()=>{
                  if(!document.querySelector('#setup[open]') || !Sound.ready())return;
                  clearInterval(probeTimer);
                  document.querySelector('#create .gold').click();
                  document.querySelector('#nav-faith').click();
                  if(!document.querySelector('#realmPanel:modal [data-rite=miracle_Fire]'))return;
                  document.querySelector('#exitRealm').click();
                  document.querySelector('#nav-army').click();
                  if(!document.querySelector('#realmPanel:modal #realmTools [data-catalog]'))return;
                  document.querySelector('#exitRealm').click();
                  document.querySelector('#nav-items').click();
                  if(!document.querySelector('#realmPanel:modal [data-gear=armor]'))return;
                  document.querySelector('#exitRealm').click();
                  document.querySelector('#localButton').click();
                  document.querySelector('#localPane:modal #queue').click();
                  document.querySelector('#leaveLocal').click();
                  document.querySelector('#end').click();
                  document.querySelector('#seasonReport:modal #leaveSeason').click();
                  document.querySelector('#save').click();
                },100)");
            };
            else result=0;
            core.Navigate(Page);
          }catch(Exception ex){
            result=1;
            if(probe)Console.Error.WriteLine(ex.Message);
            else MessageBox.Show("Aonica requires Microsoft Edge WebView2 Runtime.\n"+ex.Message);
            form.Close();
          }
        };
        Application.Run(form);
        return result;
    }
}
