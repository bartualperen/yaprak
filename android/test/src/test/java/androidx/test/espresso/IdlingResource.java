package androidx.test.espresso;
import android.app.*;import android.content.*;import android.os.*;import java.util.*;
public interface IdlingResource{String getName();boolean isIdleNow();void registerIdleTransitionCallback(ResourceCallback c);interface ResourceCallback{void onTransitionToIdle();}}