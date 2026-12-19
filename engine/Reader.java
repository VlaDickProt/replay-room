import skadistats.clarity.processor.entities.*;
import skadistats.clarity.processor.runner.*;
import skadistats.clarity.processor.reader.*;
import skadistats.clarity.source.MappedFileSource;
import skadistats.clarity.model.Entity;
import java.util.*;

@UsesEntities
public class Reader {
 Entity rules,players; Entity[] teams=new Entity[2]; String lastStats=""; String[] props={"m_iNetWorth","m_iLastHitCount","m_fStuns","m_fHealing","m_iObserverWardsPlaced","m_iSentryWardsPlaced","m_iCampsStacked","m_iWardsDestroyed","m_flHeroDamage","m_flTowerDamage"};
 Set<Integer> seen=new HashSet<>();
 String previous=""; int start=-1,last=-1;
 String[] keys=new String[10];
 public Reader(){for(int i=0;i<10;i++)keys[i]="m_vecPlayerTeamData.000"+i+".";}
 static int num(Entity e,String k){
  Object val=e.getProperty(k);return val instanceof Number n?n.intValue():0;
 }
 static int coord(Entity e,String s){
  return (num(e,"CBodyComponent.m_cell"+s)-128)*128+num(e,"CBodyComponent.m_vec"+s);
 }
 @OnTickEnd public void tick(Context c, boolean synthetic){
   if(synthetic)return;
   var es=c.getProcessor(Entities.class);
   if(rules==null||players==null){
    if(c.getTick()%15!=0)return;
    es.stream().forEach(e->{String n=e.getDtClass().getDtName();
     if(n.equals("CDOTAGamerulesProxy"))rules=e;
     if(n.equals("CDOTA_PlayerResource"))players=e;
    });
    if(rules==null||players==null)return;
   }
   if(start<0 && c.getTick()%3==0){
    String picks="";
    for(String key:keys) picks+=" "+(players.hasProperty(key+"m_nSelectedHeroID")?num(players,key+"m_nSelectedHeroID"):0);
    if(!picks.equals(previous)){
     System.out.println("P "+c.getTick()+" "+num(rules,"m_pGameRules.m_nHeroPickState")+picks);previous=picks;
    }
   }
   if(num(rules,"m_pGameRules.m_nGameState")!=5||Boolean.TRUE.equals(rules.getProperty("m_pGameRules.m_bGamePaused")))return;
   int t=c.getTick()-num(rules,"m_pGameRules.m_nTotalPausedTicks");
   if(start<0)start=t;
   int sec=(t-start+1)/30;
   if(sec<=last)return;last=sec;
   if(sec==0||sec==75){
    es.stream().forEach(e->{String n=e.getDtClass().getDtName();
     if((n.equals("CDOTA_BaseNPC_Tower")||n.equals("CDOTA_NeutralSpawner")||n.equals("CDOTA_BaseNPC_Fort"))&&seen.add(e.getIndex()))
      System.out.println("B "+num(e,"m_iTeamNum")+" "+coord(e,"X")+" "+coord(e,"Y")+" "+n);
    });
   }
   if(sec==0||teams[0]==null||teams[1]==null)es.stream().forEach(e->{
    String type=e.getDtClass().getDtName();
    if(type.equals("CDOTA_DataRadiant"))teams[0]=e;
    if(type.equals("CDOTA_DataDire"))teams[1]=e;
   });
   if(teams[0]!=null&&teams[1]!=null){
    StringBuilder stats=new StringBuilder("S "+sec);
    for(int id=0;id<10;id++){
     Entity group=teams[id/5];
     String prefix="m_vecDataTeam.000"+(id%5)+".";
     for(String prop:props)stats.append(' ').append(group.hasProperty(prefix+prop)?num(group,prefix+prop):0);
    }
    lastStats=stats.toString();
    if(sec%10==0)System.out.println(lastStats);
   }

   StringBuilder row=new StringBuilder("T "+sec);
   for(int i=0;i<10;i++){
    String key=keys[i];
    Entity e=players.hasProperty(key+"m_hSelectedHero")?es.getByHandle(num(players,key+"m_hSelectedHero")):null;
    if(e==null||!e.hasProperty("CBodyComponent.m_cellX")){row.append(" 0 0 0 0 0 0");continue;}
    if(sec==5)System.out.println("H "+i+" "+e.getDtClass().getDtName());
    row.append(" "+coord(e,"X")+" "+coord(e,"Y")+" "+(num(e,"m_lifeState")==0?Math.max(0,num(e,"m_iHealth")):0)+" "+num(players,key+"m_iKills")+" "+num(players,key+"m_iDeaths")+" "+num(players,key+"m_iAssists"));
   }
   System.out.println(row);
 }
 static String safe(String s){return s==null?"-":s.replace('\n',' ').replace('\r',' ').replace('\t',' ');}
 @skadistats.clarity.processor.gameevents.OnCombatLogEntry
 public void log(skadistats.clarity.model.CombatLogEntry e){
  int type=e.getType().getNumber();
  if(type==9){System.out.println("G "+e.getValue()+" "+e.getTimestamp());return;}
  if(type!=0&&type!=4&&type!=5&&type!=6&&type!=11&&type!=17)return;
  if(type==0&&(!e.hasTargetName()||(!e.isTargetHero()&&!e.isTargetBuilding()&&!e.getTargetName().contains("roshan")&&!e.getTargetName().contains("tower")&&!e.getTargetName().contains("rax"))))return;
  if((type==4||type==0)&&e.isTargetIllusion()||((type==5||type==6)&&(e.isAttackerIllusion()||e.isAbilityToggleOff())))return;
  String item=type==11?e.getValueName():e.hasInflictorName()?e.getInflictorName():"-";
  System.out.println("E\t"+type+"\t"+e.getTimestamp()+"\t"+safe(e.hasAttackerName()?e.getAttackerName():"-")+"\t"+safe(e.hasTargetName()?e.getTargetName():"-")+"\t"+safe(item)+"\t"+e.getValue()+"\t"+e.getTargetTeam());
 }
 public static void main(String[] args)throws Exception{
  var info=skadistats.clarity.Clarity.infoForFile(args[0]);
  var dota=info.getGameInfo().getDota();
  System.out.println("M "+dota.getMatchId()+" "+dota.getGameWinner()+" "+info.getPlaybackTicks());
  for(var p:dota.getPlayerInfoList())System.out.println("U\t"+p.getGameTeam()+"\t"+safe(p.getHeroName())+"\t"+safe(p.getPlayerName()));
  try(var src=new MappedFileSource(args[0])){Reader obj=new Reader();new SimpleRunner(src).runWith(obj);System.out.println(obj.lastStats);}
 }
}

