"""Build the Rust host and its Win32 icon resources without an external resource compiler.

    python tools/build.py
"""
from ctypes import WinDLL, WinError, byref, c_void_p, c_uint, c_int, c_ushort, c_wchar_p, get_last_error
from pathlib import Path
import os
import struct
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
RUST = Path(os.environ.get('REPLAY_RUST', ROOT/'tools/rust'))
NATIVE = ROOT/'native'

def bind(dll, name, result, *args):
    f = getattr(dll, name)
    f.restype, f.argtypes = result, args
    return f

def check(ok):
    if not ok:
        raise WinError(get_last_error())

def write_icon(target):
    resource = (NATIVE/'replay.ico').read_bytes()
    reserved, kind, count = struct.unpack_from('<HHH', resource)
    assert (reserved,kind)==(0,1) and 1 <= count <= 50
    k = WinDLL("kernel32", use_last_error=True)
    begin = bind(k,"BeginUpdateResourceW", c_void_p, c_wchar_p,c_int)
    update = bind(k,"UpdateResourceW", c_int, c_void_p,c_void_p,c_void_p,c_ushort,c_void_p,c_uint)
    end = bind(k,"EndUpdateResourceW", c_int, c_void_p,c_int)
    handle = begin(str(target), False)
    check(handle)
    group = bytearray(resource[:6])
    try:
        for i in range(count):
            off = 6+16*i
            length, start = struct.unpack_from('<II',resource,off+8)
            data = resource[start:start+length]
            assert len(data)==length and length>0
            check(update(handle,3,i+1,0,data,length)) # RT_ICON
            group.extend(resource[off:off+12])
            group.extend(struct.pack('<H',i+1))
        check(update(handle,14,101,0,bytes(group),len(group))) # RT_GROUP_ICON
    except BaseException:
        end(handle,True)
        raise
    check(end(handle,False))
    # Verify both the resource table and the Shell's big and small icon paths.
    extract = bind(WinDLL("shell32",use_last_error=True), "ExtractIconExW", c_uint,
                   c_wchar_p,c_int,c_void_p,c_void_p,c_uint)
    destroy = bind(WinDLL("user32",use_last_error=True), "DestroyIcon", c_int, c_void_p)
    large,small = c_void_p(),c_void_p()
    extract(str(target),0,byref(large),byref(small),1)
    check(large.value and small.value)
    destroy(large)
    destroy(small)
    print(f"Embedded {count} sizes; Windows Shell extracted both icons.")

def build(dest):
    if dest.suffix.lower()!='.exe':
        raise ValueError("Provide the destination .exe path")
    env=os.environ.copy()
    env['PATH']=os.pathsep.join([str(RUST/'bin'),str(RUST/'lib/rustlib/x86_64-pc-windows-gnu/bin/self-contained'),env["PATH"]])
    with tempfile.TemporaryDirectory(dir=ROOT) as temp:
        target = Path(temp)/'ReplayRoom.exe'
        flags=['-C','link-self-contained=yes'] if (RUST/'bin/rustc.exe').exists() else []
        compiler = RUST/'bin/rustc.exe' if flags else 'rustc.exe'
        subprocess.run([compiler,'--edition=2021','-O',*flags,
                        '-C','strip=symbols',NATIVE/'main.rs','-o',target],env=env,check=True)
        write_icon(target)
        target.replace(dest)
    print(dest)

if __name__=="__main__":
    build(Path(sys.argv[1]).resolve() if len(sys.argv)>1 else ROOT/'ReplayRoom.exe')

