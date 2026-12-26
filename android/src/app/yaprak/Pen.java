package app.yaprak;
import android.view.*;
/** S Pen olayları: bazı Samsung sürümleri düğme basılıyken 211-214 numaralı eylemleri gönderir; WebView'in anladığı biçime çevirir. */
final class Pen{
 static String air(int k){switch(k){case KeyEvent.KEYCODE_AT:return "click";case KeyEvent.KEYCODE_POUND:return "dbl";case KeyEvent.KEYCODE_F7:return "next";case KeyEvent.KEYCODE_F8:return "prev";case KeyEvent.KEYCODE_F9:return "up";case KeyEvent.KEYCODE_F10:return "down";case KeyEvent.KEYCODE_F11:return "cw";case KeyEvent.KEYCODE_F12:return "ccw";}return null;}
 static boolean pen(MotionEvent e){int t=e.getToolType(0);return t==MotionEvent.TOOL_TYPE_STYLUS||t==MotionEvent.TOOL_TYPE_ERASER;}
 // WebView bazı cihazlarda kalem düğmelerini PointerEvent.buttons alanına taşımıyor.
 static final class Button {
  private static final int MASK=MotionEvent.BUTTON_STYLUS_PRIMARY|MotionEvent.BUTTON_STYLUS_SECONDARY|MotionEvent.BUTTON_SECONDARY|MotionEvent.BUTTON_TERTIARY;
  private boolean held;
  volatile boolean down;
  void reset(){held=down=false;}
  void update(MotionEvent e){
   int a=e.getActionMasked();
   if(a==MotionEvent.ACTION_CANCEL||a==MotionEvent.ACTION_BUTTON_RELEASE){reset();return;}
   if(a==MotionEvent.ACTION_BUTTON_PRESS)held=((e.getActionButton()|e.getButtonState())&MASK)!=0;
   if(a==MotionEvent.ACTION_HOVER_MOVE||a==MotionEvent.ACTION_HOVER_ENTER)held=(e.getButtonState()&MASK)!=0;
   if(a==MotionEvent.ACTION_UP){down=false;return;}
   down=held||(e.getButtonState()&MASK)!=0||e.getToolType(0)==MotionEvent.TOOL_TYPE_ERASER;
  }
 }
 static MotionEvent fix(MotionEvent e){int a=e.getAction();if(a<211||a>214)return e;int n=e.getPointerCount();MotionEvent.PointerProperties[] p=new MotionEvent.PointerProperties[n];MotionEvent.PointerCoords[] c=new MotionEvent.PointerCoords[n];
  for(int i=0;i<n;i++){p[i]=new MotionEvent.PointerProperties();e.getPointerProperties(i,p[i]);c[i]=new MotionEvent.PointerCoords();if(e.getHistorySize()>0)e.getHistoricalPointerCoords(i,0,c[i]);else e.getPointerCoords(i,c[i]);}
  int to=a==211?MotionEvent.ACTION_DOWN:a==212?MotionEvent.ACTION_UP:a==213?MotionEvent.ACTION_MOVE:MotionEvent.ACTION_CANCEL;int h=e.getHistorySize();
  MotionEvent r=MotionEvent.obtain(e.getDownTime(),h>0?e.getHistoricalEventTime(0):e.getEventTime(),to,n,p,c,e.getMetaState(),e.getButtonState()|MotionEvent.BUTTON_STYLUS_PRIMARY,e.getXPrecision(),e.getYPrecision(),e.getDeviceId(),e.getEdgeFlags(),e.getSource(),e.getFlags());
  for(int j=1;j<=h;j++){for(int i=0;i<n;i++)if(j<h)e.getHistoricalPointerCoords(i,j,c[i]);else e.getPointerCoords(i,c[i]);r.addBatch(j<h?e.getHistoricalEventTime(j):e.getEventTime(),c,e.getMetaState());}return r;}
}
