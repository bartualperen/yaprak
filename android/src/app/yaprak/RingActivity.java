package app.yaprak;
import android.app.*;import android.content.*;import android.graphics.*;import android.graphics.drawable.GradientDrawable;import android.os.*;import android.view.*;import android.widget.*;import java.util.Calendar;import org.json.*;
/** Güçlü uyarı: kilit ekranında tam ekran. Sesi bildirimin kendisi çalar. */
public class RingActivity extends Activity{JSONObject x;int nid;
 @Override protected void onCreate(Bundle b){super.onCreate(b);getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);show(getIntent());}
 @Override protected void onNewIntent(Intent i){super.onNewIntent(i);show(i);}
 void show(Intent i){try{x=new JSONObject(i.getStringExtra("x"));}catch(Exception e){finish();return;}nid=i.getIntExtra("nid",0);final float d=getResources().getDisplayMetrics().density;LinearLayout l=new LinearLayout(this);l.setOrientation(LinearLayout.VERTICAL);l.setGravity(Gravity.CENTER_HORIZONTAL);l.setPadding((int)(28*d),(int)(56*d),(int)(28*d),(int)(36*d));l.setBackgroundColor(0xffc91f2b);
  Typeface t=Typeface.create(Typeface.createFromAsset(getAssets(),"archivo.ttf"),Typeface.BOLD);Calendar k=Calendar.getInstance();k.setTimeInMillis(x.optLong("at"));
  tv(l,String.format("%02d:%02d",k.get(Calendar.HOUR_OF_DAY),k.get(Calendar.MINUTE)),84,t,0);tv(l,x.optString("title"),30,t,20);tv(l,x.optString("body"),17,Typeface.DEFAULT,10);View s=new View(this);l.addView(s,new LinearLayout.LayoutParams(1,0,1));
  String q=x.optString("k");if(q.equals("task"))bt(l,"Tamamla","done",true);bt(l,"10 dakika ertele","sn10",!q.equals("task"));bt(l,"Kapat","x",false);setContentView(l);}
 void tv(LinearLayout l,String s,int sz,Typeface t,int m){TextView v=new TextView(this);v.setText(s);v.setTextSize(sz);v.setTypeface(t);v.setTextColor(-1);v.setGravity(Gravity.CENTER);LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,-2);p.topMargin=(int)(m*getResources().getDisplayMetrics().density);l.addView(v,p);}
 void bt(LinearLayout l,String s,final String a,boolean pri){float d=getResources().getDisplayMetrics().density;Button v=new Button(this);v.setText(s);v.setAllCaps(false);v.setTextSize(18);v.setTextColor(pri?0xffb81a25:-1);GradientDrawable g=new GradientDrawable();g.setCornerRadius(16*d);g.setColor(pri?-1:0x33ffffff);v.setBackground(g);v.setStateListAnimator(null);LinearLayout.LayoutParams p=new LinearLayout.LayoutParams(-1,(int)(60*d));p.topMargin=(int)(12*d);l.addView(v,p);v.setOnClickListener(new View.OnClickListener(){public void onClick(View w){Alarms.handle(RingActivity.this,a,x,nid);finish();}});}
}
