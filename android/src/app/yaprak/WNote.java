package app.yaprak;
import android.appwidget.*;import android.content.*;import android.view.View;import android.widget.RemoteViews;import org.json.*;
public class WNote extends Wid{
 @Override public void onReceive(Context c,Intent i){if("nn".equals(i.getAction())){int id=i.getIntExtra("id",0);sp(c).edit().putInt("n"+id,sp(c).getInt("n"+id,0)+1).apply();upd(c,AppWidgetManager.getInstance(c),id);}else super.onReceive(c,i);}
 RemoteViews make(Context c,int id,int w,int h){RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.w_note);JSONArray a=Data.w(c).optJSONArray("notes");int n=a==null?0:a.length();
  if(n==0){bg(c,v);txt(c,v,R.id.t,false);txt(c,v,R.id.s,true);v.setTextViewText(R.id.t,"Not");v.setTextViewText(R.id.s,"Dokun ve ilk notunu yaz.");v.setViewVisibility(R.id.next,View.GONE);v.setOnClickPendingIntent(R.id.tap,go(c,"{\"go\":\"note\",\"k\":\"text\"}"));return v;}
  JSONObject o=a.optJSONObject(sp(c).getInt("n"+id,0)%n);String cl=o.optString("c");v.setTextViewText(R.id.t,o.optString("t"));v.setTextViewText(R.id.s,o.optString("x"));v.setViewVisibility(R.id.next,n>1?View.VISIBLE:View.GONE);
  if(cl.isEmpty()){bg(c,v);txt(c,v,R.id.t,false);txt(c,v,R.id.s,true);txt(c,v,R.id.nx,true);}else{int k=Data.col(cl,-1);v.setInt(R.id.bg,"setColorFilter",k);v.setTextColor(R.id.t,0xff14171f);v.setTextColor(R.id.s,0xff3d4250);v.setTextColor(R.id.nx,0xff3d4250);}
  v.setInt(R.id.s,"setMaxLines",Math.max(1,(h-60)/20));v.setOnClickPendingIntent(R.id.tap,go(c,"{\"go\":\"open\",\"id\":\""+o.optString("i")+"\"}"));v.setOnClickPendingIntent(R.id.next,self(c,"nn",id));v.setContentDescription(R.id.next,"Sonraki not");return v;}}
