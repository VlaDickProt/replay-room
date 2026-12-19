#![windows_subsystem="windows"]
mod engine;
mod chrome;
use engine::quote;
use std::{ptr::null_mut,mem,fs,path::{Path,PathBuf},io::BufReader,process::{Command,Stdio},os::windows::{process::CommandExt,ffi::OsStrExt},ffi::{OsStr,OsString},sync::atomic::{AtomicBool,Ordering}};
use std::os::windows::ffi::OsStringExt;
type H=isize;
type W=*const u16;
#[repr(C)]#[derive(Default,Copy,Clone)]struct Rect{left:i32,top:i32,right:i32,bottom:i32}
#[repr(C)]struct Class{style:u32,proc:unsafe extern "system" fn(H,u32,usize,H)->H,cls:i32,win:i32,instance:H,icon:H,cursor:H,brush:H,menu:W,name:W}
#[repr(C)]struct Dialog{size:u32,owner:H,instance:H,filter:W,cf:W,cap:u32,idx:u32,file:*mut u16,len:u32,title_buf:W,title_cap:u32,folder:W,title:W,flags:u32,offset:u16,ext:u16,default_ext:W,custom:H,hook:H,template:W,res:H,rd:u32,flags_ex:u32}
#[link(name="user32")]extern "system"{
 fn RegisterClassW(c:*const Class)->u16;
 fn CreateWindowExW(e:u32,c:W,t:W,s:u32,x:i32,y:i32,w:i32,h:i32,p:H,m:H,i:H,a:H)->H;
 fn ShowWindow(w:H,n:i32)->i32;
 fn GetMessageW(m:*mut u8,h:H,a:u32,b:u32)->i32;
 fn TranslateMessage(m:*mut u8)->i32;fn DispatchMessageW(m:*mut u8)->H;
 fn DefWindowProcW(w:H,m:u32,a:usize,b:H)->H;
 fn PostQuitMessage(n:i32);fn PostMessageW(w:H,m:u32,a:usize,b:H)->i32;
 fn GetClientRect(w:H,r:*mut Rect)->i32;
 fn LoadCursorW(inst:H,name:W)->H;
 fn SetProcessDpiAwarenessContext(c:H)->i32;
 fn MessageBoxW(w:H,s:W,t:W,flags:u32)->i32;
 fn GetSystemMetrics(i:i32)->i32;
}
#[link(name="kernel32")]extern "system"{fn GetModuleHandleW(s:W)->H;fn LoadLibraryW(p:W)->H;fn GetProcAddress(m:H,s:*const u8)->H;}
#[link(name="ole32")]extern "system"{fn CoInitializeEx(p:H,f:u32)->i32;fn CoTaskMemFree(p:*mut u16);}
#[link(name="comdlg32")]extern "system"{fn GetOpenFileNameW(p:*mut Dialog)->i32;}
fn wide(s:impl AsRef<OsStr>)->Vec<u16>{s.as_ref().encode_wide().chain([0]).collect()}
fn root()->PathBuf{std::env::current_exe().unwrap().parent().unwrap().to_path_buf()}
fn warn(s:&str){unsafe{MessageBoxW(0,wide(s).as_ptr(),wide("Replay Room").as_ptr(),16);}}
static mut WINDOW:H=0;
static mut CTRL:H=0;
static mut VIEW:H=0;
static BUSY:AtomicBool=AtomicBool::new(false);
unsafe fn method(this:H,i:usize)->H{*(*(this as *const *const H)).add(i)}
macro_rules! com{($o:expr,$i:expr, $($x:expr),*)=>{{let f=mem::transmute::<H,unsafe extern "system" fn(H,$(com!(@ty $x)),*)->i32>(method($o,$i));f($o,$($x as H),*)}};(@ty $x:expr)=>{H}}
#[repr(C)]struct Handler{vt:*const H}
unsafe extern "system" fn query(p:H,_:H,out:*mut H)->i32{*out=p;0}
unsafe extern "system" fn keep(_:H)->u32{2}
fn handler(cb:unsafe extern "system" fn(H,H,H)->i32)->H{
 let vt=Box::leak(Box::new([query as H,keep as H,keep as H,cb as H]));
 Box::into_raw(Box::new(Handler{vt:vt.as_ptr()})) as H
}
unsafe fn resize(){
 if CTRL!=0{let mut rect=Rect::default();GetClientRect(WINDOW,&mut rect);chrome::bounds(WINDOW,&mut rect);
 let f:unsafe extern "system" fn(H,Rect)->i32=mem::transmute(method(CTRL,6));f(CTRL,rect);}
}
unsafe extern "system" fn env_ready(_:H,hr:H,env:H)->i32{
 if (hr as i32)<0||env==0{warn("Не удалось запустить WebView2.");return 0}
 com!(env,3,WINDOW,handler(view_ready));0
}
unsafe extern "system" fn view_ready(_:H,hr:H,ctrl:H)->i32{
 if (hr as i32)<0||ctrl==0{warn("Окно приложения недоступно.");return 0}
 CTRL=ctrl;com!(CTRL,1,);com!(CTRL,25,&raw mut VIEW);
 if VIEW==0{warn("Не найден интерфейс WebView2.");return 0}
 resize();com!(CTRL,4,1);
 let mut token=0i64;com!(VIEW,34,handler(message),&raw mut token);
 let url=file_url();com!(VIEW,5,wide(url).as_ptr());0
}
fn file_url()->String{format!("file:///{}",root().join("ui/index.html").to_string_lossy().replace('\\',"/").replace('%',"%25").replace('#',"%23").replace(' ',"%20"))}
unsafe fn read_com(arg:H,idx:usize)->String{
 let mut value:*mut u16=null_mut();com!(arg,idx,&raw mut value);
 if value.is_null(){return String::new()}
 let mut size=0;while *value.add(size)!=0{size+=1}
 let out=String::from_utf16_lossy(std::slice::from_raw_parts(value,size));CoTaskMemFree(value);out
}
unsafe extern "system" fn message(_:H,_:H,args:H)->i32{
 let origin=read_com(args,3);
 if !origin.starts_with("file:///")||!origin.ends_with("/ui/index.html"){return 0}
 let text=read_com(args,5);
 if text=="ready"{send(library());}
 else if let Some(s)=text.strip_prefix("caption:"){chrome::update(s);}
 else if text=="pick"{std::thread::spawn(||send(replay_list()));}
 else if text=="browse"{PostMessageW(WINDOW,0x8101,0,0);}
 else if let Some(name)=text.strip_prefix("replay:"){
  if valid_demo(name) {start_analysis(Path::new(REPLAYS).join(name))}
  else{fail("Неверное имя записи.")}
 }
 else if let Some(id)=text.strip_prefix("open:"){
  if id.len()<=20&&id.bytes().all(|c|c.is_ascii_digit()){
   let path=root().join("library").join(format!("{id}.json"));
   std::thread::spawn(move||match fs::read_to_string(path){Ok(s)=>send(s),Err(_)=>fail("Не удалось открыть сохранённый матч.")});
  }
 }
 0
}
fn send(s:String){unsafe{
 let ptr=Box::into_raw(Box::new(s));if PostMessageW(WINDOW,0x8100,0,ptr as H)==0{drop(Box::from_raw(ptr))}
}}
fn fail(s:&str){send(format!("{{\"error\":{}}}",quote(s)))}
fn library()->String{
 let mut rows=vec![];
 if let Ok(files)=fs::read_dir(root().join("library")){for entry in files.flatten(){
 let path=entry.path();if path.extension()!=Some(OsStr::new("json")){continue}
 if let Some(id)=path.file_stem().and_then(OsStr::to_str).and_then(|s|s.parse::<u64>().ok()){rows.push(id)}
 }}
 rows.sort_unstable_by(|a,b|b.cmp(a));format!("{{\"library\":{:?}}}",rows)
}
fn run(path:&Path,notify:bool)->Result<String,String>{
 let base=root();let dir=base.join("engine");let jre=fs::read_dir(&dir).map_err(|_|"Нет папки engine")?.flatten().map(|e|e.path().join("bin/java.exe")).find(|p|p.is_file()).ok_or("Не найден встроенный модуль чтения демки")?;
 use std::io::Read;let mut magic=[0;8];fs::File::open(path).and_then(|mut f|f.read_exact(&mut magic)).map_err(|_|"Не удалось прочитать файл.")?;
 if &magic!=b"PBDEMS2\0"{return Err("Выбери распакованную демку Dota 2 в формате .dem.".into())}
 let mut child=Command::new(jre).current_dir(dir).args(["-Dstdout.encoding=UTF-8","-Xmx1024m","-cp",".;*","Reader"]).arg(path).stdout(Stdio::piped()).stderr(Stdio::null()).creation_flags(0x08000000).spawn().map_err(|_|"Ошибка запуска чтения демки")?;
 let input=BufReader::new(child.stdout.take().unwrap());
 let result=engine::parse(input,&base,|p|if notify{send(format!("{{\"progress\":{p}}}"))});
 if result.is_err(){let _=child.kill();}
 let status=child.wait().map_err(|_|"Сбой разбора")?;
 let (id,data)=result?;
 if !status.success(){return Err("Запись повреждена или её версия не поддерживается.".into())}
 let folder=base.join("library");let _=fs::create_dir_all(&folder);
 let tmp=folder.join(format!("{id}.{}.tmp",std::process::id()));
 if fs::write(&tmp,&data).and_then(|_|fs::rename(tmp,folder.join(format!("{id}.json")))).is_err()&&notify{send("{\"uncached\":true}".into())}
 Ok(data)
}
const REPLAYS:&str=r"C:\Program Files (x86)\Steam\steamapps\common\dota 2 beta\game\dota\replays";
fn valid_demo(name:&str)->bool{
 let path=Path::new(name);
 !name.contains([':', '/', '\\']) && path.file_name()==Some(OsStr::new(name))
    && path.extension().is_some_and(|ext|ext.eq_ignore_ascii_case("dem"))
}
fn replay_list()->String{
 let mut rows=Vec::new();
 if let Ok(files)=fs::read_dir(REPLAYS){
  for file in files.flatten(){
   let Ok(name)=file.file_name().into_string() else{continue};
   if !valid_demo(&name){continue}
   let Ok(meta)=file.metadata() else{continue};
   if !meta.is_file(){continue}
   let stamp=meta.modified().ok().and_then(|d|d.duration_since(std::time::UNIX_EPOCH).ok())
       .map(|d|d.as_secs()).unwrap_or_default();
   rows.push((stamp,format!("[{},{},{}]",quote(&name),meta.len(),stamp)));
  }
 }
 rows.sort_unstable_by(|a,b|b.cmp(a));
 format!("{{\"replays\":[{}]}}",rows.into_iter().map(|(_,row)|row).collect::<Vec<_>>().join(","))
}
unsafe fn choose(){
 if BUSY.load(Ordering::Acquire){return}
 let mut buf=vec![0u16;32768];let mut d:Dialog=mem::zeroed();
 let filter=wide("Dota 2 (*.dem)\0*.dem\0\0");let folder=wide(REPLAYS);
 d.size=mem::size_of::<Dialog>() as u32;d.owner=WINDOW;d.file=buf.as_mut_ptr();d.len=32768;d.filter=filter.as_ptr();d.folder=folder.as_ptr();d.flags=0x1000|0x800|8|0x80000;
 if GetOpenFileNameW(&mut d)==0{return}
 let path=PathBuf::from(OsString::from_wide(&buf[..buf.iter().position(|x|*x==0).unwrap_or(0)]));
 start_analysis(path)
}
fn start_analysis(path:PathBuf){
 if BUSY.swap(true,Ordering::AcqRel){return}
 send("{\"progress\":1}".into());
 std::thread::spawn(move||{
 let result=std::panic::catch_unwind(||run(&path,true));BUSY.store(false,Ordering::Release);
 match result{Ok(Ok(data))=>{send(library());send(data)},Ok(Err(e))=>fail(&e),Err(_)=>fail("Не удалось обработать эту запись. Открой другую демку.")}
 });
}
unsafe extern "system" fn proc_win(w:H,msg:u32,a:usize,b:H)->H{
 if let Some(result)=chrome::handle(w,msg,a,b){return result}
 match msg{
 5=>{if a!=1{resize();chrome::refresh(w)}},
 2=>{if CTRL!=0{com!(CTRL,24,);CTRL=0;VIEW=0}PostQuitMessage(0)},
 0x8101=>choose(),
 0x8100=>{let s=Box::from_raw(b as *mut String);if VIEW!=0{let data=wide(s.as_str());com!(VIEW,32,data.as_ptr());}},
 _=>return DefWindowProcW(w,msg,a,b)
 }0
}
fn main(){
 if let Some(path)=std::env::args_os().nth(1){
 let path=PathBuf::from(path);
 if path.extension()==Some(OsStr::new("dem")){
 if run(&path,false).is_err(){std::process::exit(2)}return}
 }
 unsafe{
 SetProcessDpiAwarenessContext(-4);CoInitializeEx(0,2);
 let inst=GetModuleHandleW(std::ptr::null());let name=wide("ReplayRoomNative");
 let c=Class{style:11,proc:proc_win,cls:0,win:0,instance:inst,icon:chrome::app_icon(GetSystemMetrics(11)),cursor:LoadCursorW(0,32512 as W),brush:0,menu:std::ptr::null(),name:name.as_ptr()};
 RegisterClassW(&c);
 let w=GetSystemMetrics(0);let h=GetSystemMetrics(1);
 WINDOW=CreateWindowExW(0,name.as_ptr(),wide("Replay Room    /    Dota 2").as_ptr(),chrome::WINDOW_STYLE,((w-1510)/2).max(40),((h-990)/2).max(20),(w-80).min(1510),(h-90).min(960),0,0,inst,0);
 if WINDOW==0{return}
 chrome::init(WINDOW);
 ShowWindow(WINDOW,if w<1500{3}else{5});
 let lib=LoadLibraryW(wide(root().join("engine/WebView2Loader.dll")).as_ptr());
 let addr=GetProcAddress(lib,b"CreateCoreWebView2EnvironmentWithOptions\0".as_ptr());
 if addr==0{warn("Проверь наличие WebView2Loader.dll в папке engine.");return}
 let create:unsafe extern "system" fn(H,W,H,H)->i32=mem::transmute(addr);
 let cache=PathBuf::from(std::env::var_os("LOCALAPPDATA").unwrap_or_default()).join("ReplayRoom/WebView");
 if create(0,wide(cache).as_ptr(),0,handler(env_ready))<0{warn("Не удалось открыть WebView2.");return}
 let mut msg=[0u64;8];let ptr=msg.as_mut_ptr()as *mut u8;while GetMessageW(ptr,0,0,0)>0{TranslateMessage(ptr);DispatchMessageW(ptr);}
 }
}

