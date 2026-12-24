package app.yaprak;
import android.content.*;import android.view.View;import android.widget.RemoteViews;
public class WQuick extends Wid{static final int[] Q={R.id.q0,R.id.q1,R.id.q2,R.id.q3},B={R.id.qb0,R.id.qb1,R.id.qb2,R.id.qb3},I={R.id.qi0,R.id.qi1,R.id.qi2,R.id.qi3},T={R.id.qt0,R.id.qt1,R.id.qt2,R.id.qt3};
 RemoteViews make(Context c,int id,int w,int h){RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.w_quick);bg(c,v);String[] r={nw("event",null),nw("task",null),"{\"go\":\"note\",\"k\":\"text\"}","{\"go\":\"note\",\"k\":\"ink\"}"};
  for(int i=0;i<4;i++){boolean f=i==0;col(c,v,B[i],"setColorFilter",f?0xffc91f2b:0xfff3f4f7,f?0xffb01c27:0xff2a2e37);col(c,v,I[i],"setColorFilter",f?-1:0xff14171f,f?-1:0xffeceef2);col(c,v,T[i],"setTextColor",f?-1:0xff14171f,f?-1:0xffeceef2);v.setViewVisibility(T[i],h<62?View.GONE:View.VISIBLE);v.setOnClickPendingIntent(Q[i],go(c,r[i]));}return v;}}
