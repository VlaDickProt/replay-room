//! Custom caption. All state belongs to the single Win32 UI thread.
use super::*;

// WS_CAPTION allows USER32 to paint a classic title directly over our client
// area while a modal dialog disables the owner, even with WM_NCPAINT handled.
// Keep native move/size and system commands but never create that caption.
pub const WINDOW_STYLE:u32 =
    0x80000000 | // WS_POPUP
    0x02000000 | // WS_CLIPCHILDREN (WebView2)
    0x00080000 | // WS_SYSMENU
    0x00040000 | // WS_THICKFRAME
    0x00020000 | // WS_MINIMIZEBOX
    0x00010000;  // WS_MAXIMIZEBOX

#[repr(C)]
struct Paint { dc:H, erase:i32, area:Rect, restore:i32, update:i32, reserved:[u8;32] }
#[repr(C)]
struct Track { size:u32, flags:u32, hwnd:H, hover:u32 }
#[repr(C)]
struct Monitor { size:u32, screen:Rect, work:Rect, flags:u32 }
#[link(name="user32")]
extern "system" {
    fn IsZoomed(w:H)->i32;
    fn GetDpiForWindow(w:H)->u32;
    fn LoadImageW(inst:H,name:W,kind:u32,width:i32,height:i32,flags:u32)->H;
    fn DrawIconEx(dc:H,x:i32,y:i32,icon:H,width:i32,height:i32,step:u32,brush:H,flags:u32)->i32;
    fn SendMessageW(w:H,msg:u32,a:usize,b:H)->H;
    fn ScreenToClient(w:H, pt:*mut i32)->i32;
    fn TrackMouseEvent(t:*mut Track)->i32;
    fn SetCapture(w:H)->H;
    fn ReleaseCapture()->i32;
    fn BeginPaint(w:H,p:*mut Paint)->H;
    fn EndPaint(w:H,p:*const Paint)->i32;
    fn FillRect(dc:H,r:*const Rect,b:H)->i32;
    fn DrawTextW(dc:H,s:W,len:i32,r:*mut Rect,f:u32)->i32;
    fn InvalidateRect(w:H,r:*const Rect,erase:i32)->i32;
    fn GetMonitorInfoW(m:H,p:*mut Monitor)->i32;
    fn MonitorFromWindow(w:H,flag:u32)->H;
    fn SetWindowPos(w:H,after:H,x:i32,y:i32,width:i32,height:i32,f:u32)->i32;
}
#[link(name="gdi32")]
extern "system" {
    fn CreateCompatibleDC(dc:H)->H;
    fn CreateCompatibleBitmap(dc:H,width:i32,height:i32)->H;
    fn SelectObject(dc:H,obj:H)->H;
    fn DeleteObject(obj:H)->i32;
    fn DeleteDC(dc:H)->i32;
    fn CreateSolidBrush(color:u32)->H;
    fn BitBlt(d:H,x:i32,y:i32,w:i32,h:i32,s:H,sx:i32,sy:i32,op:u32)->i32;
    fn SetBkMode(dc:H,m:i32)->i32;
    fn SetTextColor(dc:H,c:u32)->u32;
    fn CreateFontW(height:i32,width:i32,esc:i32,orient:i32,weight:i32,italic:u32,
        underline:u32,strike:u32,charset:u32,out:u32,clip:u32,quality:u32,pitch:u32,name:W)->H;
}



static mut MARK:H=0;
static mut BASE:u32=0x1e0b09;
static mut ACCENT:u32=0xffeaa1;
static mut SECTION:Option<String>=None;
static mut NAV:u8=0;
static mut HOVER:usize=0;
static mut PRESSED:usize=0;
const BACK:usize=1;
const NEXT:usize=2;
const OPEN:usize=3;
const STYLE:usize=4;
const MIN:usize=5;
const MAX:usize=6;
const CLOSE:usize=7;

fn mix(a:u32,b:u32,t:u32)->u32 {
    [0,8,16].iter().map(|&s| (((a>>s&255)*(100-t)+(b>>s&255)*t)/100)<<s).sum()
}
fn color(s:&str)->Option<u32> {
    if s.len()!=7 {return None}
    Some(u32::from_str_radix(s.strip_prefix('#')?,16).ok()?.swap_bytes()>>8)
}
fn rect(left:i32,top:i32,right:i32,bottom:i32)->Rect{ Rect{left,top,right,bottom} }
struct Bar { width:i32, h:i32, edge:i32, dpi:i32, max:bool }
impl Bar {
    unsafe fn new(w:H)->Self {
        let mut r=Rect::default();GetClientRect(w,&mut r);
        let max=IsZoomed(w)!=0;
        let dpi=(GetDpiForWindow(w) as i32).max(96);
        Self{width:r.right,h:(36*dpi+48)/96,edge:if max{0}else{(4*dpi+48)/96},dpi,max}
    }
    fn px(&self,n:i32)->i32{(n*self.dpi+48)/96}
    fn zone(&self,k:usize)->Rect {
        let x=|n| self.width-self.px(n);
        let (l,r)=match k {
            BACK=>(self.px(7),self.px(41)),
            NEXT=>(self.px(41),self.px(75)),
            OPEN=>(self.px(86),self.px(122)),
            STYLE=>(x(188),x(152)),
            MIN=>(x(138),x(92)), MAX=>(x(92),x(46)), CLOSE=>(x(46),self.width),
            _=>(0,0)
        };
        rect(l,0,r,self.h)
    }
    fn hit(&self,x:i32,y:i32)->usize{
        if y<0||y>=self.h{return 0}
        (BACK..=CLOSE).find(|&k|{let r=self.zone(k);x>=r.left&&x<r.right}).unwrap_or(0)
    }
}
pub unsafe fn bounds(w:H,r:&mut Rect) {
    let b=Bar::new(w);
    r.left=b.edge;r.right=(r.right-b.edge).max(r.left);
    r.top=b.h;r.bottom=(r.bottom-b.edge).max(r.top);
}
// Resource 101 contains all sizes. LR_SHARED retains the handles for this process.
pub unsafe fn app_icon(size:i32)->H {
    LoadImageW(GetModuleHandleW(std::ptr::null()),101 as W,1,size,size,0x8000)
}
unsafe fn install_icons(w:H) {
    let b=Bar::new(w);
    for (kind,size) in [(0,16),(1,32)] {
        let icon=app_icon(b.px(size));
        if icon!=0 { SendMessageW(w,0x80,kind,icon); } // WM_SETICON
    }
    MARK=app_icon(b.px(20));
}
pub unsafe fn init(w:H) {
    install_icons(w);
    let dwm=LoadLibraryW(wide("dwmapi.dll").as_ptr());
    if dwm!=0{
        let addr=GetProcAddress(dwm,b"DwmSetWindowAttribute\0".as_ptr());
        if addr!=0{
            let set:unsafe extern "system" fn(H,u32,*const i32,u32)->i32=mem::transmute(addr);
            set(w,20,&1,4);
        }
    }
    SetWindowPos(w,0,0,0,0,0,0x37); // Refresh the non-client area without moving.
}
pub unsafe fn refresh(w:H) {
    let b=Bar::new(w);
    InvalidateRect(w,&rect(0,0,b.width,b.h),0);
}
pub unsafe fn update(s:&str){
    if let Some((bg,fg))=s.strip_prefix("palette:").and_then(|v|v.split_once(':')){
        if let (Some(a),Some(b))=(color(bg),color(fg)){
            BASE=a;ACCENT=b;InvalidateRect(WINDOW,std::ptr::null(),0);
        }
    }else if let Some((nav,title))=s.strip_prefix("page:").and_then(|v|v.split_once(':')){
        NAV=nav.parse::<u8>().unwrap_or(0)&3;
        SECTION=Some(title.chars().take(36).collect());
        refresh(WINDOW);
    }
}
unsafe fn fill(dc:H,r:Rect,c:u32) {
    let brush=CreateSolidBrush(c);FillRect(dc,&r,brush);DeleteObject(brush);
}
unsafe fn font(name:&str,size:i32,weight:i32)->H{
    CreateFontW(-size,0,0,0,weight,0,0,0,1,0,0,5,0,wide(name).as_ptr())
}
unsafe fn label(dc:H,f:H,s:&str,c:u32,mut r:Rect,measure:bool)->i32{
    let old=SelectObject(dc,f);SetTextColor(dc,c);
    DrawTextW(dc,wide(s).as_ptr(),-1,&mut r,0x800|0x20|if measure{0x400}else{5});
    SelectObject(dc,old);r.right-r.left
}
unsafe fn enabled(k:usize)->bool{match k{BACK=>NAV&1!=0,NEXT=>NAV&2!=0,_=>true}}
unsafe fn draw(b:&Bar,dc:H){
    let px=|v| b.px(v);
    let bg=mix(BASE,ACCENT,3);
    let line=mix(bg,ACCENT,15);
    let muted=mix(bg,0xffffff,68);
    SetBkMode(dc,1);
    fill(dc,rect(0,0,b.width,b.h),bg);
    fill(dc,rect(0,b.h-1,b.width,b.h),line);
    for x in [px(80),b.width-px(145)]{fill(dc,rect(x,px(10),x+1,px(26)),line)}
    let icons=font("Segoe MDL2 Assets",px(14),400);
    let sys=font("Segoe MDL2 Assets",px(10),400);
    let glyphs=["","\u{e72b}","\u{e72a}","\u{e8e5}","\u{e790}","\u{e921}",
        if b.max{"\u{e923}"}else{"\u{e922}"},"\u{e8bb}"];
    for k in BACK..=CLOSE{
        let r=b.zone(k);
        let hover=HOVER==k&&enabled(k);
        if hover{
            let c=if k==CLOSE{if PRESSED==k{0x2a129c}else{0x2311d8}}
                else{mix(bg,ACCENT,if PRESSED==k{23}else{12})};
            fill(dc,r,c);
        }
        let c=if !enabled(k){mix(bg,muted,36)}else if hover{0xffffff}
            else if k==STYLE{ACCENT}else{muted};
        label(dc,if k>=MIN{sys}else{icons},glyphs[k],c,r,false);
    }
    DeleteObject(icons);DeleteObject(sys);
    let bold=font("Segoe UI",px(13),600);
    let plain=font("Segoe UI",px(13),400);
    let section=(&*(&raw const SECTION)).as_deref().unwrap_or("Dota 2");
    let title="Replay Room";
    let size=|f,s|label(dc,f,s,0,Rect::default(),true);
    let w=size(bold,title);
    let sub=size(plain,section);
    let extra=if w+sub+px(54)<b.width-px(390){sub+px(26)}else{0};
    let mut x=(b.width-w-extra-px(27))/2;
    if MARK!=0 {
        let side=px(20);
        DrawIconEx(dc,x,(b.h-side)/2,MARK,side,side,0,0,3);
        x+=px(27);
    }
    label(dc,bold,title,mix(ACCENT,0xffffff,84),rect(x,0,x+w,b.h),false);
    x+=w;
    if extra>0 {
        label(dc,plain,"/",mix(bg,ACCENT,45),rect(x,0,x+px(26),b.h),false);
        label(dc,plain,section,muted,rect(x+px(26),0,x+extra,b.h),false);
    }
    DeleteObject(bold);DeleteObject(plain);
}
unsafe fn paint(w:H){
    let mut p:Paint=mem::zeroed();let dest=BeginPaint(w,&mut p);
    let b=Bar::new(w);
    if b.edge>0{fill(dest,p.area,BASE)}
    if b.width>0&&p.area.top<b.h{
        let dc=CreateCompatibleDC(dest);
        let bmp=CreateCompatibleBitmap(dest,b.width,b.h);
        let old=SelectObject(dc,bmp);
        draw(&b,dc);
        BitBlt(dest,0,0,b.width,b.h,dc,0,0,0xcc0020);
        SelectObject(dc,old);DeleteObject(bmp);DeleteDC(dc);
    }
    EndPaint(w,&p);
}
unsafe fn command(w:H,k:usize){
    let action=match k{
        BACK=>"back",NEXT=>"next",OPEN=>"open",STYLE=>"style",
        _=>{
            let code=match k{MIN=>0xf020,MAX if IsZoomed(w)!=0=>0xf120,MAX=>0xf030,CLOSE=>0xf060,_=>return};
            PostMessageW(w,0x112,code,0);return
        }
    };
    send(format!("{{\"caption\":\"{action}\"}}"));
}
pub unsafe fn handle(w:H,msg:u32,a:usize,b:H)->Option<H>{
    let point=||[b as i16 as i32,(b>>16) as i16 as i32];
    match msg {
        0x83=>{ // WM_NCCALCSIZE: preserve the taskbar on every monitor.
            if IsZoomed(w)!=0&&a!=0{
                let mut m:Monitor=mem::zeroed();m.size=mem::size_of::<Monitor>() as u32;
                if GetMonitorInfoW(MonitorFromWindow(w,2),&mut m)!=0{*(b as *mut Rect)=m.work}
            }
        }
        0x84=>{
            let bar=Bar::new(w);
            let mut pt=point();ScreenToClient(w,pt.as_mut_ptr());let [x,y]=pt;
            if !bar.max{
                let mut r=Rect::default();GetClientRect(w,&mut r);
                let e=bar.edge;let c=bar.px(10);
                if y<e{return Some(if x<c{13}else if x>=r.right-c{14}else{12})}
                if y>=r.bottom-e{return Some(if x<c{16}else if x>=r.right-c{17}else{15})}
                if x<e{return Some(10)}if x>=r.right-e{return Some(11)}
            }
            return Some(if y<bar.h&&bar.hit(x,y)==0{2}else{1})
        }
        0xa3 if a==2=>command(w,MAX), // WM_NCLBUTTONDBLCLK on HTCAPTION
        0x86=>{ // WM_NCACTIVATE: the whole caption is painted by WM_PAINT.
            if a==0{HOVER=0;PRESSED=0}
            refresh(w);
            return Some(1)
        }
        0x0a=>{ // WM_ENABLE arrives when a modal dialog opens or closes.
            if a==0{HOVER=0;PRESSED=0}
            refresh(w);
            return None
        }
        0xae|0xaf|0x85=>{}
        0x14=>return Some(1),
        0xf=>paint(w),
        0x24=>{
            let min=(b as *mut i32).add(6);
            let bar=Bar::new(w);*min=bar.px(660);*min.add(1)=bar.px(450);
        }
        0x2e0=>{
            let r=*(b as *const Rect);
            SetWindowPos(w,0,r.left,r.top,r.right-r.left,r.bottom-r.top,0x14);
            install_icons(w);
            resize();refresh(w)
        }
        0x200|0x201|0x202=>{
            let [x,y]=point();let k=Bar::new(w).hit(x,y);
            if k!=HOVER{
                HOVER=k;refresh(w);
                let mut t=Track{size:mem::size_of::<Track>() as u32,flags:2,hwnd:w,hover:0};
                TrackMouseEvent(&mut t);
            }
            if msg==0x201&&k!=0&&enabled(k){PRESSED=k;SetCapture(w);refresh(w)}
            if msg==0x202&&PRESSED!=0{
                let old=PRESSED;PRESSED=0;ReleaseCapture();refresh(w);
                if old==k&&enabled(k){command(w,k)}
            }
        }
        0x2a3=>{HOVER=0;refresh(w)}
        0x215=>{PRESSED=0;refresh(w)}
        _=>return None,
    }
    Some(0)
}


