use std::collections::{BTreeMap,HashMap};
use std::fmt::Write as _;
use std::io::BufRead;
use std::path::Path;
pub fn quote(s:&str)->String{
 let mut v=String::from("\"");
 for c in s.chars(){match c{'"'=>v.push_str("\\\""),'\\'=>v.push_str("\\\\"),'<'=>v.push_str("\\u003c"),'>' =>v.push_str("\\u003e"),c if c.is_control()=>v.push(' '),_=>v.push(c)}}
 v.push('"');v
}
fn number(s:&str)->i32{s.parse().unwrap_or(0)}
fn arr(v:Vec<String>)->String{format!("[{}]",v.join(","))}
fn norm(s:&str)->String{s.chars().filter(|c|c.is_ascii_alphanumeric()||*c=='_').take(120).collect()}
fn hero(s:&str)->(&'static str,i32,&'static str){
 for row in include_str!("heroes.tsv").lines(){
 let v:Vec<_>=row.split('\t').collect();
 if v[0]==s{return(v[2],number(v[1]),v[3])}
 }
 ("?",0,"")
}
fn best_roles(ratings:&[[f64;5]])->[usize;5]{
 fn next(a:&mut [usize;5],n:usize,r:&[[f64;5]],best:&mut(f64,[usize;5])){
 if n==5{let score=(0..5).map(|i|r[i][a[i]]).sum::<f64>();if score>best.0{*best=(score,*a)}return}
 for i in n..5{a.swap(n,i);next(a,n+1,r,best);a.swap(n,i)}
 }
 let mut best=(-100.,[0;5]);next(&mut[0,1,2,3,4],0,ratings,&mut best);best.1
}
fn axis(tags:&[&str],enemy:&[&str])->[f64;7]{
 let count=|a:&[&str],key:&str|a.iter().filter(|s|s.split(',').any(|k|k==key)).count() as f64;
 let cap=|k:&str|1.-0.42_f64.powf(count(tags,k));
 let ctrl=count(tags,"Disabler");
 [16.*cap("Disabler"),14.*cap("Initiator"),14.*cap("Durable"),12.*cap("Carry")+8.*cap("Nuker"),12.*cap("Support"),12.*cap("Pusher"),12.*(ctrl+1.)/(ctrl+count(enemy,"Escape")+2.)]
}
fn roles_and_scores(frames:&[Vec<[i32;3]>],stats:&BTreeMap<i32,Vec<i32>>,kda:&[[i32;3]],end:i32)->String{
 let mins=(end as f64/60.).max(1.);
 let last=stats.values().last().unwrap();
 let early=&stats.range(..=600).next_back().unwrap().1;
 let mut roles=vec![];let mut details=vec![];let mut shares=vec![];
 for b in [0,5]{
 let kills=kda[b..b+5].iter().map(|q|q[0]).sum::<i32>().max(1);
 let mut scores=[[0.;5];5];let mut weights=[[0.;7];5];
 for j in 0..5{
 let i=b+j;let mut lanes=[0.;3];let mut ticks=0_f64;
 for f in frames.iter().take(430).skip(60).step_by(5){
 let [x,y,h]=f[i];if h==0||(x+y).abs()>9000{continue}
 let delta=(x-y)*if b==0{1}else{-1};
 lanes[if delta.abs()<2500{1}else if delta>0{0}else{2}]+=1.;ticks+=1.;
 }
 let farm=(early[10*i+1] as f64/50.).min(1.4);
 for r in 0..5{scores[j][r]=3.*lanes[[0,1,2,2,0][r]]/ticks.max(1.)+if r<3{farm}else{-farm}}
 let s=&last[10*i..];let [k,d,a]=kda[i];
 let raw=[(k+a)as f64,1./(1.+d as f64*6./mins),s[8]as f64,s[9]as f64,s[2]as f64+s[3]as f64/180.,s[4]as f64+s[5]as f64*0.55+s[6]as f64*0.8+s[7]as f64*1.35,s[1]as f64];
 weights[j]=raw;
 let mut variants=Vec::new();
 for r in 0..5{
 let limits=[kills as f64*0.8,1.,mins*[910.,900.,730.,490.,360.][r],mins*[240.,165.,90.,45.,40.][r],mins*[1.,1.,1.5,1.2,1.2][r],mins*[0.24,0.24,0.28,0.8,0.95][r],mins*[10.,9.,7.,4.,3.][r]];
 let w=[[18,18,24,18,3,1,18],[23,16,27,12,8,1,13],[25,14,16,8,21,4,12],[26,12,12,3,23,22,2],[24,12,8,3,22,30,1]][r];
 let pts:Vec<_>=(0..7).map(|z|(raw[z]/limits[z]).clamp(0.,1.)*w[z]as f64).collect();
 variants.push(format!("[{:.1},{:?},{:?}]",pts.iter().sum::<f64>(),pts,w));
 }
 details.push(arr(variants));
 }
 roles.extend(best_roles(&scores));
 let mut alloc=[0_f64;5];
 for (c,w) in [25.,5.,23.,17.,14.,11.,5.].iter().enumerate(){
 let total=weights.iter().map(|a|a[c]).sum::<f64>();
 if total>0.{for j in 0..5{alloc[j]+=w*weights[j][c]/total}}
 }
 let sum=alloc.iter().sum::<f64>();let a=alloc.map(|v|1000.*v/sum);let mut scored=a.map(|v|v.floor()as i32);
 let mut indices=[0,1,2,3,4];indices.sort_by(|&i,&j|a[j].fract().total_cmp(&a[i].fract()));
 for i in indices.into_iter().take((1000-scored.iter().sum::<i32>())as usize){scored[i]+=1}
 shares.extend(scored)
 }
 format!("\"roles\":{:?},\"scores\":{},\"shares\":{:?}",roles,arr(details),shares)
}
pub fn parse(input:impl BufRead,base:&Path,progress:impl Fn(i32))->Result<(String,String),String>{
 let mut mid=String::new();let(mut winner,mut ticks,mut zero)=(0,0,0.);
 let mut players=vec![];let mut heroes=vec![];let mut ids=vec![];let mut tags=vec![];
 let mut frames=vec![];let mut stats=BTreeMap::new();let mut kda=vec![];
 let mut picks=vec![];let mut buildings=vec![];let mut events=vec![];
 let mut words=HashMap::<String,usize>::new();let mut keys=vec![];let mut prior=0;
 for line in input.lines(){
 let line=line.map_err(|_|"Ошибка чтения данных")?;
 if line.len()>64000{return Err("Некорректная запись".into())}
 if line.starts_with("E\t"){
 let e:Vec<_>=line.split('\t').collect();if e.len()!=8{continue}
 let mut id=|s:&str|*words.entry(s.to_string()).or_insert_with(||{keys.push(norm(s));keys.len()-1});
 let a=id(e[3]);let b=id(e[4]);let c=id(e[5]);
 events.push((e[2].parse::<f64>().unwrap_or(0.),number(e[1]),a,b,c,number(e[6]),number(e[7])));
 if events.len()>2000000{return Err("Слишком много событий".into())}
 continue
 }
 let v:Vec<_>=line.split_whitespace().collect();if v.len()<2{continue}
 let ns=|i:usize|v[i..].iter().map(|x|number(x)).collect::<Vec<_>>();
 match v[0]{
 "M" if v.len()==4=>{mid=v[1].parse::<u64>().map_err(|_|"Нет ID матча")?.to_string();winner=number(v[2]);ticks=number(v[3]);},
 "U" if v.len()>=3=>{
 if number(v[1])!=2+players.len() as i32/5{return Err("Поддерживаются обычные матчи 5 на 5".into())}
 let h=norm(v[2]);let (name,id,t)=hero(&h);tags.push(t);ids.push(id);
 let label=line.split('\t').nth(3).unwrap_or("");
 players.push(format!("[{},{},{}]",quote(&h),quote(if id==0{&h}else{name}),quote(label)));heroes.push(h);
 },
 "G" if v.len()==3&&v[1]=="5"=>zero=v[2].parse::<f64>().unwrap_or(0.),
 "P" if v.len()==13=>picks.push(ns(3)),
 "B" if v.len()==5=>buildings.push([number(v[1]),number(v[2]),number(v[3]),v[4].ends_with("Fort")as i32]),
 "S" if v.len()==102=>{stats.insert(number(v[1]),ns(2));},
 "T" if v.len()==62=>{
 let t=number(v[1]);if t<0||t>50000{return Err("Некорректное время демки".into())}
 let values=ns(2);let mut frame=vec![];kda.clear();
 for p in values.chunks_exact(6){frame.push([p[0],p[1],p[2]]);kda.push([p[3],p[4],p[5]])}
 while frames.len()<t as usize{frames.push(vec![[0,0,0];10])}frames.push(frame);
 let pc=(t*2700/ticks.max(1)+6).min(94);if pc>prior{progress(pc);prior=pc}
 },_=>{}
 }
 }
 if players.len()!=10||frames.len()<2||stats.is_empty()||stats.range(..=600).next().is_none()||events.is_empty()||mid.is_empty()||zero<=0.{return Err("Нет полных данных матча. Выбери завершённую запись Dota 2.".into())}
 progress(95);
 let end=frames.len() as i32-1;
 let mut stages=vec![];let mut past=0;
 for pick in picks.into_iter().chain(std::iter::once(ids.clone())){
 let side=|base:usize|(base..base+5).filter(|&j|ids[j]!=0&&pick[base..base+5].contains(&ids[j])).collect::<Vec<_>>();
 let (a,b)=(side(0),side(5));if a.len()!=b.len()||a.len()<=past{continue}past=a.len();
 let left=a.iter().map(|&i|tags[i]).collect::<Vec<_>>();let right=b.iter().map(|&i|tags[i]).collect::<Vec<_>>();
 let x=axis(&left,&right);let y=axis(&right,&left);let pct=100.*x.iter().sum::<f64>()/(x.iter().sum::<f64>()+y.iter().sum::<f64>());
 stages.push(format!("[{:?},{:?},{:.1},{:?},{:?}]",a,b,pct,x,y))
 }
 if ids.contains(&0){stages.clear()}
 let scores=roles_and_scores(&frames,&stats,&kda,end);
 let economy=stats.iter().map(|(t,s)|[*t,s.iter().step_by(10).take(5).sum::<i32>()-s.iter().step_by(10).skip(5).sum::<i32>()]).collect::<Vec<_>>();
 let mut ev=String::new();events.sort_by(|x,y|x.0.total_cmp(&y.0));
 for (t,k,a,b,c,val,team) in events{if !t.is_finite()||t-zero>end as f64+1.{continue}
 if !ev.is_empty(){ev.push(',')}let _=write!(ev,"[{:.2},{k},{a},{b},{c},{val},{team}]",t-zero);}
 let images=keys.iter().map(|key|{
 let file=if key.starts_with("item_recipe_"){"items/recipe".to_owned()}else if let Some(s)=key.strip_prefix("item_"){format!("items/{s}")}else if key.starts_with("npc_dota_hero_"){format!("heroes/{key}")}else{match key.as_str(){"ability_lamp_use"=>"spellicons/watcher_channel".to_owned(),"seasonal_dark_carnival_firework"=>"spellicons/consumables/dark_carnival_fireworks".to_owned(),_=>format!("spellicons/{key}")}};
 for path in [file,format!("spellicons/consumables/{key}")]{let f=format!("{path}.webp");if base.join("assets").join(&f).is_file(){return quote(&f)}}quote("")
 }).collect();
 let data=format!(r#"{{"id":"{mid}","end":{end},"winner":{winner},"players":{},"stages":{},"frames":{:?},"build":{:?},"kda":{:?},"stats":{:?},"economy":{:?},{scores},"keys":{},"images":{},"events":[{ev}]}}"#,arr(players),arr(stages),frames,buildings,kda,stats.values().last().unwrap(),economy,arr(keys.iter().map(|s|quote(s)).collect()),arr(images));
 Ok((mid,data))
}
