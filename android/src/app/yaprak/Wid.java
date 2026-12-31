package app.yaprak;
import android.app.*;import android.appwidget.*;import android.content.*;import android.content.res.Configuration;import android.graphics.*;import android.net.Uri;import android.os.*;import android.util.*;import android.view.View;import android.widget.RemoteViews;import java.util.*;import org.json.*;
/** Bütün widget'ların ortak kodu */
abstract class Wid extends AppWidgetProvider{
 static final Class<?>[] K={WMonth.class,WLeaf.class,WAgenda.class,WPay.class,WNote.class,WFocus.class,WHealth.class,WQuick.class};
 abstract RemoteViews make(Context c,int id,int w,int h);
 @Override public void onUpdate(Context c,AppWidgetManager m,int[] ids){for(int i:ids)upd(c,m,i);}
 @Override public void onAppWidgetOptionsChanged(Context c,AppWidgetManager m,int id,Bundle o){upd(c,m,id);}
 @Override public void onDeleted(Context c,int[] ids){SharedPreferences.Editor e=sp(c).edit();for(int i:ids)e.remove("m"+i).remove("md"+i).remove("n"+i);e.apply();}
 @Override public void onEnabled(Context c){Alarms.midnight(c);}
 static SharedPreferences sp(Context c){return c.getSharedPreferences("w",0);}
 void upd(Context c,AppWidgetManager m,int id){Bundle o=m.getAppWidgetOptions(id);boolean land=c.getResources().getConfiguration().orientation==Configuration.ORIENTATION_LANDSCAPE;
  int w=o.getInt(land?AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH:AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH),h=o.getInt(land?AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT:AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT);
  if(w<=0||h<=0){AppWidgetProviderInfo f=m.getAppWidgetInfo(id);float d=c.getResources().getDisplayMetrics().density;w=f==null?280:(int)(f.minWidth/d);h=f==null?280:(int)(f.minHeight/d);}
  try{m.updateAppWidget(id,make(c,id,w,h));}catch(RuntimeException e){Log.e("Yaprak","widget",e);}}
 static void all(Context c){AppWidgetManager m=AppWidgetManager.getInstance(c);if(m==null)return;for(Class<?> k:K){int[] ids=m.getAppWidgetIds(new ComponentName(c,k));if(ids==null||ids.length==0)continue;try{((Wid)k.newInstance()).onUpdate(c,m,ids);}catch(Exception e){Log.e("Yaprak","widget",e);}if(k==WAgenda.class||k==WPay.class)m.notifyAppWidgetViewDataChanged(ids,R.id.list);}}
 // ---- tıklamalar
 static PendingIntent go(Context c,String route){Intent i=new Intent(c,MainActivity.class).setAction("app.yaprak.R").setData(Uri.parse("w:"+route)).putExtra("route",route).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP);return PendingIntent.getActivity(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
 static String day(String d){return "{\"go\":\"day\",\"d\":\""+d+"\"}";}
 static String nw(String k,String d){return "{\"go\":\"new\",\"k\":\""+k+"\""+(d==null?"":",\"d\":\""+d+"\"")+"}";}
 PendingIntent self(Context c,String a,int id){Intent i=new Intent(c,getClass()).setAction(a).setData(Uri.parse("w:"+id)).putExtra("id",id);return PendingIntent.getBroadcast(c,0,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);}
 // ---- tema: "auto" ise iki resim de verilir, açık/koyu düzeni ana ekran seçer
 static String theme(Context c){return Data.opt(c).optString("theme","auto");}
 static boolean night(Context c){String t=theme(c);return t.equals("dark")||t.equals("auto")&&(c.getResources().getConfiguration().uiMode&Configuration.UI_MODE_NIGHT_MASK)==Configuration.UI_MODE_NIGHT_YES;}
 interface P{void draw(Draw d,float w,float h);}
 static void paint(Context c,RemoteViews v,int w,int h,P f){DisplayMetrics m=c.getResources().getDisplayMetrics();float d=m.density;boolean two=theme(c).equals("auto");float lim=1.2f*m.widthPixels*m.heightPixels/(two?2:1),px=w*d*h*d;if(px>lim)d*=(float)Math.sqrt(lim/px);
  Bitmap a=one(c,w,h,d,two?false:night(c),f),b=two?one(c,w,h,d,true,f):a;v.setImageViewBitmap(R.id.day,a);v.setImageViewBitmap(R.id.night,b);}
 static Bitmap one(Context c,int w,int h,float d,boolean n,P f){Bitmap b=Bitmap.createBitmap(Math.max(1,(int)(w*d)),Math.max(1,(int)(h*d)),Bitmap.Config.ARGB_8888);f.draw(new Draw(c,new Canvas(b),d,n),b.getWidth(),b.getHeight());return b;}
 static void col(Context c,RemoteViews v,int id,String m,int day,int night){if(Build.VERSION.SDK_INT>=31&&theme(c).equals("auto"))v.setColorInt(id,m,day,night);else v.setInt(id,m,night(c)?night:day);}
 static void txt(Context c,RemoteViews v,int id,boolean mute){col(c,v,id,"setTextColor",mute?0xff5a6070:0xff14171f,mute?0xffa3a9b8:0xffeceef2);}
 static void bg(Context c,RemoteViews v){col(c,v,R.id.bg,"setColorFilter",0xffffffff,0xff1a1c22);v.setInt(R.id.bg,"setImageAlpha",Data.opt(c).optInt("alpha",100)*255/100);}
}
