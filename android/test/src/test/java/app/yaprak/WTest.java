package app.yaprak;
import android.app.*;import android.content.*;import android.graphics.*;import android.os.Looper;import android.view.*;import android.widget.*;import java.io.*;import java.nio.file.Paths;import java.util.*;import org.json.*;import org.junit.*;import org.junit.runner.*;import org.robolectric.*;import org.robolectric.annotation.*;import org.robolectric.shadows.*;import static org.junit.Assert.*;import static org.robolectric.Shadows.*;
@RunWith(RobolectricTestRunner.class) @GraphicsMode(GraphicsMode.Mode.NATIVE) @Config(sdk=33,application=Application.class,qualifiers="tr-rTR-w411dp-h891dp-xxhdpi")
public class WTest{static final String S=System.getProperty("user.dir")+"/../";Context c;
 @Before public void b()throws Exception{TimeZone.setDefault(TimeZone.getTimeZone("Europe/Istanbul"));c=RuntimeEnvironment.getApplication();JSONObject w=new JSONObject(new String(java.nio.file.Files.readAllBytes(Paths.get(S+"w.json")),"UTF-8"));Data.saveW(c,w);}
 View v(RemoteViews r,int w,int h){float d=c.getResources().getDisplayMetrics().density;FrameLayout f=new FrameLayout(c);View v=r.apply(c,f);f.addView(v,new FrameLayout.LayoutParams(-1,-1));f.measure(View.MeasureSpec.makeMeasureSpec((int)(w*d),1<<30),View.MeasureSpec.makeMeasureSpec((int)(h*d),1<<30));f.layout(0,0,(int)(w*d),(int)(h*d));return f;}
 void list(View v,boolean pay){ListSvc.F f=new ListSvc.F(c,pay);f.onDataSetChanged();ListView l=v.findViewById(R.id.list);if(f.getCount()>0)v.findViewById(R.id.empty).setVisibility(View.GONE);LinearLayout o=new LinearLayout(c);o.setOrientation(1);o.setPadding(l.getPaddingLeft(),0,l.getPaddingRight(),0);int W=l.getWidth(),H=l.getHeight();ViewGroup p=(ViewGroup)l.getParent();ViewGroup.LayoutParams lp=l.getLayoutParams();int ix=p.indexOfChild(l);p.removeView(l);for(int i=0;i<Math.min(16,f.getCount());i++)o.addView(f.getViewAt(i).apply(c,o));ScrollView sc=new ScrollView(c);sc.addView(o);sc.setVerticalScrollBarEnabled(false);p.addView(sc,ix,lp);v.forceLayout();((View)p).requestLayout();}
 void shot(String n,boolean dark,Object[]... it)throws Exception{float d=3;int W=0,H=0;for(Object[] a:it){W=Math.max(W,(int)a[0]+(int)a[2]+16);H=Math.max(H,(int)a[1]+(int)a[3]+16);}Bitmap b=Bitmap.createBitmap((int)(W*d),(int)(H*d),Bitmap.Config.ARGB_8888);Canvas g=new Canvas(b);Paint p=new Paint();p.setShader(new LinearGradient(0,0,W*d,H*d,dark?0xff1d2b3a:0xff9fc3d8,dark?0xff3b2a40:0xffe7c9b5,Shader.TileMode.CLAMP));g.drawRect(0,0,W*d,H*d,p);
  for(Object[] a:it){int w=(int)a[2],h=(int)a[3];View v=v(((Wid)a[4]).make(c,(int)(Math.random()*999)+5,w,h),w,h);if(a[4] instanceof WAgenda){list(v,a[4] instanceof WPay);v.measure(View.MeasureSpec.makeMeasureSpec(v.getWidth(),1<<30),View.MeasureSpec.makeMeasureSpec(v.getHeight(),1<<30));v.layout(0,0,v.getWidth(),v.getHeight());}g.save();g.translate((int)a[0]*d,(int)a[1]*d);Path q=new Path();q.addRoundRect(0,0,w*d,h*d,72,72,Path.Direction.CW);if(!(a[4] instanceof WLeaf))g.clipPath(q);v.draw(g);g.restore();}
  try(FileOutputStream o=new FileOutputStream(S+"w-"+n+".png")){b.compress(Bitmap.CompressFormat.PNG,100,o);}}
 Object[] a(int x,int y,int w,int h,Wid k){return new Object[]{x,y,w,h,k};}
 void set(boolean dk)throws Exception{shot(dk?"dark":"light",dk,a(16,16,380,420,new WMonth()),a(16,452,182,230,new WLeaf()),a(214,452,182,110,new WNote()),a(214,574,182,108,new WLeaf()),a(16,698,380,76,new WQuick()),a(412,16,380,420,new WAgenda()),a(412,452,380,322,new WPay()));shot(dk?"wdark":"wlight",dk,a(16,16,720,420,new WMonth()),a(752,16,260,230,new WMonth()),a(752,262,300,174,new WMonth()));}
 @Test public void light()throws Exception{set(false);}
 @Test @Config(qualifiers="+night") public void dark()throws Exception{set(true);}
 @Test public void previews()throws Exception{for(Object[] q:new Object[][]{{"month",300,330,new WMonth()},{"leaf",160,220,new WLeaf()},{"agenda",300,300,new WAgenda()},{"pay",300,190,new WPay()},{"note",190,170,new WNote()},{"quick",320,76,new WQuick()}}){int w=(int)q[1],h=(int)q[2];View v=v(((Wid)q[3]).make(c,3,w,h),w,h);if(q[3] instanceof WAgenda){list(v,q[3] instanceof WPay);v.measure(View.MeasureSpec.makeMeasureSpec(w*3,1<<30),View.MeasureSpec.makeMeasureSpec(h*3,1<<30));v.layout(0,0,w*3,h*3);}Bitmap b=Bitmap.createBitmap(w*3,h*3,Bitmap.Config.ARGB_8888);Canvas g=new Canvas(b);Path z=new Path();z.addRoundRect(0,0,w*3,h*3,72,72,Path.Direction.CW);if(!(q[3] instanceof WLeaf))g.clipPath(z);v.draw(g);Bitmap s=Bitmap.createScaledBitmap(b,w*2,h*2,true);try(FileOutputStream o=new FileOutputStream(S+"p_"+q[0]+".png")){s.compress(Bitmap.CompressFormat.PNG,100,o);}}}
 JSONObject al(String id,String k,String st,long at)throws Exception{return new JSONObject().put("at",at).put("id",id).put("rec",id.split("\\|")[0]).put("k",k).put("title","T-"+k).put("body","b").put("style",st);}
 @Test public void alarms()throws Exception{long n=System.currentTimeMillis();NotificationManager nm=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);ShadowAlarmManager am=shadowOf((AlarmManager)c.getSystemService(Context.ALARM_SERVICE));ShadowAlarmManager.setCanScheduleExactAlarms(true);String t=Data.today();
  Alarms.replace(c,new JSONArray().put(al("a|"+t+"|0","task","strong",n-1000)).put(al("b|"+t+"|0","pay","normal",n-500)).put(al("c|"+t+"|0","event","light",n+600000)).put(al("old|"+t+"|0","event","normal",n-14*3600000L)).toString());
  assertEquals(2,nm.getActiveNotifications().length);Notification k=null;for(android.service.notification.StatusBarNotification s:nm.getActiveNotifications())if("T-task".equals(s.getNotification().extras.getString("android.title")))k=s.getNotification();
  assertNotNull(k.fullScreenIntent);assertEquals(3,k.actions.length);assertEquals("Tamamla",k.actions[0].title);assertTrue(Math.abs(am.peekNextScheduledAlarm().triggerAtTime-(n+600000))<2000);
  new Alarms().onReceive(c,shadowOf(k.actions[0].actionIntent).getSavedIntent());assertEquals(1,nm.getActiveNotifications().length);JSONArray p=Data.arr(c,"pending.json");assertEquals("done",p.getJSONObject(0).getString("op"));assertEquals("a",p.getJSONObject(0).getString("id"));assertEquals(t,p.getJSONObject(0).getString("s"));
  Notification y=nm.getActiveNotifications()[0].getNotification();new Alarms().onReceive(c,shadowOf(y.actions[1].actionIntent).getSavedIntent());assertEquals(0,nm.getActiveNotifications().length);assertEquals(1,Data.arr(c,"extra.json").length());
  Alarms.replace(c,"[]");assertEquals("erteleme korunur",1,Data.arr(c,"extra.json").length());new Boot().onReceive(c,new Intent(Intent.ACTION_BOOT_COMPLETED));assertTrue(am.peekNextScheduledAlarm().triggerAtTime>n);}
 @Test public void ring()throws Exception{Intent i=new Intent(c,RingActivity.class).putExtra("x",al("a|2026-01-01|0","task","strong",System.currentTimeMillis()).put("title","İlaç saati").put("body","Hatırlatıcı · 08:00").toString());RingActivity a=Robolectric.buildActivity(RingActivity.class,i).setup().get();View v=a.getWindow().getDecorView();Bitmap b=Bitmap.createBitmap(v.getWidth(),v.getHeight(),Bitmap.Config.ARGB_8888);v.draw(new Canvas(b));try(FileOutputStream o=new FileOutputStream(S+"w-ring.png")){b.compress(Bitmap.CompressFormat.PNG,90,o);}}
 @Test public void main()throws Exception{Intent i=new Intent("app.yaprak.R").setClass(c,MainActivity.class).putExtra("route","{\"go\":\"new\"}");org.robolectric.android.controller.ActivityController<MainActivity> k=Robolectric.buildActivity(MainActivity.class,i).setup();MainActivity a=k.get();assertEquals(1,a.queue.size());assertTrue(a.new Bridge().perms().contains("notif"));a.new Bridge().theme(true);a.new Bridge().pinWidget("month");k.pause().destroy();}
 @Test public void tick()throws Exception{JSONArray p=new JSONArray();String t=Data.today();JSONObject w=Data.w(c);w.getJSONObject("days").put(t,new JSONArray().put(new JSONObject().put("i","z").put("k","task").put("t","deneme").put("s",t)));Data.saveW(c,w);Robolectric.buildActivity(ActActivity.class,new Intent().putExtra("op","done").putExtra("i","z").putExtra("s",t)).create();assertEquals(1,Data.day(c,t).getJSONObject(0).optInt("d"));assertEquals(1,Data.arr(c,"pending.json").length());}

 @Test public void kalemDugmesi(){
  android.view.MotionEvent.PointerProperties p=new android.view.MotionEvent.PointerProperties();p.id=0;p.toolType=android.view.MotionEvent.TOOL_TYPE_STYLUS;android.view.MotionEvent.PointerCoords c=new android.view.MotionEvent.PointerCoords();c.x=40;c.y=60;c.pressure=.7f;
  MainActivity a=new MainActivity();MainActivity.Bridge bridge=a.new Bridge();
  int[] in={211,213,212,214},out={android.view.MotionEvent.ACTION_DOWN,android.view.MotionEvent.ACTION_MOVE,android.view.MotionEvent.ACTION_UP,android.view.MotionEvent.ACTION_CANCEL};
  for(int i=0;i<4;i++){android.view.MotionEvent e=android.view.MotionEvent.obtain(10,20,in[i],1,new android.view.MotionEvent.PointerProperties[]{p},new android.view.MotionEvent.PointerCoords[]{c},0,0,1,1,3,0,android.view.InputDevice.SOURCE_STYLUS,0),f=Pen.fix(e);
   a.trackPen(f);assertEquals(i<2,bridge.penButton());
   assertTrue(Pen.pen(e));assertEquals(out[i],f.getAction());assertEquals(android.view.MotionEvent.BUTTON_STYLUS_PRIMARY,f.getButtonState());assertEquals(40f,f.getX(),.01f);assertEquals(.7f,f.getPressure(),.01f);assertEquals(android.view.MotionEvent.TOOL_TYPE_STYLUS,f.getToolType(0));}
  for(int mask:new int[]{32,0}){
   android.view.MotionEvent e=android.view.MotionEvent.obtain(10,20,android.view.MotionEvent.ACTION_MOVE,1,new android.view.MotionEvent.PointerProperties[]{p},new android.view.MotionEvent.PointerCoords[]{c},0,mask,1,1,3,0,android.view.InputDevice.SOURCE_STYLUS,0);
   a.trackPen(e);assertEquals(mask!=0,bridge.penButton());e.recycle();
  }
  assertEquals("next",Pen.air(android.view.KeyEvent.KEYCODE_F7));assertNull(Pen.air(android.view.KeyEvent.KEYCODE_A));assertTrue(PenTile.intent(org.robolectric.RuntimeEnvironment.getApplication()).getStringExtra("route").contains("ink"));}
 /** Bildirimdeki adlar ile sınıflar uyuşmalı; uyuşmazsa widget bekleme ekranında kalır. */
 @Test public void bildirim()throws Exception{String m=new String(java.nio.file.Files.readAllBytes(Paths.get(new java.io.File("../AndroidManifest.xml").exists()?"../AndroidManifest.xml":System.getenv("YAPRAK")+"/android/AndroidManifest.xml")),"UTF-8");java.util.regex.Matcher x=java.util.regex.Pattern.compile("<(activity|receiver|service|provider) android:name=\"([^\"]+)\"([^>]*)>").matcher(m);int n=0,w=0;Set<Class<?>> k=new HashSet<Class<?>>(Arrays.asList(Wid.K));
  while(x.find()){Class<?> c=Class.forName("app.yaprak"+x.group(2));n++;if(Wid.class.isAssignableFrom(c)){assertTrue(k.remove(c));w++;}}assertEquals(6,w);assertTrue(k.isEmpty());assertTrue(n>=13);}
 /** Uygulama daha hiç açılmadan eklenen widget da çizilebilmeli. */
 @Test public void bosVeri()throws Exception{Data.saveW(c,new JSONObject());for(Class<?> k:Wid.K)for(int[] z:new int[][]{{70,70},{160,220},{380,420},{720,420}})v(((Wid)k.newInstance()).make(c,7,z[0],z[1]),z[0],z[1]);}
 @Test public void takvimIzni()throws Exception{org.robolectric.android.controller.ActivityController<MainActivity> k=Robolectric.buildActivity(MainActivity.class,new Intent()).setup();MainActivity a=k.get();a.new Bridge().calendar(false);shadowOf(Looper.getMainLooper()).idle();assertNull("sormadan izin penceresi açılmaz",shadowOf(a).getLastRequestedPermission());assertTrue(a.queue.toString().contains("calno"));a.new Bridge().calendar(true);shadowOf(Looper.getMainLooper()).idle();assertNotNull(shadowOf(a).getLastRequestedPermission());k.pause().destroy();}
 @Test public void surum14()throws Exception{long n=System.currentTimeMillis();String t=Data.today();NotificationManager nm=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);
  Alarms.replace(c,new JSONArray().put(al("m|"+t+"T09:00|0","med","normal",n-1000)).put(al("|su|0","water","light",n-900).put("rec","")).put(al("r|"+t+"|0","rule","normal",n-800).put("go","note")).toString());assertEquals(3,nm.getActiveNotifications().length);
  for(android.service.notification.StatusBarNotification s:nm.getActiveNotifications()){Notification k=s.getNotification();assertNotNull(k.getLargeIcon());if("T-med".equals(k.extras.getString("android.title"))){assertEquals("Aldım",k.actions[0].title.toString());assertEquals("İlaç",k.extras.getString("android.subText"));}if("T-water".equals(k.extras.getString("android.title")))assertEquals(1,k.actions.length);}
  Alarms.handle(c,"med",al("m|"+t+"T09:00|0","med","normal",n),5);assertTrue(Data.read(c,"pending.json").contains(t+"T09:00"));
  nm.cancelAll();Rules.save(c,"[{\"id\":\"k\",\"title\":\"Eve geldin\",\"go\":\"voice\"}]");Rules.wifi(c);assertEquals("kurulunca hemen çalmaz",0,nm.getActiveNotifications().length);Wid.sp(c).edit().putLong("wf",0).commit();Rules.wifi(c);assertEquals(1,nm.getActiveNotifications().length);Rules.wifi(c);assertEquals(1,nm.getActiveNotifications().length);
  JSONObject f=al("x|"+t+"|0","task","normal",n);assertFalse(CalOut.takes(c,f));Wid.sp(c).edit().putString("calout","cal").putStringSet("calids",Collections.singleton("x|"+t+"|0"+n)).commit();assertFalse("izin yokken Yaprak bildirir",CalOut.takes(c,f));shadowOf((android.app.Application)c.getApplicationContext()).grantPermissions(android.Manifest.permission.READ_CALENDAR,android.Manifest.permission.WRITE_CALENDAR);assertTrue(CalOut.takes(c,f));f.put("style","strong");assertFalse(CalOut.takes(c,f));}
 @Test public void takvimYaz()throws Exception{org.robolectric.android.controller.ActivityController<MainActivity> k=Robolectric.buildActivity(MainActivity.class,new Intent()).setup();MainActivity a=k.get();a.new Bridge().calOut("both");shadowOf(Looper.getMainLooper()).idle();assertNotNull(shadowOf(a).getLastRequestedPermission());a.onRequestPermissionsResult(6,new String[]{"a","b"},new int[]{-1,-1});assertTrue(a.queue.toString().contains("calout"));assertEquals("off",CalOut.mode(c));a.new Bridge().secure(true);a.new Bridge().reminder("Ekmek","Ekmek al");shadowOf(Looper.getMainLooper()).idle();assertNotNull(shadowOf(a).getNextStartedActivity());assertFalse(a.new Bridge().bioOk());k.pause().destroy();}
 /** 1.5: konum ve mikrofon izni ilk kullanımda sorulur, ders ay görünümünden süzülür, yeni bildirim türleri çizilir */
 @Test public void surum15()throws Exception{org.robolectric.android.controller.ActivityController<MainActivity> k=Robolectric.buildActivity(MainActivity.class,new Intent()).setup();MainActivity a=k.get();MainActivity.Bridge b=a.new Bridge();b.stt("start");shadowOf(Looper.getMainLooper()).idle();assertEquals(android.Manifest.permission.RECORD_AUDIO,shadowOf(a).getLastRequestedPermission().requestedPermissions[0]);a.onRequestPermissionsResult(11,new String[]{"a"},new int[]{-1});assertTrue(a.queue.toString().contains("Mikrofon izni verilmedi"));
  b.sttPut(android.util.Base64.encodeToString(new byte[]{1,2,3},2),true);b.sttPut(android.util.Base64.encodeToString(new byte[]{4},2),false);assertEquals(4,Stt.pcm(c).length());b.stt("stop");
  final String[] r=new String[1];a.geoO="https://yaprak.app";a.geo=new android.webkit.GeolocationPermissions.Callback(){public void invoke(String o,boolean ok,boolean s){r[0]=o+ok;}};a.onRequestPermissionsResult(10,new String[]{"a","b"},new int[]{-1,0});assertEquals("yaklaşık konum da yeter","https://yaprak.apptrue",r[0]);
  assertEquals(1,Draw.less(new JSONArray("[{\"k\":\"lesson\"},{\"k\":\"task\"}]")).length());b.theme2(true,true);shadowOf(Looper.getMainLooper()).idle();
  long n=System.currentTimeMillis();String t=Data.today();NotificationManager nm=(NotificationManager)c.getSystemService(Context.NOTIFICATION_SERVICE);Alarms.replace(c,new JSONArray().put(al("l|"+t+"|10","lesson","normal",n-1000)).put(al("e|"+t+"|0","exam","normal",n-900)).put(al("s|"+t+"|0","study","normal",n-800)).put(al("d|"+t+"|0","doc","normal",n-700)).toString());assertEquals(4,nm.getActiveNotifications().length);Set<String> z=new HashSet<String>();for(android.service.notification.StatusBarNotification s:nm.getActiveNotifications())z.add(s.getNotification().extras.getString("android.subText"));assertTrue(z.toString(),z.containsAll(Arrays.asList("Ders","Sınav","Çalışma","Belge")));k.pause().destroy();}

 @Test public void syncRoutes()throws Exception{
  java.net.InetAddress self=java.net.InetAddress.getByName("192.168.1.20");
  assertTrue(MainActivity.sameSubnet(self,java.net.InetAddress.getByName("192.168.1.80"),24));
  assertFalse(MainActivity.sameSubnet(self,java.net.InetAddress.getByName("192.168.1.200"),25));
  assertFalse(MainActivity.sameSubnet(self,java.net.InetAddress.getByName("192.168.2.1"),24));
  assertEquals("DENIED",MainActivity.syncFailure(new SecurityException(),false));
  assertEquals("REFUSED",MainActivity.syncFailure(new java.net.ConnectException(),false));
  assertEquals("TIMEOUT",MainActivity.syncFailure(new java.net.SocketTimeoutException(),false));
  assertEquals("ROUTE",MainActivity.syncFailure(new java.net.NoRouteToHostException(),false));
 }
 @Test public void syncLoopback()throws Exception{
  com.sun.net.httpserver.HttpServer server=com.sun.net.httpserver.HttpServer.create(new java.net.InetSocketAddress("127.0.0.1",0),0);
  server.createContext("/ping",x->{
   if("GET".equals(x.getRequestMethod()))x.getResponseHeaders().set("X-App","yaprak");
   x.sendResponseHeaders(200,-1);x.close();
  });
  server.createContext("/y",x->{
   byte[] bytes=x.getRequestBody().readAllBytes();
   x.getResponseHeaders().set("X-App","yaprak");
   if(bytes.length==0)x.sendResponseHeaders(403,-1);
   else{x.sendResponseHeaders(200,bytes.length);x.getResponseBody().write(bytes);}
   x.close();
  });
  server.start();
  try{
   MainActivity activity=new MainActivity(){@Override public File getCacheDir(){return c.getCacheDir();}};
   MainActivity.Bridge bridge=activity.new Bridge();
   String base="http://127.0.0.1:"+server.getAddress().getPort();
   assertTrue(bridge.syncRequest("1",base+"/ping","").getBoolean("ping"));
   assertEquals("HTTP 403",bridge.syncRequest("2",base+"/y","").getString("err"));
   JSONObject res=bridge.syncRequest("3",base+"/y","AP+A");
   assertTrue(res.toString(),res.has("url"));
   File file=MainActivity.tmp.remove(res.getString("url").substring(4));
   assertArrayEquals(new byte[]{0,-1,-128},java.nio.file.Files.readAllBytes(file.toPath()));
   file.delete();
  }finally{server.stop(0);}
 }
 @Test public void syncRequestFailure()throws Exception{
  MainActivity.Bridge bridge=new MainActivity().new Bridge();
  // Geçersiz veri bağlantı kurulmadan hata döndürmeli.
  JSONObject bad=bridge.syncRequest("1","http://127.0.0.1/y","A");
  assertEquals("1",bad.getString("id"));
  assertTrue(bad.has("err"));assertFalse(bad.has("url"));
  JSONObject address=bridge.syncRequest("2","invalid","");
  assertEquals("2",address.getString("id"));assertTrue(address.has("err"));
 }
}
