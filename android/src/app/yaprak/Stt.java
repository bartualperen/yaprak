package app.yaprak;
import android.content.*;import android.media.AudioFormat;import android.os.*;import android.speech.*;import android.util.Log;import java.io.*;import java.util.*;import org.json.*;
/** Konuşmayı yazıya çevirir: canlı dikte veya (Android 13+) kaydedilmiş sesten. Tanımayı telefonun konuşma servisi yapar. */
final class Stt implements RecognitionListener{static Stt cur;final MainActivity a;final boolean file;SpeechRecognizer r;boolean off,local,seg;int empty;ParcelFileDescriptor rd;
 Stt(MainActivity a,boolean file){this.a=a;this.file=file;}
 static boolean ok(Context c){try{return SpeechRecognizer.isRecognitionAvailable(c);}catch(RuntimeException e){return false;}}
 static boolean fileOk(Context c){return Build.VERSION.SDK_INT>=33&&ok(c);}
 static File pcm(Context c){return new File(c.getCacheDir(),"ses.pcm");}
 static void start(MainActivity a,boolean file){stop();if(!ok(a)||file&&!fileOk(a)){a.stt("hata","Bu telefonda konuşma tanıma yok");return;}cur=new Stt(a,file);cur.local=Build.VERSION.SDK_INT>=31&&file&&SpeechRecognizer.isOnDeviceRecognitionAvailable(a);cur.open();}
 static void stop(){Stt s=cur;cur=null;if(s!=null)s.close();}
 void close(){off=true;if(r!=null){try{r.cancel();r.destroy();}catch(RuntimeException e){}r=null;}shut();if(file)pcm(a).delete();}
 void shut(){if(rd!=null)try{rd.close();}catch(IOException e){}rd=null;}
 void open(){try{if(r!=null)r.destroy();r=local?SpeechRecognizer.createOnDeviceSpeechRecognizer(a):SpeechRecognizer.createSpeechRecognizer(a);r.setRecognitionListener(this);listen();}catch(RuntimeException e){Log.w("Yaprak",e);fail("Konuşma tanıma başlatılamadı");}}
 Intent in(){return new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH).putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,RecognizerIntent.LANGUAGE_MODEL_FREE_FORM).putExtra(RecognizerIntent.EXTRA_LANGUAGE,"tr-TR").putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE,"tr-TR").putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS,true).putExtra(RecognizerIntent.EXTRA_MAX_RESULTS,1).putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE,a.getPackageName());}
 void listen(){Intent i=in();if(file){try{ParcelFileDescriptor[] p=ParcelFileDescriptor.createPipe();shut();rd=p[0];feed(p[1]);
   i.putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE,rd).putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_CHANNEL_COUNT,1).putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_ENCODING,AudioFormat.ENCODING_PCM_16BIT).putExtra(RecognizerIntent.EXTRA_AUDIO_SOURCE_SAMPLING_RATE,16000).putExtra(RecognizerIntent.EXTRA_SEGMENTED_SESSION,RecognizerIntent.EXTRA_AUDIO_SOURCE);}catch(IOException e){fail("Kayıt okunamadı");return;}}r.startListening(i);}
 void feed(final ParcelFileDescriptor w){final File f=pcm(a);new Thread(new Runnable(){public void run(){OutputStream o=new ParcelFileDescriptor.AutoCloseOutputStream(w);try{InputStream i=new FileInputStream(f);try{MainActivity.copy(i,o);o.write(new byte[32000]);}finally{i.close();}}catch(IOException e){}finally{try{o.close();}catch(IOException e){}}}},"ses").start();}
 void fail(String m){a.stt("hata",m);if(cur==this)cur=null;close();}
 void end(){a.stt("bitti","");if(cur==this)cur=null;close();}
 static String text(Bundle b){ArrayList<String> l=b==null?null:b.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);return l==null||l.isEmpty()||l.get(0)==null?"":l.get(0).trim();}
 void out(String k,String t){if(!off&&!t.isEmpty()){empty=0;a.stt(k,t);}}
 public void onPartialResults(Bundle b){out("ara",text(b));}
 public void onSegmentResults(Bundle b){seg=true;out("son",text(b));}
 public void onEndOfSegmentedSession(){if(!off)end();}
 public void onResults(Bundle b){if(off)return;out("son",text(b));if(file)end();else listen();}
 public void onError(int e){if(off)return;boolean lang=e==12||e==13;
  if(local&&(lang||!seg)){local=false;open();return;} // cihaz içi tanımada Türkçe yoksa telefonun öteki servisi denenir
  if(lang){fail("Telefonun konuşma tanıması Türkçeyi desteklemiyor");return;}
  if(e==SpeechRecognizer.ERROR_NO_MATCH||e==SpeechRecognizer.ERROR_SPEECH_TIMEOUT){if(file)end();else if(++empty<8)new Handler(Looper.getMainLooper()).postDelayed(new Runnable(){public void run(){if(!off&&r!=null)listen();}},250);else fail("Ses duyulmadı, dikte durdu");return;}
  if(!file&&(e==SpeechRecognizer.ERROR_RECOGNIZER_BUSY||e==SpeechRecognizer.ERROR_CLIENT)&&++empty<4){new Handler(Looper.getMainLooper()).postDelayed(new Runnable(){public void run(){if(!off)open();}},400);return;}
  fail(e==SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS?"Konuşma servisinin mikrofon izni yok":e==SpeechRecognizer.ERROR_NETWORK||e==SpeechRecognizer.ERROR_NETWORK_TIMEOUT||e==SpeechRecognizer.ERROR_SERVER?"Konuşma tanıma için internet gerekiyor":"Konuşma tanınamadı ("+e+")");}
 public void onReadyForSpeech(Bundle b){}public void onBeginningOfSpeech(){}public void onRmsChanged(float v){}public void onBufferReceived(byte[] b){}public void onEndOfSpeech(){}public void onEvent(int t,Bundle b){}
}
