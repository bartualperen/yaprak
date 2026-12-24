package app.yaprak;
import android.appwidget.*;import android.content.*;import android.graphics.RectF;import android.view.View;import android.widget.RemoteViews;import java.util.*;
public class WMonth extends Wid{
 static final int[][] C={{R.id.c00,R.id.c01,R.id.c02,R.id.c03,R.id.c04,R.id.c05,R.id.c06},{R.id.c10,R.id.c11,R.id.c12,R.id.c13,R.id.c14,R.id.c15,R.id.c16},{R.id.c20,R.id.c21,R.id.c22,R.id.c23,R.id.c24,R.id.c25,R.id.c26},{R.id.c30,R.id.c31,R.id.c32,R.id.c33,R.id.c34,R.id.c35,R.id.c36},{R.id.c40,R.id.c41,R.id.c42,R.id.c43,R.id.c44,R.id.c45,R.id.c46},{R.id.c50,R.id.c51,R.id.c52,R.id.c53,R.id.c54,R.id.c55,R.id.c56}};
 static final int[] RW={R.id.r0,R.id.r1,R.id.r2,R.id.r3,R.id.r4,R.id.r5};
 /** Gezilen ay yalnız aynı gün hatırlanır; ertesi gün içinde bulunulan aya döner. */
 static int off(Context c,int id){SharedPreferences s=sp(c);return Data.today().equals(s.getString("md"+id,""))?s.getInt("m"+id,0):0;}
 @Override public void onReceive(Context c,Intent i){String a=i.getAction();if("prev".equals(a)||"next".equals(a)||"now".equals(a)){int id=i.getIntExtra("id",0),o="now".equals(a)?0:off(c,id)+("next".equals(a)?1:-1);o=Math.max(-2,Math.min(12,o));sp(c).edit().putInt("m"+id,o).putString("md"+id,Data.today()).apply();upd(c,AppWidgetManager.getInstance(c),id);}else super.onReceive(c,i);}
 static String month(int off){Calendar k=Data.cal();k.set(Calendar.DAY_OF_MONTH,1);k.add(Calendar.MONTH,off);return Data.ds(k).substring(0,7);}
 RemoteViews make(final Context c,int id,int w,int h){final int o=off(c,id);final String m=month(o);final boolean wide=w>=430&&w>h*1.25;RemoteViews v=new RemoteViews(c.getPackageName(),wide?R.layout.w_monthw:R.layout.w_month);
  paint(c,v,w,h,new P(){public void draw(Draw d,float W,float H){d.card(W,H);if(wide){float lw=W*.34f;android.graphics.Path q=new android.graphics.Path();float r=24*d.D;q.addRoundRect(0,0,lw,H,new float[]{r,r,0,0,0,0,r,r},android.graphics.Path.Direction.CW);d.p.setColor(d.dark?0xff7d141c:0xffc91f2b);d.g.drawPath(q,d.p);float lh=Math.min(H-32*d.D,(lw-32*d.D)*1.35f);d.leaf(new RectF(16*d.D,(H-lh)/2,lw-16*d.D,(H+lh)/2),Data.today(),true);d.month(new RectF(lw,0,W,H),m,false);}else d.month(new RectF(0,0,W,H),m,false);}});
  String s=Draw.gridStart(c,m),t=Data.today();int n=Draw.rows(c,m);
  for(int r=0;r<6;r++){v.setViewVisibility(RW[r],r<n?View.VISIBLE:View.GONE);if(r<n)for(int k=0;k<7;k++){String d=Data.add(s,r*7+k);v.setOnClickPendingIntent(C[r][k],go(c,day(d)));v.setContentDescription(C[r][k],Data.fmt(d)+", "+Data.day(c,d).length()+" kayıt");}}
  v.setOnClickPendingIntent(R.id.title,o==0?go(c,day(t)):self(c,"now",id));v.setOnClickPendingIntent(R.id.prev,self(c,"prev",id));v.setOnClickPendingIntent(R.id.next,self(c,"next",id));v.setOnClickPendingIntent(R.id.add,go(c,nw("event",t)));
  v.setContentDescription(R.id.prev,"Önceki ay");v.setContentDescription(R.id.next,"Sonraki ay");v.setContentDescription(R.id.add,"Etkinlik ekle");if(wide)v.setOnClickPendingIntent(R.id.leaf,go(c,day(t)));return v;}
}
