package app.yaprak;
import android.content.*;import android.graphics.RectF;import android.widget.RemoteViews;
public class WLeaf extends Wid{RemoteViews make(Context c,int id,int w,int h){RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.w_img);final String t=Data.today();
  paint(c,v,w,h,new P(){public void draw(Draw d,float W,float H){float a=10*d.D,ww=W-2*a,hh=H-2*a;if(hh>ww*1.5f)hh=ww*1.5f;if(ww>hh*1.05f)ww=hh*1.05f;d.leaf(new RectF((W-ww)/2,(H-hh)/2,(W+ww)/2,(H+hh)/2),t,true);}});
  v.setOnClickPendingIntent(R.id.tap,go(c,day(t)));v.setContentDescription(R.id.tap,Data.fmt(t)+" "+Data.GUN[Data.dow(t)]);return v;}}
