package app.yaprak;
import android.content.*;
public class Boot extends BroadcastReceiver{@Override public void onReceive(Context c,Intent i){Alarms.fire(c);Alarms.midnight(c);Wid.all(c);Rules.arm(c);}}
