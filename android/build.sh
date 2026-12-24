#!/bin/bash
# Android SDK kurmadan derler. Gerekenler: java 17+, aapt2, zipalign, apksigner (Ubuntu paketleri); Maven Central: android.jar (robolectric android-all 15), res.jar (android-all 13), dx.jar (jakewharton dalvik-dx)
set -e; cd "$(dirname "$0")"; SDK=${SDK:?android.jar, res.jar ve dx.jar klasörü}; export JAVA_TOOL_OPTIONS= ; O=${OUT:-/tmp/yaprak-build}; rm -rf $O; mkdir -p $O/{gen,cls,assets}
cp assets/archivo.ttf $O/assets/; cp -r ../web $O/assets/web
aapt2 compile --dir res -o $O/res.zip
aapt2 link -o $O/a.apk -I $SDK/res.jar --manifest AndroidManifest.xml -A $O/assets --java $O/gen --auto-add-overlay -0 ttf -0 woff2 $O/res.zip
javac -nowarn -Xlint:-options -Xlint:-deprecation --release 8 -encoding UTF-8 -cp $SDK/android.jar -d $O/cls $(find src $O/gen -name '*.java')
# Bildirimdeki her sınıf gerçekten var mı? (yanlış ad widget'ları sessizce bozar)
for k in $(grep -oE '<(activity|receiver|service|provider) android:name="[^"]+"' AndroidManifest.xml | sed 's/.*name="\.\?//;s/"//'); do [ -f "$O/cls/app/yaprak/$k.class" ] || { echo "AndroidManifest.xml: $k sınıfı yok"; exit 1; }; done
java -Xmx2g -cp $SDK/dx.jar $(unzip -l $SDK/dx.jar | grep -o '[a-z/]*dx/command/Main.class' | head -1 | sed 's/.class//;s#/#.#g') --dex --min-sdk-version=26 --output=$O/classes.dex $O/cls
(cd $O && zip -q a.apk classes.dex); zipalign -f 4 $O/a.apk $O/b.apk
apksigner sign --ks imza.jks --ks-pass file:imza-parola.txt --out ${APK:-$O/Yaprak.apk} $O/b.apk; apksigner verify --min-sdk-version 26 -v ${APK:-$O/Yaprak.apk} | head -4; ls -la ${APK:-$O/Yaprak.apk}
