package androidx.test.runner.lifecycle;
import android.app.*;import android.content.*;import android.os.*;import java.util.*;
public class ApplicationLifecycleMonitorRegistry{static ApplicationLifecycleMonitor m;public static void registerInstance(ApplicationLifecycleMonitor x){m=x;}public static ApplicationLifecycleMonitor getInstance(){return m;}}