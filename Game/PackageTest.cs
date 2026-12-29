using System;
using System.IO;
using System.Net;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;
using Aonica;

class PackageTest : HttpMessageHandler {
    byte[] archive;
    protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage req,CancellationToken cancel) {
        return Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK){Content=new ByteArrayContent(archive)});
    }
    static void Main(string[] args) {
        string file=args[0],root=args[1];
        var mock=new PackageTest {archive=File.ReadAllBytes(file)};
        var storage=new Store(root,mock);
        var asset=new Asset{name=Path.GetFileName(file),size=mock.archive.Length,digest=Store.Hash(file),state="uploaded"};
        var release=new Release{tag_name="game-v"+args[2],assets=new[]{asset}};
        var package=Store.Select(new[]{release},"game");
        var slot=storage.Stage(package,null,CancellationToken.None).GetAwaiter().GetResult();
        storage.Save(new State{Game=slot});
        var reopened=new Store(root,mock);
        if(!reopened.Valid(reopened.Data.Game))throw new Exception("Invalid package after restart");
        Console.WriteLine("Launcher staging, verification and restart passed using local archive.");
    }
}
