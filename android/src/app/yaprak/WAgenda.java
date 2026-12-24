package app.yaprak;
import android.app.PendingIntent;import android.content.*;import android.net.Uri;import android.widget.RemoteViews;import java.util.Calendar;
public class WAgenda extends Wid{boolean pay(){return false;}
 RemoteViews make(Context c,int id,int w,int h){RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.w_list);bg(c,v);String t=Data.today();boolean p=pay();boolean n=night(c);
  int num=p?0:Data.pd(t).get(Calendar.DAY_OF_MONTH);if(p)v.setViewVisibility(R.id.hday,android.view.View.GONE);else v.setImageViewBitmap(R.id.hday,Draw.num(c,""+num,Math.min(3,c.getResources().getDisplayMetrics().density),0xffffffff));
  if(!p){boolean r=Data.red(c,t);col(c,v,R.id.hday,"setColorFilter",r?0xffd01f2b:0xff14171f,r?0xffff6b70:0xffeceef2);}
  v.setTextViewText(R.id.h1,p?"Ödemeler":Data.GUN[Data.dow(t)]);v.setTextViewText(R.id.h2,p?ListSvc.paySum(c):Data.AY[Data.pd(t).get(Calendar.MONTH)]+" "+t.substring(0,4));txt(c,v,R.id.h1,false);txt(c,v,R.id.h2,true);col(c,v,R.id.addi,"setColorFilter",0xff14171f,0xffeceef2);txt(c,v,R.id.empty,true);
  if(h<100){v.setViewVisibility(R.id.head,android.view.View.GONE);}
  Intent s=new Intent(c,ListSvc.class).setData(Uri.parse("w:"+(p?"pay":"ag")+id)).putExtra("pay",p);v.setRemoteAdapter(R.id.list,s);v.setEmptyView(R.id.list,R.id.empty);v.setTextViewText(R.id.empty,p?"Yaklaşan ödeme yok":"Önümüzdeki günler boş");
  v.setPendingIntentTemplate(R.id.list,PendingIntent.getActivity(c,p?2:1,new Intent(c,ActActivity.class).setData(Uri.parse("w:t"+p)),PendingIntent.FLAG_UPDATE_CURRENT|(android.os.Build.VERSION.SDK_INT>=31?PendingIntent.FLAG_MUTABLE:0)));
  v.setOnClickPendingIntent(R.id.head,go(c,p?"{\"go\":\"view\",\"v\":\"pay\"}":day(t)));v.setOnClickPendingIntent(R.id.empty,go(c,nw(p?"pay":"event",t)));v.setOnClickPendingIntent(R.id.add,go(c,nw(p?"pay":"task",t)));v.setContentDescription(R.id.add,"Ekle");return v;}}
