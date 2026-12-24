package app.yaprak;
import android.app.*;import android.content.*;import android.os.Bundle;import org.json.*;
/** Widget listesindeki dokunuşlar: işaretleme uygulamayı açmadan biter. */
public class ActActivity extends Activity{@Override protected void onCreate(Bundle b){super.onCreate(b);Intent i=getIntent();String op=i.getStringExtra("op"),id=i.getStringExtra("i"),s=i.getStringExtra("s");
  if("done".equals(op))Data.act(getApplicationContext(),"done",id,s);
  else if(id!=null)try{startActivity(new Intent(this,MainActivity.class).setAction("app.yaprak.R").putExtra("route",new JSONObject().put("go","open").put("id",id).put("s",s).toString()).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_CLEAR_TOP));}catch(JSONException e){}finish();}}
