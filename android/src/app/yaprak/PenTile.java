package app.yaprak;
import android.app.PendingIntent;import android.content.Intent;import android.os.Build;import android.service.quicksettings.*;
/** Hızlı ayarlar kutucuğu: boş kalem notu açar. */
public class PenTile extends TileService{
 static Intent intent(android.content.Context c){return new Intent("app.yaprak.R").setClass(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK).putExtra("route","{\"go\":\"note\",\"k\":\"ink\"}");}
 @Override public void onStartListening(){Tile t=getQsTile();if(t!=null){t.setState(Tile.STATE_INACTIVE);t.updateTile();}}
 @Override public void onClick(){Runnable r=new Runnable(){public void run(){if(Build.VERSION.SDK_INT>=34)startActivityAndCollapse(PendingIntent.getActivity(PenTile.this,77,intent(PenTile.this),PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT));else startActivityAndCollapse(intent(PenTile.this));}};if(isLocked())unlockAndRun(r);else r.run();}
}
