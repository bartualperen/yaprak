package androidx.test.runner.lifecycle;
import android.app.*;import android.content.*;import android.os.*;import java.util.*;
public class ActivityLifecycleMonitorRegistry{static ActivityLifecycleMonitor m;public static void registerInstance(ActivityLifecycleMonitor x){m=x;}public static ActivityLifecycleMonitor getInstance(){return m;}}