package app.yaprak;
import android.content.*;import android.graphics.*;import android.text.TextUtils;import android.text.TextPaint;import java.util.*;import org.json.*;
/** Widget resimleri. Ölçüler dp, D yoğunluk. */
final class Draw{
 final Context x;final float D;final boolean dark;final int alpha;final Canvas g;final TextPaint p=new TextPaint(Paint.ANTI_ALIAS_FLAG|Paint.SUBPIXEL_TEXT_FLAG|Paint.FILTER_BITMAP_FLAG);
 final int bg,ink,mute,line,red;static Typeface tf;
 Draw(Context x,Canvas g,float d,boolean dark){this.x=x;this.g=g;D=d;this.dark=dark;alpha=Data.opt(x).optInt("alpha",100)*255/100;bg=dark?0xff1a1c22:0xffffffff;boolean see=alpha<90;ink=dark||see&&dark?0xffeceef2:0xff14171f;mute=dark?0xffa3a9b8:0xff5a6070;line=dark?0xff2c3038:0xffe6e8ed;red=dark?0xffff6b70:0xffd01f2b;
  if(tf==null)try{tf=Typeface.createFromAsset(x.getAssets(),"archivo.ttf");}catch(RuntimeException e){tf=Typeface.DEFAULT_BOLD;}}
 void font(float sz,int w,int wd,int c){p.setShader(null);p.setStyle(Paint.Style.FILL);p.setTypeface(tf);p.setFontVariationSettings("'wght' "+w+", 'wdth' "+wd);p.setTextSize(sz*D);p.setColor(c);p.setTextAlign(Paint.Align.LEFT);p.setLetterSpacing(0);}
 void text(String s,float x0,float y,float max){g.drawText(max>0?TextUtils.ellipsize(s,p,max,TextUtils.TruncateAt.END).toString():s,x0,y,p);}
 void clip(String s,float x0,float y,float max){g.save();g.clipRect(x0,y-40*D,x0+max,y+20*D);g.drawText(s,x0,y,p);g.restore();}
 void rr(float l,float t,float r,float b,float rad,int c){p.setShader(null);p.setStyle(Paint.Style.FILL);p.setColor(c);g.drawRoundRect(l,t,r,b,rad,rad,p);}
 static int mix(int a,int b,float k){return Color.rgb((int)(Color.red(a)*k+Color.red(b)*(1-k)),(int)(Color.green(a)*k+Color.green(b)*(1-k)),(int)(Color.blue(a)*k+Color.blue(b)*(1-k)));}
 static int wa(int c,int a){return (c&0xffffff)|a<<24;}
 void card(float w,float h){rr(0,0,w,h,24*D,wa(bg,alpha));}
 // ---- duvar takvimi yaprağı
 void leaf(RectF r,String d,boolean list){float w=r.width(),h=r.height();boolean rd=Data.red(x,d);int c=rd?0xffcf1d29:0xff14171f;Calendar k=Data.pd(d);
  p.setShader(null);p.setStyle(Paint.Style.FILL);
  p.setShadowLayer(7*D,0,4*D,0x55000000);rr(r.left+2*D,r.top+6*D,r.right-2*D,r.bottom-2*D,4*D,0xffe4e0d8);p.clearShadowLayer();rr(r.left+1*D,r.top+5*D,r.right-1*D,r.bottom-4*D,4*D,0xfff1eee7);rr(r.left,r.top+4*D,r.right,r.bottom-7*D,4*D,0xfffffefb);
  float bh=Math.min(15*D,h*.085f);p.setShader(new LinearGradient(0,r.top,0,r.top+bh,0xff343a47,0xff14171f,Shader.TileMode.CLAMP));g.drawRoundRect(r.left-2*D,r.top,r.right+2*D,r.top+bh,4*D,4*D,p);p.setShader(null);p.setColor(0xfff2f2f2);g.drawCircle(r.centerX(),r.top+bh/2,bh*.26f,p);
  float L=r.left+w*.07f,R=r.right-w*.07f,u=Math.min(w,h*.92f)/D,y=r.top+bh;
  float hs=Math.max(9.5f,u*.078f);y+=hs*1.35f*D+h*.018f;font(hs,800,88,c);g.drawText(Data.AY[k.get(Calendar.MONTH)],L,y,p);p.setTextAlign(Paint.Align.RIGHT);g.drawText(""+k.get(Calendar.YEAR),R,y,p);y+=hs*.42f*D;p.setStrokeWidth(Math.max(1.5f*D,w*.007f));g.drawLine(L,y,R,y,p);
  JSONArray ev=less(Data.day(x,d));JSONArray hol=Data.hol(x,d);JSONObject lo=Data.w(x).optJSONObject("leaf");JSONArray lf=lo==null?null:lo.optJSONArray(d);
  float bot=r.bottom-7*D-h*.03f;float fs=Math.max(8.5f,Math.min(12f,u*.056f));
  // alt kısım: yer varsa günün kayıtları, yoksa hicri / ay / halk takvimi
  List<String[]> rows=new ArrayList<String[]>();if(list)for(int i=0;i<ev.length();i++){JSONObject e=ev.optJSONObject(i);if(e.optInt("d")==1)continue;rows.add(new String[]{e.optString("h",""),e.optString("t"),e.optString("c"),e.optString("l","")});}
  float room=h/D;int max=room<150?0:room<200?1:room<270?2:3;int n=Math.min(max,rows.size());
  if(room>=120&&lf!=null&&w/D>120){font(fs,550,95,0xff3d4250);float yy=bot;String a=lf.optString(0),b=lf.optString(1),e=lf.optString(3);boolean all=p.measureText(a)+p.measureText(b)+p.measureText(e)+40*D<R-L;boolean two=!all&&p.measureText(a)+p.measureText(e)+14*D<R-L;if(all||two){g.drawText(a,L,yy,p);p.setTextAlign(Paint.Align.RIGHT);g.drawText(e,R,yy,p);}else{p.setTextAlign(Paint.Align.CENTER);text(a,r.centerX(),yy,R-L);}if(all){p.setTextAlign(Paint.Align.LEFT);float tw=p.measureText(b)+15*D;font(fs,550,95,0xff3d4250);float la=L+p.measureText(a),re=R-p.measureText(e),mx=(la+re)/2-tw/2;moon(mx+5*D,yy-fs*.36f*D,5*D,(float)lf.optDouble(2));font(fs,550,95,0xff3d4250);g.drawText(b,mx+15*D,yy,p);}bot-=fs*1.45f*D;p.setColor(0x3314171f);p.setStrokeWidth(D);g.drawLine(L,bot,R,bot,p);bot-=5*D;}
  if(n>0){float rs=Math.max(10.5f,Math.min(13.5f,u*.062f)),rh=rs*1.62f*D;for(int i=n-1;i>=0;i--){String[] q=rows.get(i);boolean more=i==n-1&&rows.size()>n;float ty=bot-rh*.3f;float tx=L;Bitmap lg=Data.logo(x,q[3]);if(lg!=null){float s=rs*1.25f*D;p.setColor(-1);g.drawBitmap(lg,null,new RectF(tx,ty-s*.8f,tx+s,ty+s*.2f),p);tx+=s+5*D;}else{rr(tx,ty-rs*.85f*D,tx+3*D,ty+rs*.18f*D,1.5f*D,Data.col(q[2],0xff1e56d6));tx+=8*D;}
    if(!q[0].isEmpty()){font(rs,550,85,0xff5a6070);g.drawText(q[0],tx,ty,p);tx+=p.measureText(q[0])+5*D;}String mo=more?"+"+(rows.size()-n):"";font(rs,700,90,0xff5a6070);float mw=more?p.measureText(mo)+5*D:0;if(more){g.drawText(mo,R-mw+5*D,ty,p);}font(rs,650,92,0xff14171f);text(q[1],tx,ty,R-tx-mw);bot-=rh;}bot-=2*D;}
  else if(hol!=null&&room>=120){font(fs*1.08f,650,92,hol.optInt(1)==1?0xffcf1d29:0xff3d4250);p.setTextAlign(Paint.Align.CENTER);text(hol.optString(0),r.centerX(),bot-3*D,R-L);bot-=fs*1.7f*D;}
  float gs=Math.max(11,Math.min(u*.115f,(bot-y)/D*.2f));font(gs,800,92,c);p.setTextAlign(Paint.Align.CENTER);String gn=Data.GUN[Data.dow(d)];float gw=p.measureText(gn);if(gw>R-L){p.setTextSize(p.getTextSize()*(R-L)/gw);}g.drawText(gn,r.centerX(),bot-gs*.22f*D,p);bot-=gs*1.12f*D;
  String s=""+k.get(Calendar.DAY_OF_MONTH);font(100,900,64,c);p.setLetterSpacing(-.03f);p.setTextAlign(Paint.Align.CENTER);Rect b=new Rect();p.getTextBounds("0",0,1,b);float cap=b.height()/(100*D);float sz=Math.min((bot-y)*.86f/cap,(R-L)*.86f/(Math.max(p.measureText("28"),p.measureText(s))/(100*D)));p.setTextSize(sz);g.drawText(s,r.centerX(),y+(bot-y)/2+sz*cap/2,p);
  if(lf!=null&&!lf.optString(4).isEmpty()){float ss=Math.min(w*.16f,34*D);p.setTypeface(Typeface.DEFAULT);p.setFontVariationSettings(null);p.setLetterSpacing(0);p.setTextSize(ss);p.setTextAlign(Paint.Align.RIGHT);p.setColor(0xff000000);g.drawText(lf.optString(4),R+2*D,bot-2*D,p);}
  p.setTextAlign(Paint.Align.LEFT);}
 void moon(float cx,float cy,float r,float f){p.setShader(null);p.setColor(0xff3d4250);g.drawCircle(cx,cy,r+D*.7f,p);boolean w=f<.5f;float k=(float)Math.cos(2*Math.PI*f);Path a=new Path();for(int i=0;i<=20;i++){double t=-Math.PI/2+Math.PI*i/20;float X=cx+(w?1:-1)*(float)Math.cos(t)*r,Y=cy+(float)Math.sin(t)*r;if(i==0)a.moveTo(X,Y);else a.lineTo(X,Y);}for(int i=20;i>=0;i--){double t=-Math.PI/2+Math.PI*i/20;a.lineTo(cx+(w?1:-1)*k*(float)Math.cos(t)*r,cy+(float)Math.sin(t)*r);}a.close();p.setColor(0xffffe9a8);g.drawPath(a,p);}
 // ---- ay
 static int first(Context x){return Data.opt(x).optInt("first",1);}
 static String gridStart(Context x,String m){return Data.add(m+"-01",-((Data.dow(m+"-01")-first(x)+7)%7));}
 static int rows(Context x,String m){String s=gridStart(x,m);return !Data.add(s,28).startsWith(m)?4:!Data.add(s,35).startsWith(m)?5:6;}
 void chev(float cx,float cy,float s,int dir){p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(2.2f*D);p.setStrokeCap(Paint.Cap.ROUND);p.setStrokeJoin(Paint.Join.ROUND);p.setColor(ink);Path a=new Path();a.moveTo(cx-dir*s*.5f,cy-s);a.lineTo(cx+dir*s*.5f,cy);a.lineTo(cx-dir*s*.5f,cy+s);g.drawPath(a,p);p.setStyle(Paint.Style.FILL);}
 void month(RectF r,String m,boolean compact){float L=r.left+8*D,R=r.right-8*D,W=R-L;String T=Data.today();int yy=Integer.parseInt(m.substring(0,4)),mm=Integer.parseInt(m.substring(5,7))-1;
  float u=W/6,cy=r.top+25*D;font(22,800,86,ink);String t=Data.AY[mm];g.drawText(t,L+8*D,cy+8*D,p);float tw=p.measureText(t);font(22,500,86,mute);if(L+14*D+tw+50*D<L+3*u)g.drawText(""+yy,L+14*D+tw,cy+8*D,p);
  chev(L+3.5f*u,cy,5*D,-1);chev(L+4.5f*u,cy,5*D,1);float ax=L+5.5f*u;rr(ax-16*D,cy-16*D,ax+16*D,cy+16*D,10*D,dark?0xffeceef2:0xff14171f);p.setColor(dark?0xff14171f:-1);p.setStrokeWidth(2.4f*D);p.setStrokeCap(Paint.Cap.ROUND);g.drawLine(ax-6*D,cy,ax+6*D,cy,p);g.drawLine(ax,cy-6*D,ax,cy+6*D,p);
  float cw=W/7,top=r.top+66*D,H=r.bottom-8*D-top;int n=rows(x,m);float rh=H/n;String s=gridStart(x,m);
  for(int i=0;i<7;i++){int w=(first(x)+i)%7;font(11,650,92,w==0?red:mute);p.setTextAlign(Paint.Align.CENTER);g.drawText(Data.GK[w],L+cw*(i+.5f),r.top+60*D,p);}
  float ph=Math.max(13,Math.min(17,rh/D*.2f))*D;boolean dots=rh/D<48;float nh=dots?rh-9*D:Math.min(24*D,rh*.42f);if(!dots){float av=rh-nh-3*D;int k=(int)(av/(ph+1.5f*D))+1;float q=av/k-1.55f*D;if(q>=11f*D)ph=q;}float ps=Math.max(9,ph/D*.7f);
  for(int w=0;w<n;w++){float y=top+w*rh;p.setColor(line);p.setStrokeWidth(D);g.drawLine(L,y,R,y,p);
   int slots=dots?0:(int)((rh-nh-3*D)/(ph+1.5f*D));boolean[][] used=new boolean[7][12];int[] extra=new int[7];Set<String> placed=new HashSet<String>();
   for(int i=0;i<7;i++){String d=Data.add(s,w*7+i);boolean out=!d.startsWith(m);float X=L+i*cw;int a=out?90:255;boolean rd=Data.red(x,d);
    float ns=dots?Math.min(17,rh/D*.42f):17;float ny=y+(dots?rh*.46f:nh*.5f)+ns*.36f*D;if(d.equals(T)){font(ns,800,78,0);float bw=Math.max(p.measureText("28")+9*D,ns*1.5f*D);rr(X+cw/2-bw/2,ny-ns*.36f*D-ns*.72f*D,X+cw/2+bw/2,ny-ns*.36f*D+ns*.72f*D,7*D,red);}
    font(ns,750,78,wa(d.equals(T)?(dark?0xff14171f:0xffffffff):rd?red:i==6||Data.dow(d)==6?mute:ink,a));p.setTextAlign(Paint.Align.CENTER);g.drawText(""+Data.pd(d).get(Calendar.DAY_OF_MONTH),X+cw/2,ny,p);p.setTextAlign(Paint.Align.LEFT);
    JSONArray ev=less(Data.day(x,d));JSONArray hol=Data.hol(x,d);
    if(dots){int c=Math.min(4,ev.length());float dx=X+cw/2-(c-1)*3.2f*D;for(int j=0;j<c;j++){p.setColor(wa(Data.col(ev.optJSONObject(j).optString("c"),mute),a));if(rh<24*D){if(j==0)g.drawCircle(X+cw/2+13*D,y+rh*.5f,2.1f*D,p);}else g.drawCircle(dx+j*6.4f*D,y+rh-5*D,2.1f*D,p);}continue;}
    List<JSONObject> q=new ArrayList<JSONObject>();for(int j=0;j<ev.length();j++){JSONObject e=ev.optJSONObject(j);if(e.optInt("n")==1){if(placed.contains(e.optString("i")+e.optString("s")))continue;q.add(e);}}
    if(hol!=null&&hol.optInt(1)==1)try{q.add(new JSONObject().put("t",hol.optString(0)).put("k","hol"));}catch(JSONException z){}
    for(int j=0;j<ev.length();j++){JSONObject e=ev.optJSONObject(j);if(e.optInt("n")!=1)q.add(e);}
    for(int j=0;j<q.size();j++){JSONObject e=q.get(j);int l=0;while(l<12&&used[i][l])l++;boolean multi=e.optInt("n")==1;int span=1;
     if(multi){String key=e.optString("i")+e.optString("s");placed.add(key);while(i+span<7&&has(Data.add(d,span),key))span++;}
     int cap=slots-(q.size()-j>1||extra[i]>0?0:0);if(l>=cap||(l==cap-1&&q.size()-j>1&&!multi)){extra[i]+=q.size()-j;break;}
     for(int z=0;z<span;z++)used[i+z][l]=true;float py=y+nh+l*(ph+1.5f*D);pill(e,X+1.5f*D,py,X+cw*span-1.5f*D,py+ph,ps,a,multi);}
    if(extra[i]>0){int l=0;while(l<12&&used[i][l])l++;if(l<slots){font(ps,700,85,wa(mute,a));g.drawText("+"+extra[i],X+4*D,y+nh+l*(ph+1.5f*D)+ph*.76f,p);}}}}
  p.setTextAlign(Paint.Align.LEFT);}
 /** Dersler ay görünümünü doldurmasın; ajandada görünür */
 static JSONArray less(JSONArray a){JSONArray o=new JSONArray();for(int i=0;i<a.length();i++){JSONObject e=a.optJSONObject(i);if(!"lesson".equals(e.optString("k")))o.put(e);}return o;}
 boolean has(String d,String key){JSONArray a=Data.day(x,d);for(int i=0;i<a.length();i++){JSONObject e=a.optJSONObject(i);if(e.optInt("n")==1&&(e.optString("i")+e.optString("s")).equals(key))return true;}return false;}
 void pill(JSONObject e,float l,float t,float r,float b,float ps,int a,boolean multi){String k=e.optString("k"),tx=e.optString("t");int c=Data.col(e.optString("c"),0xff1e56d6);float base=t+(b-t)*.76f;boolean dn=e.optInt("d")==1;if(dn)a=a*55/100;
  if(k.equals("hol")){font(ps,700,82,wa(red,a));clip(tx,l+2*D,base,r-l-3*D);return;}
  if(k.equals("pay")){Bitmap lg=Data.logo(x,e.optString("l",""));float s=b-t;if(lg!=null){p.setColor(wa(-1,a));p.setAlpha(a);g.drawBitmap(lg,null,new RectF(l,t,l+s,b),p);}else rr(l,t,l+s,b,s*.27f,wa(c,a));font(ps,600,80,wa(ink,a));clip(tx,l+s+2.5f*D,base,r-l-s-3*D);return;}
  if(k.equals("task")){float s=(b-t)*.56f;p.setStyle(dn?Paint.Style.FILL:Paint.Style.STROKE);p.setStrokeWidth(1.5f*D);p.setColor(wa(dark?mix(c,-1,.7f):c,a));float ty=t+(b-t-s)/2;g.drawRoundRect(l+1.5f*D,ty,l+1.5f*D+s,ty+s,2.5f*D,2.5f*D,p);p.setStyle(Paint.Style.FILL);font(ps,550,80,wa(ink,a));clip(tx,l+s+5*D,base,r-l-s-6*D);if(dn)g.drawLine(l+s+5*D,(t+b)/2,Math.min(r,l+s+5*D+p.measureText(tx)),(t+b)/2,p);return;}
  if(multi||e.optString("h","").isEmpty()){rr(l,t,r,b,3.5f*D,wa(mix(c,0xff000000,.9f),a));font(ps,650,80,wa(-1,a));clip(tx,l+3.5f*D,base,r-l-5*D);}
  else{rr(l,t,r,b,2.5f*D,wa(mix(c,bg,dark?.3f:.14f),a));rr(l,t,l+2.5f*D,b,D,wa(c,a));font(ps,600,80,wa(ink,a));clip(tx,l+5*D,base,r-l-6*D);}}
 /** Ajanda başlığı için büyük gün sayısı */
 static Bitmap num(Context x,String s,float d,int c){Bitmap t=Bitmap.createBitmap(1,1,Bitmap.Config.ARGB_8888);Draw q=new Draw(x,new Canvas(t),d,false);q.font(46,900,66,c);q.p.setLetterSpacing(-.02f);Rect b=new Rect();q.p.getTextBounds(s,0,s.length(),b);Bitmap o=Bitmap.createBitmap(Math.max(1,b.width()+(int)(2*d)),Math.max(1,b.height()+2),Bitmap.Config.ARGB_8888);new Canvas(o).drawText(s,-b.left+d,-b.top+1,q.p);return o;}
}
