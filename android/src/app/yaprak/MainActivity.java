package app.yaprak;
import android.*;import android.app.*;import android.appwidget.*;import android.content.*;import android.content.pm.PackageManager;import android.database.Cursor;import android.graphics.Color;import android.net.*;import android.os.*;import android.print.*;import android.provider.*;import android.util.*;import android.util.Base64;import android.view.*;import android.webkit.*;import android.widget.FrameLayout;import java.io.*;import java.net.*;import java.util.*;import java.util.concurrent.*;import org.json.*;
public class MainActivity extends Activity{
 static volatile MainActivity me;static final String O="https://yaprak.app";WebView w;boolean ready;final List<String> queue=new ArrayList<String>();ValueCallback<Uri[]> chooser;PermissionRequest mic;final ExecutorService io=Executors.newCachedThreadPool();
 /** Bildirim ve widget işleri sırayla arka planda: köprü çağrısı sayfayı bekletir */
 static final ExecutorService bg=Executors.newSingleThreadExecutor();
 static final ConcurrentHashMap<String,File> tmp=new ConcurrentHashMap<String,File>();
 static String mime(String n){n=n==null?"":n.toLowerCase(Locale.US);String e=n.substring(n.lastIndexOf('.')+1);String[][] m={{"wasm","application/wasm"},{"html","text/html"},{"js","text/javascript"},{"mjs","text/javascript"},{"css","text/css"},{"woff2","font/woff2"},{"json","application/json"},{"svg","image/svg+xml"},{"ics","text/calendar"},{"csv","text/csv"}};for(String[] k:m)if(k[0].equals(e))return k[1];String t=MimeTypeMap.getSingleton().getMimeTypeFromExtension(e);return t==null?"application/octet-stream":t;}
 @Override protected void onCreate(Bundle b){super.onCreate(b);me=this;Alarms.channels(this);Alarms.midnight(this);
  if(b==null){del(Files.dir(this));}getWindow().setBackgroundDrawableResource(Wid.sp(this).getBoolean("dk",sysNight())?R.drawable.splash_d:R.drawable.splash);fast();w=new WebView(this);w.setBackgroundColor(Color.TRANSPARENT);w.setLayoutParams(new FrameLayout.LayoutParams(-1,-1));setContentView(w);WebSettings s=w.getSettings();s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setMediaPlaybackRequiresUserGesture(false);s.setTextZoom(100);s.setSupportZoom(false);w.setOverScrollMode(View.OVER_SCROLL_NEVER);
  w.addJavascriptInterface(new Bridge(),"Native");
  w.setWebViewClient(new WebViewClient(){
   @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r){Uri u=r.getUrl();if(!"yaprak.app".equals(u.getHost()))return null;String p=u.getPath();if(p==null||p.equals("/"))p="/index.html";Map<String,String> h=new HashMap<String,String>();h.put("Cache-Control","no-cache");
    try{if(p.startsWith("/_t/")){File f=tmp.remove(p.substring(4));if(f==null)throw new FileNotFoundException();FileInputStream in=new FileInputStream(f);f.delete();return new WebResourceResponse(mime(f.getName()),null,200,"OK",h,in);}
     String m=mime(p);return new WebResourceResponse(m,m.startsWith("text/")||m.endsWith("json")?"utf-8":null,200,"OK",h,getAssets().open("web"+p));}catch(IOException e){return new WebResourceResponse("text/plain","utf-8",404,"Yok",h,new ByteArrayInputStream(new byte[0]));}}
   @Override public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){if("yaprak.app".equals(r.getUrl().getHost()))return false;ext(r.getUrl().toString());return true;}
   @Override public boolean onRenderProcessGone(WebView v,RenderProcessGoneDetail d){recreate();return true;}});
  w.setWebChromeClient(new WebChromeClient(){
   @Override public boolean onConsoleMessage(ConsoleMessage m){Log.d("YaprakWeb",m.message()+" @"+m.sourceId()+":"+m.lineNumber());return true;}
   @Override public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> cb,FileChooserParams p){if(chooser!=null)chooser.onReceiveValue(null);chooser=cb;shot=null;if(p.isCaptureEnabled()){if(checkSelfPermission(Manifest.permission.CAMERA)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{Manifest.permission.CAMERA},5);return true;}if(shoot())return true;}Intent i=new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE);List<String> t=new ArrayList<String>();for(String a:p.getAcceptTypes())for(String q:a.split(",")){q=q.trim();if(q.contains("/"))t.add(q);else if(q.startsWith(".")){String m=mime("x"+q);if(!m.equals("application/octet-stream")&&!t.contains(m))t.add(m);}}if(t.size()==1)i.setType(t.get(0));else{i.setType("*/*");if(t.size()>1)i.putExtra(Intent.EXTRA_MIME_TYPES,t.toArray(new String[0]));}if(p.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE)i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);try{startActivityForResult(i,7);}catch(ActivityNotFoundException e){chooser=null;return false;}return true;}
   @Override public void onGeolocationPermissionsShowPrompt(String o,GeolocationPermissions.Callback cb){if(!o.startsWith(O)){cb.invoke(o,false,false);return;}if(checkSelfPermission(Manifest.permission.ACCESS_FINE_LOCATION)==PackageManager.PERMISSION_GRANTED||checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION)==PackageManager.PERMISSION_GRANTED)cb.invoke(o,true,false);else{geo=cb;geoO=o;requestPermissions(new String[]{Manifest.permission.ACCESS_FINE_LOCATION,Manifest.permission.ACCESS_COARSE_LOCATION},10);}}
   @Override public void onPermissionRequest(PermissionRequest r){String[] q=r.getResources();boolean v=q.length==1&&q[0].equals(PermissionRequest.RESOURCE_VIDEO_CAPTURE);if(!r.getOrigin().toString().startsWith(O)||q.length!=1||!v&&!q[0].equals(PermissionRequest.RESOURCE_AUDIO_CAPTURE)){r.deny();return;}String p=v?Manifest.permission.CAMERA:Manifest.permission.RECORD_AUDIO;if(checkSelfPermission(p)==PackageManager.PERMISSION_GRANTED)r.grant(q);else{mic=r;requestPermissions(new String[]{p},3);}}});
  if(b!=null)w.restoreState(b);w.loadUrl(O+"/");if(b==null)intent(getIntent());
  if(Build.VERSION.SDK_INT>=33)getOnBackInvokedDispatcher().registerOnBackInvokedCallback(0,new android.window.OnBackInvokedCallback(){public void onBackInvoked(){back();}});}
 boolean shoot(){try{File d=new File(Files.dir(this),"c"+System.nanoTime());d.mkdirs();File f=new File(d,"foto.jpg");f.createNewFile();Uri u=Files.uri(f);Intent c=new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT,u).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION|Intent.FLAG_GRANT_READ_URI_PERMISSION);c.setClipData(ClipData.newRawUri("",u));startActivityForResult(c,8);shot=f;return true;}catch(Exception e){Log.w("Yaprak",e);return false;}}
 boolean sysNight(){return (getResources().getConfiguration().uiMode&android.content.res.Configuration.UI_MODE_NIGHT_MASK)==android.content.res.Configuration.UI_MODE_NIGHT_YES;}
 /** Aynı çözünürlükteki en hızlı ekran kipi: 90/120 Hz ekranlarda kaydırma akıcı olur. */
 void fast(){try{Display d=getWindowManager().getDefaultDisplay();Display.Mode m=d.getMode(),b=m;for(Display.Mode x:d.getSupportedModes())if(x.getPhysicalWidth()==m.getPhysicalWidth()&&x.getPhysicalHeight()==m.getPhysicalHeight()&&x.getRefreshRate()>b.getRefreshRate()+1)b=x;if(b!=m){WindowManager.LayoutParams p=getWindow().getAttributes();p.preferredDisplayModeId=b.getModeId();getWindow().setAttributes(p);}}catch(RuntimeException e){Log.w("Yaprak",e);}}
 @Override public void onConfigurationChanged(android.content.res.Configuration n){super.onConfigurationChanged(n);if(ready)send("night",String.valueOf(sysNight()));}
 static void del(File d){File[] l=d.listFiles();if(l!=null)for(File f:l){if(f.isDirectory())del(f);f.delete();}}
 @Override protected void onNewIntent(Intent i){super.onNewIntent(i);setIntent(i);intent(i);}
 void intent(Intent i){if(i==null||(i.getFlags()&Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY)!=0)return;String a=i.getAction();try{
   if(i.hasExtra("route")&&"app.yaprak.R".equals(a))send("route",i.getStringExtra("route"));
   else if(Intent.ACTION_VIEW.equals(a)&&i.getData()!=null&&"yaprak".equals(i.getData().getScheme()))send("route",new JSONObject().put("go","pair").put("h",i.getData().getQueryParameter("h")).put("k",i.getData().getQueryParameter("k")).toString());
   else if(Intent.ACTION_VIEW.equals(a)&&i.getData()!=null)take(i.getData(),i.getType());
   else if(Intent.ACTION_SEND.equals(a)){Uri u=i.getParcelableExtra(Intent.EXTRA_STREAM);if(u!=null)take(u,i.getType());else if(i.getStringExtra(Intent.EXTRA_TEXT)!=null)send("route",new JSONObject().put("go","text").put("text",i.getStringExtra(Intent.EXTRA_TEXT)).put("title",i.getStringExtra(Intent.EXTRA_SUBJECT)==null?"":i.getStringExtra(Intent.EXTRA_SUBJECT)).toString());}
  }catch(JSONException e){}}
 void take(final Uri u,final String type){if(!"content".equals(u.getScheme())||"app.yaprak.files".equals(u.getAuthority()))return;io.execute(new Runnable(){public void run(){try{String n="dosya";Cursor c=getContentResolver().query(u,null,null,null,null);if(c!=null)try{int k=c.getColumnIndex(OpenableColumns.DISPLAY_NAME);if(c.moveToFirst()&&k>=0&&c.getString(k)!=null)n=c.getString(k);}finally{c.close();}String t=getContentResolver().getType(u);if(t==null)t=type;if(!n.contains(".")&&t!=null){String e=MimeTypeMap.getSingleton().getExtensionFromMimeType(t);if(e!=null)n+="."+e;}
    InputStream in=getContentResolver().openInputStream(u);File f=temp();FileOutputStream o=new FileOutputStream(f);copy(in,o);o.close();in.close();send("file",new JSONObject().put("name",n).put("mime",t==null?"":t).put("url",put(f)).toString());}catch(Exception e){Log.w("Yaprak",e);send("toast",JSONObject.quote("Dosya açılamadı"));}}});}
 File temp()throws IOException{File d=new File(getCacheDir(),"in");d.mkdirs();return File.createTempFile("yaprak-",".bin",d);}
 static String put(File f){String k=UUID.randomUUID().toString();tmp.put(k,f);return "/_t/"+k;}
 static void copy(InputStream i,OutputStream o)throws IOException{byte[] b=new byte[65536];int n;while((n=i.read(b))>0)o.write(b,0,n);}
 /** v: JSON metni */
 void send(final String k,final String v){runOnUiThread(new Runnable(){public void run(){String js="window.fromNative&&fromNative("+JSONObject.quote(k)+","+JSONObject.quote(v)+")";if(ready)w.evaluateJavascript(js,null);else queue.add(js);}});}
 static void poke(){MainActivity m=me;if(m!=null&&m.ready)m.send("actions","{}");}
 // ---- S Pen
 final Pen.Button penButton=new Pen.Button();
 void trackPen(MotionEvent e){
  boolean was=penButton.down;
  penButton.update(e);
  if(ready&&was!=penButton.down)send("penButton",Boolean.toString(penButton.down));
 }
 @Override public boolean dispatchGenericMotionEvent(MotionEvent e){
  if(Pen.pen(e))trackPen(e);
  return super.dispatchGenericMotionEvent(e);
 }
 @Override public boolean dispatchTouchEvent(MotionEvent e){if(!Pen.pen(e))return super.dispatchTouchEvent(e);MotionEvent f=Pen.fix(e);trackPen(f);if(f.getActionMasked()==MotionEvent.ACTION_DOWN)w.requestUnbufferedDispatch(f);boolean r=super.dispatchTouchEvent(f);if(f!=e)f.recycle();return r;}
 @Override public boolean dispatchKeyEvent(KeyEvent e){String g=Pen.air(e.getKeyCode());if(g==null)return super.dispatchKeyEvent(e);if(e.getAction()==KeyEvent.ACTION_DOWN&&e.getRepeatCount()==0)send("air",JSONObject.quote(g));return true;}
 final BroadcastReceiver pen=new BroadcastReceiver(){@Override public void onReceive(Context c,Intent i){if(!isInitialStickyBroadcast()&&ready)send("pen",i.getBooleanExtra("penInsert",true)?"false":"true");}};
 @Override protected void onStart(){super.onStart();IntentFilter f=new IntentFilter("com.samsung.pen.INSERT");if(Build.VERSION.SDK_INT>=33)registerReceiver(pen,f,RECEIVER_EXPORTED);else registerReceiver(pen,f);}
 @Override protected void onStop(){try{unregisterReceiver(pen);}catch(IllegalArgumentException x){}super.onStop();}
 File shot;GeolocationPermissions.Callback geo;String geoO;
 void stt(String k,String x){try{send("stt",new JSONObject().put("k",k).put("x",x).toString());}catch(JSONException e){}}
 void back(){w.evaluateJavascript("window.onBack?onBack():false",new ValueCallback<String>(){public void onReceiveValue(String s){if(!"true".equals(s))moveTaskToBack(true);}});}
 @Override public void onBackPressed(){back();}
 @Override protected void onResume(){super.onResume();me=this;w.onResume();if(ready)send("resume","{}");}
 @Override protected void onPause(){penButton.reset();w.evaluateJavascript("window.flushAll&&flushAll()",null);super.onPause();}
 @Override protected void onDestroy(){Stt.stop();if(me==this)me=null;ready=false;w.destroy();io.shutdown();super.onDestroy();}
 @Override protected void onActivityResult(int q,int r,Intent i){if(q==7&&chooser!=null){Uri[] u=null;if(r==RESULT_OK&&i!=null){if(i.getClipData()!=null){u=new Uri[i.getClipData().getItemCount()];for(int k=0;k<u.length;k++)u[k]=i.getClipData().getItemAt(k).getUri();}else if(i.getData()!=null)u=new Uri[]{i.getData()};}chooser.onReceiveValue(u);chooser=null;}else if(q==8&&chooser!=null){chooser.onReceiveValue(r==RESULT_OK&&shot!=null&&shot.length()>0?new Uri[]{Files.uri(shot)}:null);chooser=null;shot=null;}else if(ready)send("perm","{}");}
 @Override public void onRequestPermissionsResult(int q,String[] p,int[] g){boolean ok=g.length>0&&g[0]==PackageManager.PERMISSION_GRANTED;if(q==3&&mic!=null){if(ok)mic.grant(mic.getResources());else mic.deny();mic=null;}else if(q==5){if(!ok)send("toast",JSONObject.quote("Kamera izni verilmedi"));if((!ok||!shoot())&&chooser!=null){chooser.onReceiveValue(null);chooser=null;}}else if(q==10&&geo!=null){for(int z:g)ok|=z==PackageManager.PERMISSION_GRANTED;geo.invoke(geoO,ok,false);geo=null;}else if(q==11){if(ok)Stt.start(this,false);else stt("hata","Mikrofon izni verilmedi");}else if(q==6){ok=ok&&checkSelfPermission(Manifest.permission.WRITE_CALENDAR)==PackageManager.PERMISSION_GRANTED;String m=ok?want:"off";CalOut.set(this,m);send("calout",JSONObject.quote(m));}else if(q==4){if(ok)cal();else send("calno",shouldShowRequestPermissionRationale(Manifest.permission.READ_CALENDAR)?"1":"2");}else if(q==2&&!ok&&!shouldShowRequestPermissionRationale(p.length>0?p[0]:""))set(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));if(ready)send("perm","{}");}
 void set(Intent i){try{startActivityForResult(i,9);}catch(RuntimeException e){try{startActivityForResult(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())),9);}catch(RuntimeException z){}}}
 void ext(String u){try{String s=String.valueOf(Uri.parse(u).getScheme()).toLowerCase(Locale.US);if(!Arrays.asList("http","https","mailto","tel").contains(s))return;startActivity(new Intent(s.equals("tel")?Intent.ACTION_DIAL:s.equals("mailto")?Intent.ACTION_SENDTO:Intent.ACTION_VIEW,Uri.parse(u)));}catch(RuntimeException e){send("toast",JSONObject.quote("Açacak uygulama bulunamadı"));}}
 // ---- telefondaki takvimler
 void cal(){io.execute(new Runnable(){public void run(){send("cal",readCal(MainActivity.this).toString());}});}
 static JSONArray readCal(Context x){JSONArray a=new JSONArray();long n=System.currentTimeMillis();Uri.Builder b=CalendarContract.Instances.CONTENT_URI.buildUpon();ContentUris.appendId(b,n-62L*86400000);ContentUris.appendId(b,n+400L*86400000);
  String[] p={CalendarContract.Instances.TITLE,CalendarContract.Instances.BEGIN,CalendarContract.Instances.END,CalendarContract.Instances.ALL_DAY,CalendarContract.Instances.DISPLAY_COLOR,CalendarContract.Instances.EVENT_LOCATION,CalendarContract.Instances.DESCRIPTION,CalendarContract.Instances.CALENDAR_DISPLAY_NAME,CalendarContract.Instances.OWNER_ACCOUNT};
  Cursor c=null;try{c=x.getContentResolver().query(b.build(),p,CalendarContract.Instances.VISIBLE+"=1",null,CalendarContract.Instances.BEGIN+" ASC");while(c!=null&&c.moveToNext()&&a.length()<4000){if(String.valueOf(c.getString(8)).contains("#holiday@")||CalOut.ACC.equals(c.getString(8)))continue;boolean all=c.getInt(3)==1;Calendar s=Calendar.getInstance(all?TimeZone.getTimeZone("UTC"):TimeZone.getDefault()),e=(Calendar)s.clone();s.setTimeInMillis(c.getLong(1));e.setTimeInMillis(Math.max(c.getLong(1),c.getLong(2)-(all||c.getLong(2)>c.getLong(1)?1:0)));JSONObject o=new JSONObject();o.put("t",c.getString(0)==null?"Adsız":c.getString(0));o.put("d",Data.ds(s));o.put("e",Data.ds(e));if(!all){o.put("s",String.format(Locale.US,"%02d:%02d",s.get(Calendar.HOUR_OF_DAY),s.get(Calendar.MINUTE)));e.setTimeInMillis(c.getLong(2));o.put("f",String.format(Locale.US,"%02d:%02d",e.get(Calendar.HOUR_OF_DAY),e.get(Calendar.MINUTE)));}o.put("c",String.format("#%06x",c.getInt(4)&0xffffff));if(c.getString(5)!=null&&!c.getString(5).isEmpty())o.put("l",c.getString(5));String q=c.getString(6);if(q!=null&&!q.isEmpty())o.put("n",q.length()>500?q.substring(0,500):q);o.put("k",c.getString(7));a.put(o);}}catch(Exception e){Log.w("Yaprak",e);}finally{if(c!=null)c.close();}return a;}
 String want="off";
 static boolean sameSubnet(InetAddress local,InetAddress target,int prefix){
  if(prefix<1||prefix>32||!(local instanceof Inet4Address)||!(target instanceof Inet4Address))return false;
  int a=java.nio.ByteBuffer.wrap(local.getAddress()).getInt(),b=java.nio.ByteBuffer.wrap(target.getAddress()).getInt();
  return ((a^b) >>> (32-prefix))==0;
 }
 static String syncFailure(Exception e,boolean received){
  String message=String.valueOf(e.getMessage());
  if(e instanceof SecurityException||message.contains("EACCES")||message.contains("EPERM"))return "DENIED";
  if(e instanceof MalformedURLException||e instanceof UnknownHostException)return "ADDRESS";
  if(e instanceof SocketTimeoutException||message.contains("ETIMEDOUT"))return "TIMEOUT";
  if(e instanceof NoRouteToHostException||message.contains("ENETUNREACH")||message.contains("EHOSTUNREACH"))return "ROUTE";
  if(e instanceof ConnectException)return "REFUSED";
  return received?"READ":"NETWORK";
 }
 final class Bridge{
  @JavascriptInterface public boolean penButton(){return penButton.down;}
  @JavascriptInterface public void ready(){runOnUiThread(new Runnable(){public void run(){ready=true;for(String s:queue)w.evaluateJavascript(s,null);queue.clear();}});}
  @JavascriptInterface public void schedule(final String j){bg.execute(new Runnable(){public void run(){Alarms.replace(getApplicationContext(),j);}});}
  @JavascriptInterface public void test(String j){try{Alarms.extra(getApplicationContext(),new JSONObject(j));}catch(JSONException e){}}
  @JavascriptInterface public void widgets(final String j){bg.execute(new Runnable(){public void run(){try{Data.saveW(getApplicationContext(),new JSONObject(j));Wid.all(getApplicationContext());}catch(JSONException e){Log.w("Yaprak",e);}}});}
  @JavascriptInterface public String pending(){synchronized(Data.LOCK){String s=Data.read(MainActivity.this,"pending.json");Data.f(MainActivity.this,"pending.json").delete();return s==null?"[]":s;}}
  @JavascriptInterface public void open(final String u){runOnUiThread(new Runnable(){public void run(){ext(u);}});}
  @JavascriptInterface public void share(String t,String x){startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT,t).putExtra(Intent.EXTRA_TEXT,x),t));}
  @JavascriptInterface public void print(final String t){runOnUiThread(new Runnable(){public void run(){((PrintManager)getSystemService(PRINT_SERVICE)).print(t,w.createPrintDocumentAdapter(t),new PrintAttributes.Builder().build());}});}
  @JavascriptInterface public boolean night(){return sysNight();}
  @JavascriptInterface public void theme(boolean dark){theme2(dark,false);}
  /** Neon biçemi: durum ve gezinme çubuğu sayfanın üst ve alt rengini alır */
  @JavascriptInterface public void bars(String top,String bot){final int t,b;try{t=Color.parseColor(top);b=Color.parseColor(bot);}catch(IllegalArgumentException e){return;}runOnUiThread(new Runnable(){public void run(){w.setBackgroundColor(t);getWindow().setStatusBarColor(t);getWindow().setNavigationBarColor(b);}});}
  @JavascriptInterface public void theme2(final boolean dark,final boolean black){Wid.sp(MainActivity.this).edit().putBoolean("dk",dark).apply();runOnUiThread(new Runnable(){public void run(){w.setBackgroundColor(dark?black?0xff000000:0xff16181d:-1);getWindow().setStatusBarColor(dark?black?0xff000000:0xff16181d:-1);getWindow().setNavigationBarColor(dark?black?0xff000000:0xff16181d:-1);getWindow().getDecorView().setSystemUiVisibility(dark?0:View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);}});}
  @JavascriptInterface public void save(final String n,final String m,final String b){io.execute(new Runnable(){public void run(){save0(n,m,b);}});}
  @JavascriptInterface public void saveChecked(String name,String mime,String data,int request){
    io.execute(()->{
      boolean ok=save0(name,mime,data);
      send("saveResult",new org.json.JSONArray().put(request).put(ok).toString());
    });
  }
  boolean save0(String n,String m,String b){
    Uri u=null;
    try{
      byte[] d=Base64.decode(b,0);
      if(Build.VERSION.SDK_INT<29){shareFile(n,m,d,Intent.ACTION_SEND);return false;}
      ContentValues v=new ContentValues();
      v.put(MediaStore.MediaColumns.DISPLAY_NAME,n);
      v.put(MediaStore.MediaColumns.MIME_TYPE,m);
      v.put(MediaStore.MediaColumns.RELATIVE_PATH,"Download/Yaprak");
      v.put(MediaStore.MediaColumns.IS_PENDING,1);
      u=getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI,v);
      if(u==null)throw new IOException("Dosya oluşturulamadı");
      try(OutputStream o=getContentResolver().openOutputStream(u)){o.write(d);}
      v.clear();v.put(MediaStore.MediaColumns.IS_PENDING,0);
      if(getContentResolver().update(u,v,null,null)<1)throw new IOException("Kaydedilemedi");
      send("toast",JSONObject.quote("İndirilenler/Yaprak klasörüne kaydedildi"));
      return true;
    }catch(Exception e){
      if(u!=null)try{getContentResolver().delete(u,null,null);}catch(Exception ignored){}
      Log.w("Yaprak",e);send("toast",JSONObject.quote("Dosya kaydedilemedi"));return false;
    }
  }
  @JavascriptInterface public void openFile(String n,String m,String b){try{shareFile(n,m,Base64.decode(b,0),Intent.ACTION_VIEW);}catch(ActivityNotFoundException e){send("toast",JSONObject.quote("Bu dosyayı açacak uygulama yok"));}catch(Exception e){send("toast",JSONObject.quote("Dosya açılamadı"));}}
  void shareFile(String n,String m,byte[] d,String a)throws IOException{File dir=new File(Files.dir(MainActivity.this),UUID.randomUUID().toString());dir.mkdirs();File f=new File(dir,n.replaceAll("[/\\\\:]","-"));FileOutputStream o=new FileOutputStream(f);o.write(d);o.close();Uri u=Files.uri(f);if(m==null||m.isEmpty())m=mime(n);Intent i=new Intent(a).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);if(a.equals(Intent.ACTION_VIEW))i.setDataAndType(u,m);else i.setType(m).putExtra(Intent.EXTRA_STREAM,u).setClipData(ClipData.newRawUri(null,u));startActivity(a.equals(Intent.ACTION_VIEW)?i:Intent.createChooser(i,n));}
  @JavascriptInterface public String perms(){try{NotificationManager n=(NotificationManager)getSystemService(NOTIFICATION_SERVICE);return new JSONObject().put("notif",n.areNotificationsEnabled()).put("exact",Alarms.exact(MainActivity.this)).put("batt",((PowerManager)getSystemService(POWER_SERVICE)).isIgnoringBatteryOptimizations(getPackageName())).put("full",Build.VERSION.SDK_INT<34||n.canUseFullScreenIntent()).toString();}catch(JSONException e){return "{}";}}
  @JavascriptInterface public void reqPerm(final String p){runOnUiThread(new Runnable(){public void run(){Uri u=Uri.parse("package:"+getPackageName());if(p.equals("notif")){if(Build.VERSION.SDK_INT>=33)requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},2);else set(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE,getPackageName()));}else if(p.equals("app"))set(new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,u));else if(p.equals("exact"))set(new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM,u));else if(p.equals("batt"))set(new Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS,u));else if(p.equals("full"))set(new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT,u));}});}
  /** ask: anahtar elle açıldı. Kendiliğinden yenilemede izin penceresi açılmaz. */
  @JavascriptInterface public void calendar(final boolean ask){runOnUiThread(new Runnable(){public void run(){if(checkSelfPermission(Manifest.permission.READ_CALENDAR)==PackageManager.PERMISSION_GRANTED)cal();else if(ask)requestPermissions(new String[]{Manifest.permission.READ_CALENDAR},4);else send("calno","0");}});}
  @JavascriptInterface public void pinWidget(final String k){runOnUiThread(new Runnable(){public void run(){Class<?> c=k.equals("month")?WMonth.class:k.equals("leaf")?WLeaf.class:k.equals("agenda")?WAgenda.class:k.equals("pay")?WPay.class:k.equals("note")?WNote.class:k.equals("focus")?WFocus.class:k.equals("health")?WHealth.class:WQuick.class;AppWidgetManager m=AppWidgetManager.getInstance(MainActivity.this);if(!m.isRequestPinAppWidgetSupported()||!m.requestPinAppWidget(new ComponentName(MainActivity.this,c),null,null))send("toast",JSONObject.quote("Ana ekrana uzun basıp Widget’lar bölümünden ekleyebilirsin"));}});}
  @JavascriptInterface public void clipboardImage(final String id){
   io.execute(new Runnable(){public void run(){
    JSONObject r=new JSONObject();File f=null;
    try{
     r.put("id",id);
     android.content.ClipboardManager manager=(android.content.ClipboardManager)getSystemService(CLIPBOARD_SERVICE);
     ClipData clip=manager.getPrimaryClip();
     Uri uri=clip==null||clip.getItemCount()==0?null:clip.getItemAt(0).getUri();
     if(uri==null||!"content".equals(uri.getScheme())||"app.yaprak.files".equals(uri.getAuthority()))throw new IOException();
     ContentResolver resolver=getContentResolver();
     String type=resolver.getType(uri);
     if(type==null||!type.startsWith("image/"))throw new IOException();
     f=temp();
     try(InputStream in=resolver.openInputStream(uri);OutputStream out=new FileOutputStream(f)){copy(in,out);}
     r.put("type",type);r.put("url",put(f));f=null;
    }catch(Exception e){if(f!=null)f.delete();}
    send("http",r.toString());
   }});
  }
  @JavascriptInterface public void http(final String id,final String url,final String b){
   try{io.execute(new Runnable(){public void run(){send("http",syncRequest(id,url,b).toString());}});}
   catch(RejectedExecutionException e){Log.d("Yaprak","Eşitleme sırasında ekran kapandı");}
  }
  // İnternetsiz bir kablosuz ağda Android mobil veriyi varsayılan olarak seçebilir.
  // Sadece yerel Wi-Fi alt ağındaki adresler için ve VPN etkin değilken kullan.
  HttpURLConnection syncConnection(URL url)throws IOException{
   if(android.util.Patterns.IP_ADDRESS.matcher(url.getHost()).matches()){
    InetAddress target=InetAddress.getByName(url.getHost());
    if(target.isSiteLocalAddress()&&target instanceof Inet4Address){
     ConnectivityManager cm=(ConnectivityManager)getSystemService(CONNECTIVITY_SERVICE);
     Network active=cm.getActiveNetwork();
     NetworkCapabilities current=active==null?null:cm.getNetworkCapabilities(active);
     if(current==null||(!current.hasTransport(NetworkCapabilities.TRANSPORT_VPN)&&current.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR))){
      for(Network net:cm.getAllNetworks()){
       NetworkCapabilities cap=cm.getNetworkCapabilities(net);
       if(cap==null||!cap.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)||!cap.hasCapability(NetworkCapabilities.NET_CAPABILITY_NOT_VPN))continue;
       LinkProperties props=cm.getLinkProperties(net);
       if(props!=null)for(LinkAddress a:props.getLinkAddresses()){
        if(a.getAddress() instanceof Inet4Address&&a.getPrefixLength()>0&&sameSubnet(a.getAddress(),target,a.getPrefixLength()))
         return (HttpURLConnection)net.openConnection(url);
       }
      }
     }
    }
   }
   return (HttpURLConnection)url.openConnection();
  }
  JSONObject syncRequest(String id,String url,String b){
   JSONObject r=new JSONObject();HttpURLConnection c=null;File f=null;
   boolean received=false;
   try{
    r.put("id",id);
    URL u=new URL(url);
    boolean ping="/ping".equals(u.getPath());
    if(!"http".equals(u.getProtocol())||u.getUserInfo()!=null||u.getQuery()!=null||(!ping&&!"/y".equals(u.getPath())))throw new MalformedURLException();
    byte[] d=ping?null:Base64.decode(b,0);
    c=syncConnection(u);
    c.setInstanceFollowRedirects(false);c.setUseCaches(false);
    c.setConnectTimeout(4000);c.setReadTimeout(ping?5000:90000);
    if(!ping){
     c.setRequestMethod("POST");c.setDoOutput(true);
     c.setRequestProperty("Content-Type","application/octet-stream");
     c.setFixedLengthStreamingMode(d.length);
     try(OutputStream o=c.getOutputStream()){o.write(d);}
    }
    int status=c.getResponseCode();received=true;
    if(!"yaprak".equals(c.getHeaderField("X-App")))return r.put("err","NOT_YAPRAK");
    if(status!=200)return r.put("err","HTTP "+status);
    if(ping)return r.put("ping",true);
    f=temp();
    try(InputStream in=c.getInputStream();FileOutputStream out=new FileOutputStream(f)){copy(in,out);}
    r.put("url",put(f));f=null;
   }catch(IOException|RuntimeException|JSONException e){
    Log.w("Yaprak","Eşitleme bağlantısı: "+e.getClass().getSimpleName());
    String reason=syncFailure(e,received);
    try{r.put("err",reason);}catch(JSONException ignored){}
   }finally{
    if(f!=null)f.delete();
    if(c!=null)c.disconnect();
   }
   return r;
  }
  @JavascriptInterface public void getText(final String id,final String url){io.execute(new Runnable(){public void run(){JSONObject r=new JSONObject();try{r.put("id",id);try{if(!url.matches("(?i)https?://.*"))throw new IOException("Geçersiz adres");URL u=new URL(url);InputStream i=null;for(int k=0;k<6&&i==null;k++){HttpURLConnection c=(HttpURLConnection)u.openConnection();c.setConnectTimeout(15000);c.setReadTimeout(40000);c.setInstanceFollowRedirects(false);c.setRequestProperty("Accept","text/calendar, text/plain, */*");int s=c.getResponseCode();if(s>=300&&s<400&&c.getHeaderField("Location")!=null){u=new URL(u,c.getHeaderField("Location"));if(!u.getProtocol().startsWith("http"))throw new IOException("Geçersiz adres");continue;}if(s!=200)throw new IOException("HTTP "+s);i=c.getInputStream();}if(i==null)throw new IOException("Çok fazla yönlendirme");File f=temp();FileOutputStream o=new FileOutputStream(f);byte[] b=new byte[65536];int n;long t=0;while((n=i.read(b))>0){t+=n;if(t>20000000)throw new IOException("Çok büyük");o.write(b,0,n);}o.close();i.close();r.put("url",put(f));}catch(IOException e){r.put("err",String.valueOf(e.getMessage()));}}catch(JSONException e){}send("text",r.toString());}});}
  /** Günlük açıkken ekran görüntüsü ve son uygulamalar önizlemesi kapanır */
  @JavascriptInterface public void secure(final boolean on){runOnUiThread(new Runnable(){public void run(){if(on)getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);}});}
  @JavascriptInterface public boolean sttOk(){return Stt.ok(MainActivity.this);}
  @JavascriptInterface public boolean sttFileOk(){return Stt.fileOk(MainActivity.this);}
  /** Çözülecek kaydın parçaları: 16 kHz, 16 bit, tek kanal */
  @JavascriptInterface public void sttPut(String b,boolean first){try{FileOutputStream o=new FileOutputStream(Stt.pcm(MainActivity.this),!first);try{o.write(Base64.decode(b,0));}finally{o.close();}}catch(IOException e){Log.w("Yaprak",e);}}
  @JavascriptInterface public void stt(final String op){runOnUiThread(new Runnable(){public void run(){if(op.equals("stop"))Stt.stop();else if(op.equals("file"))Stt.start(MainActivity.this,true);else if(checkSelfPermission(Manifest.permission.RECORD_AUDIO)==PackageManager.PERMISSION_GRANTED)Stt.start(MainActivity.this,false);else requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO},11);}});}
  @JavascriptInterface public boolean bioOk(){return Bio.ok(MainActivity.this);}
  @JavascriptInterface public void focusClock(final long end,final boolean rest){
   bg.execute(new Runnable(){public void run(){
    NotificationManager manager=getSystemService(NotificationManager.class);
    final int id=374605;
    long remaining=end-System.currentTimeMillis();
    if(remaining<=0){manager.cancel(id);return;}
    try{
     NotificationChannel channel=new NotificationChannel("focus_clock","Odak sayacı",NotificationManager.IMPORTANCE_DEFAULT);
     channel.setSound(null,null);channel.enableVibration(false);
     manager.createNotificationChannel(channel);
     Intent intent=new Intent(MainActivity.this,MainActivity.class).setAction("app.yaprak.R")
        .putExtra("route","{\"go\":\"view\",\"v\":\"focus\"}").addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP);
     Notification.Builder clock=new Notification.Builder(MainActivity.this,"focus_clock")
        .setContentTitle(rest?"Mola":"Odaklan").setSmallIcon(R.drawable.n_leaf)
        .setContentIntent(PendingIntent.getActivity(MainActivity.this,id,intent,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE))
        .setOngoing(true).setOnlyAlertOnce(true).setCategory("stopwatch")
        .setWhen(end).setShowWhen(true).setUsesChronometer(true).setChronometerCountDown(true).setTimeoutAfter(remaining);
     if(Build.VERSION.SDK_INT>=36){
      Bundle extras=new Bundle();extras.putBoolean("android.requestPromotedOngoing",true);clock.addExtras(extras);
     }
     manager.notify(id,clock.build());
    }catch(RuntimeException ex){Log.w("Yaprak","Odak bildirimi gösterilemedi",ex);}
   }});
  }
  @JavascriptInterface public void bio(final String op,final String key){runOnUiThread(new Runnable(){public void run(){Bio.run(MainActivity.this,op,key);}});}
  @JavascriptInterface public void rules(final String j){bg.execute(new Runnable(){public void run(){Rules.save(getApplicationContext(),j);}});}
  @JavascriptInterface public void calOut(final String m){runOnUiThread(new Runnable(){public void run(){if(m.equals("off")||checkSelfPermission(Manifest.permission.WRITE_CALENDAR)==PackageManager.PERMISSION_GRANTED&&checkSelfPermission(Manifest.permission.READ_CALENDAR)==PackageManager.PERMISSION_GRANTED)CalOut.set(MainActivity.this,m);else{want=m;requestPermissions(new String[]{Manifest.permission.READ_CALENDAR,Manifest.permission.WRITE_CALENDAR},6);}}});}
  /** Samsung Hatırlatıcı dışarıya yazma kapısı vermiyor; metni paylaşım yoluyla alıyor */
  @JavascriptInterface public void reminder(final String t,final String x){runOnUiThread(new Runnable(){public void run(){Intent i=new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_SUBJECT,t).putExtra(Intent.EXTRA_TEXT,x);try{startActivity(new Intent(i).setPackage("com.samsung.android.app.reminder"));}catch(RuntimeException e){send("toast",JSONObject.quote("Samsung Hatırlatıcı bulunamadı"));startActivity(Intent.createChooser(i,t));}}});}
  /** Bilgisayarın adresi değiştiyse aynı ağda uygulamayı arar. */
  @JavascriptInterface public void scan(final int port){io.execute(new Runnable(){public void run(){final JSONArray out=new JSONArray();ExecutorService p=Executors.newFixedThreadPool(48);try{for(NetworkInterface n:Collections.list(NetworkInterface.getNetworkInterfaces()))for(InetAddress a:Collections.list(n.getInetAddresses())){if(!(a instanceof Inet4Address)||!a.isSiteLocalAddress())continue;byte[] q=a.getAddress();final String base=(q[0]&255)+"."+(q[1]&255)+"."+(q[2]&255)+".";for(int i=1;i<255;i++){final String h=base+i;p.execute(new Runnable(){public void run(){try{HttpURLConnection c=(HttpURLConnection)new URL("http://"+h+":"+port+"/ping").openConnection();c.setConnectTimeout(700);c.setReadTimeout(1500);if(c.getResponseCode()==200&&"yaprak".equals(c.getHeaderField("X-App")))synchronized(out){out.put(h+":"+port);}}catch(IOException|RuntimeException e){}}});}}}catch(SocketException|RuntimeException e){Log.w("Yaprak","Yerel ağa erişilemedi");}p.shutdown();try{p.awaitTermination(7,TimeUnit.SECONDS);}catch(InterruptedException e){}final String s;synchronized(out){s=out.toString();}runOnUiThread(new Runnable(){public void run(){if(ready&&!isDestroyed())w.evaluateJavascript("window._scan&&_scan("+JSONObject.quote(s)+")",null);}});}});}
 }
}
