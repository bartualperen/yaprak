package app.yaprak;
import android.content.Context;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

// Display only a daily count. Always open the app to confirm a dose.
public class WHealth extends Wid {
 boolean focus(){return false;}
 RemoteViews make(Context c,int id,int w,int h){
  RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.w_note);
  bg(c,v);txt(c,v,R.id.t,false);txt(c,v,R.id.s,true);
  v.setViewVisibility(R.id.next,View.GONE);
  JSONObject info=Data.w(c);
  String detail;
  boolean compact=w<160||h<110;
  if(focus()){
   long end=info.optLong("clockEnd");
   detail=end>System.currentTimeMillis()?(info.optBoolean("breakTime")?"Mola":"Odak")+" · "+new SimpleDateFormat("HH:mm",Locale.US).format(new Date(end))+" bitiş":"Sayacı aç";
   if(compact&&end>System.currentTimeMillis())detail=new SimpleDateFormat("HH:mm",Locale.US).format(new Date(end));
   if(!compact&&h>=144&&info.optInt("focusMin")>0&&new SimpleDateFormat("yyyy-MM-dd",Locale.US).format(new Date()).equals(info.optString("doseDate")))
    detail+="\nBugün "+info.optInt("focusMin")+" dk odak";
  }else{
   String today=new SimpleDateFormat("yyyy-MM-dd",Locale.US).format(new Date());
   detail=today.equals(info.optString("doseDate"))?"Bugün bekleyen doz: "+info.optInt("waiting")+"\nSon durum için aç":"Günün planını aç";
  }
  if(!focus()&&compact&&new SimpleDateFormat("yyyy-MM-dd",Locale.US).format(new Date()).equals(info.optString("doseDate")))
   detail=info.optInt("waiting")+" bekliyor";
  if(h<90)v.setTextViewTextSize(R.id.s,android.util.TypedValue.COMPLEX_UNIT_SP,12);
  v.setTextViewText(R.id.t,focus()?"Odaklan":"İlaçlar");
  v.setTextViewText(R.id.s,detail);
  v.setOnClickPendingIntent(R.id.tap,go(c,focus()?"{\"go\":\"view\",\"v\":\"focus\"}":"{\"go\":\"doses\"}"));
  return v;
 }
}
