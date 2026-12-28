#!/bin/bash
# Kullanım: ./paket.sh <açılmış electron win32-x64 klasörü> <node_modules (resedit)> <çıktı.exe>
set -e; W=$(realpath "$1"); NM=$(realpath "$2"); OUT=$(realpath -m "$3"); cd "$(dirname "$0")"; T=$(mktemp -d)/Yaprak; cp -r "$W" "$T"
mv "$T/electron.exe" "$T/Yaprak.exe"; rm -f "$T/resources/default_app.asar"; find "$T/locales" -name '*.pak' ! -name 'tr.pak' ! -name 'en-US.pak' -delete
mkdir -p "$T/resources/app"; cp package.json main.js preload.js popup.html popup.js mini.html mini.js quick.html quick.js timer.html timer.js icon.png stt.js "$T/resources/app/"; N="$T/resources/app/node_modules"; mkdir -p "$N"
# yazıya çevirme: npm pack sherpa-onnx-node@2.0.4 sherpa-onnx-win-x64@2.0.4 seek-bzip@2.0.0 ve sherpa-onnx "asr-models" sürümündeki silero_vad.onnx; STT=<bunların açıldığı klasör>
for p in sherpa-onnx-node sherpa-onnx-win-x64 seek-bzip; do cp -r "$STT/$p/package" "$N/$p"; done; cp "$STT/silero_vad.onnx" "$T/resources/app/"; cp -r ../web "$T/resources/app/web"
NM="$NM" T="$T" node --input-type=module -e '
const fs=await import("fs"),R=await import(process.env.NM+"/resedit/dist/index.js"),f=process.env.T+"/Yaprak.exe";const exe=R.NtExecutable.from(fs.readFileSync(f),{ignoreCert:true}),res=R.NtExecutableResource.from(exe),ic=R.Data.IconFile.from(fs.readFileSync("icon.ico"));
for(const g of R.Resource.IconGroupEntry.fromEntries(res.entries))R.Resource.IconGroupEntry.replaceIconsForResource(res.entries,g.id,g.lang,ic.icons.map(i=>i.data));
const v=R.Resource.VersionInfo.fromEntries(res.entries)[0];v.setFileVersion(1,11,1,28);v.setProductVersion(1,11,1,28);for(const l of v.getAllLanguagesForStringValues())v.setStringValues(l,{ProductName:"Yaprak",FileDescription:"Yaprak",InternalName:"Yaprak",OriginalFilename:"Yaprak.exe",CompanyName:"Yaprak"});v.outputToResourceEntries(res.entries);res.outputResource(exe);fs.writeFileSync(f,Buffer.from(exe.generate()))'
makensis -V2 -INPUTCHARSET UTF8 -DSRC="$T" -DOUT="$OUT" kur.nsi; ls -la "$OUT"; echo "$T"
