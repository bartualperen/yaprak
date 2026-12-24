package app.yaprak;
import android.content.*;import android.graphics.*;import android.util.Base64;import java.io.*;import java.nio.charset.StandardCharsets;import java.text.*;import java.util.*;import org.json.*;
/** Web uygulamasının bıraktığı anlık görüntü ve bekleyen işlemler. */
final class Data{
 static final Object LOCK=new Object();
 static File f(Context c,String n){return new File(c.getFilesDir(),n);}
 static String read(Context c,String n){synchronized(LOCK){File f=f(c,n);if(!f.exists())return null;try{FileInputStream i=new FileInputStream(f);try{ByteArrayOutputStream o=new ByteArrayOutputStream();byte[] b=new byte[32768];int k;while((k=i.read(b))>0)o.write(b,0,k);return o.toString("UTF-8");}finally{i.close();}}catch(IOException e){return null;}}}
 static void write(Context c,String n,String s){synchronized(LOCK){try{File t=f(c,n+".tmp");FileOutputStream o=new FileOutputStream(t);try{o.write(s.getBytes(StandardCharsets.UTF_8));}finally{o.close();}if(!t.renameTo(f(c,n))){f(c,n).delete();t.renameTo(f(c,n));}}catch(IOException e){android.util.Log.e("Yaprak","yaz",e);}}}
 static JSONObject obj(Context c,String n){String s=read(c,n);try{return s==null?new JSONObject():new JSONObject(s);}catch(JSONException e){return new JSONObject();}}
 static JSONArray arr(Context c,String n){String s=read(c,n);try{return s==null?new JSONArray():new JSONArray(s);}catch(JSONException e){return new JSONArray();}}
 private static JSONObject W;private static long wm;
 static JSONObject w(Context c){synchronized(LOCK){long m=f(c,"w.json").lastModified();if(W==null||m!=wm){W=obj(c,"w.json");wm=m;}return W;}}
 static void saveW(Context c,JSONObject o){synchronized(LOCK){write(c,"w.json",o.toString());W=o;wm=f(c,"w.json").lastModified();}}
 /** Bildirimde veya widget'ta işaretlenen kayıt: görüntüye hemen yansır, uygulama açılınca gerçek kayda işlenir. */
 static void act(Context c,String op,String id,String s){synchronized(LOCK){try{JSONArray p=arr(c,"pending.json");p.put(new JSONObject().put("op",op).put("id",id).put("s",s==null?"":s));write(c,"pending.json",p.toString());
   JSONObject w=w(c);JSONObject d=w.optJSONObject("days");if(d!=null&&s!=null){JSONArray a=d.optJSONArray(s);if(a!=null)for(int i=0;i<a.length();i++){JSONObject x=a.getJSONObject(i);if(id.equals(x.optString("i")))x.put("d",1);}}
   for(String k:new String[]{"late","free"}){JSONArray a=w.optJSONArray(k),n=new JSONArray();if(a==null)continue;for(int i=0;i<a.length();i++)if(!id.equals(a.getJSONObject(i).optString("i")))n.put(a.get(i));w.put(k,n);}
   saveW(c,w);for(String n:new String[]{"alarms.json","extra.json"}){JSONArray a=arr(c,n),o=new JSONArray();for(int i=0;i<a.length();i++){JSONObject x=a.getJSONObject(i);if(id.equals(x.optString("rec"))&&(n.equals("extra.json")||x.optString("id").contains("|"+s+"|")))continue;o.put(x);}write(c,n,o.toString());}
  }catch(JSONException e){android.util.Log.e("Yaprak","act",e);}}
  MainActivity.poke();Wid.all(c);}
 // tarih
 static String ds(Calendar c){return String.format(Locale.US,"%04d-%02d-%02d",c.get(Calendar.YEAR),c.get(Calendar.MONTH)+1,c.get(Calendar.DAY_OF_MONTH));}
 static Calendar cal(){Calendar c=Calendar.getInstance();c.set(Calendar.HOUR_OF_DAY,12);c.set(Calendar.MINUTE,0);c.set(Calendar.SECOND,0);c.set(Calendar.MILLISECOND,0);return c;}
 static Calendar pd(String s){Calendar c=cal();c.set(Integer.parseInt(s.substring(0,4)),Integer.parseInt(s.substring(5,7))-1,Integer.parseInt(s.substring(8,10)));return c;}
 static String add(String s,int n){Calendar c=pd(s);c.add(Calendar.DAY_OF_MONTH,n);return ds(c);}
 static String today(){return ds(cal());}
 static int diff(String a,String b){return (int)Math.round((pd(b).getTimeInMillis()-pd(a).getTimeInMillis())/864e5);}
 static final String[] AY={"Ocak","Şubat","Mart","Nisan","Mayıs","Haziran","Temmuz","Ağustos","Eylül","Ekim","Kasım","Aralık"},GUN={"Pazar","Pazartesi","Salı","Çarşamba","Perşembe","Cuma","Cumartesi"},GK={"Paz","Pzt","Sal","Çar","Per","Cum","Cmt"};
 static int dow(String s){return pd(s).get(Calendar.DAY_OF_WEEK)-1;}
 static String fmt(String s){Calendar c=pd(s);return c.get(Calendar.DAY_OF_MONTH)+" "+AY[c.get(Calendar.MONTH)];}
 static String rel(String s){int n=diff(today(),s);return n==0?"Bugün":n==1?"Yarın":n==-1?"Dün":n>1&&n<7?GUN[dow(s)]:fmt(s);}
 static JSONArray day(Context c,String d){JSONObject o=w(c).optJSONObject("days");JSONArray a=o==null?null:o.optJSONArray(d);return a==null?new JSONArray():a;}
 static JSONArray hol(Context c,String d){JSONObject o=w(c).optJSONObject("hol");return o==null?null:o.optJSONArray(d);}
 static boolean red(Context c,String d){JSONArray h=hol(c,d);return dow(d)==0||h!=null&&h.optInt(1)==1;}
 private static final Map<String,Bitmap> LG=new HashMap<String,Bitmap>();
 static Bitmap logo(Context c,String id){if(id==null||id.isEmpty())return null;Bitmap b=LG.get(id);if(b!=null)return b;JSONObject o=w(c).optJSONObject("logos");String s=o==null?"":o.optString(id,"");if(s.isEmpty()||s.equals("null"))return null;byte[] x=Base64.decode(s,0);b=BitmapFactory.decodeByteArray(x,0,x.length);LG.put(id,b);return b;}
 static int col(String s,int d){try{return Color.parseColor(s);}catch(Exception e){return d;}}
 static JSONObject opt(Context c){JSONObject o=w(c).optJSONObject("opt");return o==null?new JSONObject():o;}
}
