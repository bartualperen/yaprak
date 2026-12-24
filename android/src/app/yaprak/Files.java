package app.yaprak;
import android.content.*;import android.database.*;import android.net.Uri;import android.os.ParcelFileDescriptor;import android.provider.OpenableColumns;import java.io.*;
/** Eklerin başka uygulamada açılabilmesi için küçük dosya sağlayıcı: yalnız cache/out. */
public class Files extends ContentProvider{
 static File dir(Context c){File d=new File(c.getCacheDir(),"out");d.mkdirs();return d;}
 static Uri uri(File f){return new Uri.Builder().scheme("content").authority("app.yaprak.files").appendPath(f.getParentFile().getName()).appendPath(f.getName()).build();}
 File f(Uri u)throws FileNotFoundException{try{File b=dir(getContext()).getCanonicalFile(),f=new File(new File(b,u.getPathSegments().get(0)),u.getLastPathSegment()).getCanonicalFile();if(!f.getPath().startsWith(b.getPath()+File.separator)||!f.exists())throw new FileNotFoundException();return f;}catch(IOException e){throw new FileNotFoundException();}}
 @Override public boolean onCreate(){return true;}@Override public String getType(Uri u){return MainActivity.mime(u.getLastPathSegment());}
 @Override public ParcelFileDescriptor openFile(Uri u,String m)throws FileNotFoundException{File f=f(u);return ParcelFileDescriptor.open(f,m.contains("w")&&f.getName().equals("foto.jpg")?ParcelFileDescriptor.MODE_READ_WRITE|ParcelFileDescriptor.MODE_TRUNCATE:ParcelFileDescriptor.MODE_READ_ONLY);}
 @Override public Cursor query(Uri u,String[] p,String s,String[] a,String o){MatrixCursor c=new MatrixCursor(new String[]{OpenableColumns.DISPLAY_NAME,OpenableColumns.SIZE});try{File f=f(u);c.addRow(new Object[]{f.getName(),f.length()});}catch(FileNotFoundException e){}return c;}
 @Override public Uri insert(Uri u,ContentValues v){return null;}@Override public int delete(Uri u,String s,String[] a){return 0;}@Override public int update(Uri u,ContentValues v,String s,String[] a){return 0;}
}
