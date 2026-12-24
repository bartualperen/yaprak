package androidx.test.espresso;
import android.app.*;import android.content.*;import android.os.*;import java.util.*;
public class IdlingRegistry{static final IdlingRegistry I=new IdlingRegistry();public static IdlingRegistry getInstance(){return I;}public Collection<Looper> getLoopers(){return new ArrayList<>();}public Collection<IdlingResource> getResources(){return new ArrayList<>();}}