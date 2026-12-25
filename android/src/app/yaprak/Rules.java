package app.yaprak;
import android.app.PendingIntent;import android.content.*;import android.net.*;import android.os.Build;import android.util.Log;import org.json.*;
/** "Wi-Fi'a bağlanınca" kuralları: uygulama kapalıyken de sistem haber verir. Ağ adına bakılmaz, konum izni istemez. */
final class Rules{
 static PendingIntent pi(Context c){return PendingIntent.getBroadcast(c,9,new Intent(c,Alarms.class).setAction("wifi"),PendingIntent.FLAG_UPDATE_CURRENT|(Build.VERSION.SDK_INT>=31?PendingIntent.FLAG_MUTABLE:0));}
 static void save(Context c,String j){if(j.equals(Data.read(c,"rules.json")))return;Data.write(c,"rules.json",j);arm(c);}
 static void arm(Context c){try{ConnectivityManager m=(ConnectivityManager)c.getSystemService(Context.CONNECTIVITY_SERVICE);PendingIntent p=pi(c);try{m.unregisterNetworkCallback(p);}catch(RuntimeException e){}if(Data.arr(c,"rules.json").length()==0)return;Wid.sp(c).edit().putLong("wf",System.currentTimeMillis()-7200000L+20000).apply();
   m.registerNetworkCallback(new NetworkRequest.Builder().addTransportType(NetworkCapabilities.TRANSPORT_WIFI).addCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET).build(),p);}catch(RuntimeException e){Log.w("Yaprak",e);}}
 /** Kural kurulduğu an zaten bağlıysa ve iki saat dolmadan yeniden haber vermez */
 static void wifi(Context c){long n=System.currentTimeMillis(),l=Wid.sp(c).getLong("wf",0);if(n-l<7200000L)return;Wid.sp(c).edit().putLong("wf",n).apply();JSONArray a=Data.arr(c,"rules.json");for(int i=0;i<a.length();i++)try{JSONObject r=a.getJSONObject(i);Alarms.show(c,new JSONObject().put("id",r.getString("id")+"|wifi|0").put("rec",r.getString("id")).put("k","rule").put("title",r.optString("title")).put("body","Wi-Fi’a bağlandın").put("go",r.optString("go")).put("at",n).put("style","normal"));}catch(JSONException e){}}
}
