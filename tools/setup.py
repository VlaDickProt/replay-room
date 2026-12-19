"""Download pinned Java and WebView2 components and compile the local reader."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
from subprocess import run
from time import sleep
from urllib.request import urlopen
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
ENGINE = ROOT / 'engine'
CACHE = ROOT / '.cache'
MAVEN = 'https://repo.maven.apache.org/maven2/'
RUNTIME = 'zulu21.54.201-ca-jre21.0.13.1-win_x64'
PACKAGES = {
 'clarity.jar': ('com/skadistats/clarity/5.0.2/clarity-5.0.2.jar','2945c8e6d37b43aa1bbc2dbd534fbd00973e550e28c303c2a7dc3b3da5715917'),
 'proto.jar': ('com/skadistats/clarity-protobuf/7.1/clarity-protobuf-7.1.jar','7a17d3d97189482319a65337bf7e65ad3c2d8c6162d2c26115acb8419c497c8d'),
 'fast.jar': ('it/unimi/dsi/fastutil-core/8.5.12/fastutil-core-8.5.12.jar','f31c20f5b06312f3d5e06e6160a32e274d819aa6cebf27528b26b6b5c0c1df19'),
 'slf.jar': ('org/slf4j/slf4j-api/2.0.17/slf4j-api-2.0.17.jar','7b751d952061954d5abfed7181c1f645d336091b679891591d63329c622eb832'),
 'snappy.jar': ('org/xerial/snappy/snappy-java/1.1.10.7/snappy-java-1.1.10.7.jar','4c766cb3f855415ee734b2392949a0b6f12a60879334a74518deaf6270d32e36'),
 'ecj.jar': ('org/eclipse/jdt/ecj/3.40.0/ecj-3.40.0.jar','05cc22a24e7982970f63a405fc6c820bc80b806f27f3c5a6236fc475f8f7152b'),
 'jre.zip': ('https://cdn.azul.com/zulu/bin/'+RUNTIME+'.zip','888995f738298e22c34c3e4bf72230573360e4b63a19455ec76c0bf59235a972'),
 'wv.zip': ('https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/1.0.2903.40/microsoft.web.webview2.1.0.2903.40.nupkg','ef128016dd1e51c59178c827ed5b8aa3322c57afa8675d930f8109505542ad74'),
}

def fetch(name):
    source, expected = PACKAGES[name]
    dest = (CACHE if name in ('ecj.jar','jre.zip','wv.zip') else ENGINE) / name
    if dest.exists() and sha256(dest.read_bytes()).hexdigest() == expected:
        return
    url = source if source.startswith('https://') else MAVEN + source
    for attempt in range(3):
        try:
            print('Downloading', name, flush=True)
            with urlopen(url, timeout=90) as response:
                data = response.read()
            if sha256(data).hexdigest() != expected:
                raise ValueError('SHA-256 mismatch for ' + name)
            dest.write_bytes(data)
            return
        except OSError:
            if attempt == 2:
                raise
            sleep(2)

def setup():
    CACHE.mkdir(exist_ok=True)
    with ThreadPoolExecutor(4) as pool:
        list(pool.map(fetch, PACKAGES))
    with ZipFile(CACHE / 'jre.zip') as z:
        z.extractall(ENGINE)
    with ZipFile(CACHE / 'wv.zip') as z:
        for entry in ['runtimes/win-x64/native/WebView2Loader.dll','LICENSE.txt','NOTICE.txt']:
            filename = 'WebView2-' + entry if entry.endswith('.txt') else Path(entry).name
            (ENGINE/filename).write_bytes(z.read(entry))
    jars = ';'.join(k for k in PACKAGES if k.endswith('.jar') and k!='ecj.jar')
    run([ENGINE/RUNTIME/'bin/java.exe','-jar',CACHE/'ecj.jar','-21','-encoding','UTF-8',
         '-cp',jars,'-d','.', 'Reader.java'], cwd=ENGINE, check=True)

if __name__ == '__main__':
    setup()
