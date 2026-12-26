from pathlib import Path
import shutil,xml.etree.ElementTree as ET
gradle=Path('android/app/build.gradle')
import re
text=gradle.read_text()
text=re.sub(r'(?m)^(\s*versionCode\s+)\d+',r'\g<1>21',text)
text=re.sub(r'(?m)^(\s*versionName\s+)"[^"]+"',r'\g<1>"2.1.0"',text)
gradle.write_text(text)
r=Path('android/app/src/main/res')
f=r/'values/styles.xml'
t=ET.parse(f)
s=t.find("style[@name='AppTheme.NoActionBarLaunch']")
assert s is not None and s.get('parent')=='Theme.SplashScreen'
for key,value in [('android:windowBackground','@drawable/splash'),('windowSplashScreenBackground','@color/mc_graphite'),('windowSplashScreenAnimatedIcon','@drawable/mc_launch'),('postSplashScreenTheme','@style/AppTheme.NoActionBar')]:
 item=s.find("item[@name='%s']"%key)
 if item is None:item=ET.SubElement(s,'item',name=key)
 item.text=value
for p in r.glob('drawable*/splash.png'):p.unlink()
shutil.copytree('branding/res',r,dirs_exist_ok=True)
t.write(f,encoding='utf-8',xml_declaration=True)
