package androidx.test.runner.intent;
import android.app.*;import android.content.*;import android.os.*;import java.util.*;
public class IntentMonitorRegistry{static IntentMonitor m;public static void registerInstance(IntentMonitor x){m=x;}public static IntentMonitor getInstance(){return m;}}