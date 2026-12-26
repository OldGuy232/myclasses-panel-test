# راهنمای تست My Classes Titanium V2.1 — Spark

هدف: نصب **MC Spark TEST** کنار برنامه قبلی، روی شاخه `titanium-test`. فایل سورس، APK نیست. برای تست از Firebase جدا و اطلاعات ساختگی استفاده کنید. از برنامه قبلی خروجی JSON بگیرید، بیرون از پوشه Git نگه دارید و برنامه قبلی را حذف نکنید. نصب جدا یعنی داده قبلی خودکار دیده نمی‌شود. هزینه‌ای برای Blaze یا سرور لازم نیست؛ از سهمیه رایگان Firebase، Gmail و GitHub Actions فراتر نروید. در صورت درخواست پرداخت ادامه ندهید.

## ۱. پروژه آزمایشی Firebase

۱. در [Firebase Console](https://console.firebase.google.com/) یک پروژه آزمایشی Spark انتخاب کنید. نام نمایشی با Project ID تفاوت دارد. Authentication → Sign-in method → Email/Password را فعال کنید. در Firestore Database پایگاه **(default)** در حالت Native و Production بسازید.

۲. از ZIP سورس، فایل `firestore.rules` را با ویرایشگر متن باز کنید. در Firestore Database → Rules، ابتدا قواعد قبلی را خارج پروژه ذخیره کنید؛ سپس **فقط در پروژه آزمایشی جدا** کل محتوای فایل را جایگزین و Publish کنید. اگر خطای قواعد دیدید ادامه ندهید. از Allow all استفاده نکنید. Push قوانین را منتشر نمی‌کند.

۳. Project settings → General → Your apps → Web (علامت `</>`)؛ در صورت نیاز وب‌اپ بسازید، Hosting لازم نیست. از firebaseConfig دو مقدار `projectId` و `apiKey` را بدون کوتیشن بردارید. این‌ها تنظیمات عمومی وب هستند، نه کلید خصوصی.

۴. در [تنظیمات Actions](https://github.com/OldGuy232/myclasses-panel-test/settings/variables/actions) → Variables → New repository variable دو مقدار زیر را بسازید. اگر متغیر قبلاً وجود دارد بررسی کنید تغییر آن روی Workflow‌های دیگر اثر نگذارد؛ این تنظیمات در سطح مخزن هستند.

- `MC_PROJECT_ID` ← مقدار projectId
- `MC_WEB_API_KEY` ← مقدار apiKey

## ۲. امضا قبل از اولین Build (اختیاری ولی توصیه‌شده)

بدون این مرحله ساخت ممکن است، ولی امضا می‌تواند در هر Build عوض شود. کلید زیر فقط برای دیباگ است، نه انتشار عمومی. در Git Bash با JDK 17 و keytool، فقط یک بار اجرا کنید. اگر فایل موجود است آن را بازنویسی نکنید.

```bash
mkdir -p "$HOME/MC-signing"
K="$HOME/MC-signing/spark21-debug.jks"
if [ ! -e "$K" ]; then
  keytool -genkeypair -keystore "$K" -storetype JKS -alias androiddebugkey -keyalg RSA -keysize 2048 -validity 10000 -storepass android -keypass android -dname 'CN=Android Debug,O=Android,C=US'
fi
keytool -list -keystore "$K" -alias androiddebugkey -storepass android && base64 -w 0 "$K" | clip.exe
```

در GitHub → Settings → Secrets and variables → Actions → **Secrets** → New repository secret، نام `MC_TEST_KEYSTORE_B64` و مقدار Paste از کلیپ‌بورد را ذخیره کنید. بعد کلیپ‌بورد را پاک و فایل کلید را خصوصی و خارج Git نگه دارید. هیچ‌وقت مقدار را در چت، Variables یا فایل پروژه ننویسید. فقط روی مخزن با دسترسی نوشتن قابل اعتماد استفاده کنید. در صورت خطای keytool، اول JDK را نصب کنید یا برای تست یک‌باره مرحله امضا را رد کنید.

## ۳. انتقال کد — فقط یک مسیر را انتخاب کنید

### مسیر A؛ پیشنهادی برای دست‌نخوردن پوشه قبلی

فقط `MC-Spark-Fresh.patch` را با همین نام در Downloads بگذارید. این مسیر مستقل از پوشه قدیمی است و ویرایش‌های اختصاصی آن را منتقل نمی‌کند. در Git Bash اجرا کنید:

```bash
(
set -e
cd "$HOME"
test ! -e MC-Spark-21 || { echo 'Folder already exists'; exit 1; }
git clone --branch titanium-test --single-branch https://github.com/OldGuy232/myclasses-panel-test.git MC-Spark-21
cd MC-Spark-21
test "$(git branch --show-current)" = titanium-test
test "$(git rev-parse HEAD)" = 4f7d850d19848167f8f788779515ce32b07d3bd9 || { echo 'Remote changed: STOP'; exit 1; }
P="$HOME/Downloads/MC-Spark-Fresh.patch"
git apply --check "$P"
git apply --index "$P"
git diff --cached --stat
)
```

در صورت خطا متوقف شوید. اگر Remote changed ظاهر شد تغییرات ریموت را بررسی کنید؛ شاخه را عقب نبرید. در صورت موفقیت:

```bash
cd ~/MC-Spark-21
```

### مسیر B؛ فقط برای پوشه‌ای که Patch قبلی روی آن اعمال شده

به جای مسیر A، یک کپی خصوصی از کل `MC-Titanium-New` بیرون Git بگیرید. این مسیر سه فایل قدیمی Functions را از سورس حذف می‌کند؛ سرویس آنلاین حذف یا Deploy نمی‌شود. اگر فایل env قدیمی دارید آن را به جای امن بیرون مخزن منتقل کنید. اگر تغییرات شخصی دیگری وجود دارد، به جای مخلوط کردن تغییرات، مسیر A را انتخاب کنید. فایل `MC-Spark-Incremental.patch` را به Downloads ببرید. Patch قبلی را دوباره نزنید.

```bash
cd ~/MC-Titanium-New && git status -sb
```

فقط در صورت نمایش titanium-test و تغییرات مورد انتظار قبلی:

```bash
(
set -e
cd ~/MC-Titanium-New
test "$(git branch --show-current)" = titanium-test
P="$HOME/Downloads/MC-Spark-Incremental.patch"
git apply --check "$P"
git apply "$P"
git add -- .github/workflows/build-apk.yml .gitignore README-FA.md capacitor.config.json firebase.json firestore.rules notifications/Code.gs notifications/appsscript.json www/access.js www/admin.js www/delta.js www/index.html www/restore.js
git add -u -- .
git diff --cached --stat
)
```

اگر check شکست خورد، ادامه ندهید و از مسیر A استفاده کنید. Patchها را روی هم نزنید.

### بازبینی، Commit و Push

در همان پوشه مسیر انتخابی، نام فایل‌های آماده ارسال را ببینید. هیچ بکاپ، فایل env، کلید، فایل شخصی، node_modules یا کد فعال functions نباید در نسخه نهایی باشد. اگر فایل غیرمنتظره‌ای دیدید، Commit نکنید.

```bash
git status -sb
git diff --cached --name-status
git diff --cached --check
git ls-files | grep -Ei '(^|/)(functions/|\.env|node_modules/)|backup.*json|\.(jks|keystore|b64)$'
```

فرمان آخر باید بی‌خروجی باشد. سپس:

```bash
(
set -e
test "$(git branch --show-current)" = titanium-test
git diff --cached --check
git commit -m 'Titanium 2.1 Spark test: admin, notifications and sync'
git push origin HEAD:refs/heads/titanium-test
)
```

اگر GitHub ورود خواست از ورود مرورگر استفاده کنید. در صورت رد Push به علت تغییرات ریموت، توقف کنید؛ Force نزنید. هیچ Merge یا PR به main لازم نیست.

## ۴. دانلود و نصب روی اندروید

۱. [Actions مخزن](https://github.com/OldGuy232/myclasses-panel-test/actions) → **Build Titanium Luxury APK**، نه Android Test. Push به titanium-test خودکار اجرا می‌شود. شاخه و آخرین Commit را بررسی کنید. اگر اجرا نشد، فعال بودن Actions و سهمیه رایگان را بررسی کنید. در صورت وجود Run workflow فقط titanium-test را انتخاب کنید.

۲. بعد از تیک سبز، پایین صفحه همان Run → Artifacts → **MyClasses-Titanium-APK**. وارد حساب GitHub باشید. ZIP را Extract و `app-debug.apk` را روی گوشی باز کنید. اجازه Install unknown apps را فقط برای فایل‌منیجر مورد اعتماد و موقتاً فعال کنید و بعد ببندید.

۳. نام برنامه **MC Spark TEST** با شناسه `com.myclasses.paneltest.spark21` است. اگر خطای امضا یا نصب دیدید، نسخه قبلی را حذف نکنید؛ امضا، شناسه، فضای خالی و نسخه اندروید را بررسی کنید. در صورت شکست Build، اولین مرحله قرمز و اولین خطای واقعی را بخوانید. Configure Firebase یعنی Variables؛ خطای 429 در npm ممکن است با اجرای مجدد در زمان دیگری رفع شود.

## ۵. راه‌اندازی اولین مدیر بدون واگذاری دسترسی اشتباه

۱. در نسخه جدید Teacher → Create account، با ایمیل `mohammad232fattahii@gmail.com`، نام، موبایل ایرانی و رمز جدید ثبت‌نام کنید. انتظار ثبت درخواست طبیعی است. اگر قبلاً حساب دارید Sign in بزنید و در صورت نیاز مشخصات را کامل کنید. اگر حساب را خودتان نساخته‌اید ابتدا با بازیابی رمز مالکیتش را احراز کنید.

۲. در Firebase → Authentication → Users، UID دقیق حساب خودتان را کپی کنید. در Firestore → Data → teachers → همان UID، ایمیل را تطبیق دهید. **فقط برای خودتان** `approved` را از نوع Boolean برابر true و `status` از نوع String برابر `approved` قرار دهید. سایر فیلدها را تغییر ندهید.

۳. در ریشه Firestore، Start collection → `admins` → Document ID همان UID (نه Auto-ID و نه ایمیل). فیلد `enabled` نوع Boolean برابر true و `email` نوع String دقیقاً برابر ایمیل حساب Firebase بسازید. سند مدیر از داخل برنامه قابل‌ساخت نیست.

۴. در گوشی دوباره Sign in، رمز محلی حداقل ۸ کاراکتری تعیین کنید. Settings → ارسال لینک تأیید ایمیل مدیر. لینک Firebase را در ایمیل باز کنید، از حساب برنامه خارج و دوباره وارد شوید تا توکن جدید بگیرید. اگر ایمیل قبلاً تأیید شده، مستقیم «مدیریت معلمان» ظاهر می‌شود. برای لغو مدیریت، enabled را false کنید. برای متقاضی عادی تأیید ایمیل پیش‌شرط ثبت درخواست نیست؛ مالکیت ایمیل و موبایل را مستقل بررسی کنید.

## ۶. اعلان گروهی Google Apps Script

۱. با حساب مدیر که به پروژه تست دسترسی IAM خواندن و نوشتن اسناد Firestore دارد، [Apps Script](https://script.google.com/) → New project. پروژه را خصوصی نگه دارید. دسترسی OAuth این اسکریپت از IAM حساب اجراکننده است، نه Rules برنامه؛ آن را با کسی به اشتراک نگذارید.

۲. محتوای `notifications/Code.gs` را جایگزین Code.gs کنید. در Project Settings گزینه Show appsscript.json manifest file in editor را روشن کنید. در Editor فایل appsscript.json را با محتوای `notifications/appsscript.json` جایگزین کنید و Save بزنید.

۳. Project Settings → Script Properties → Add script property: نام `PROJECT_ID` و مقدار همان Project ID فایربیس، نه شماره پروژه. اگر خطای API disabled گرفتید، Google Cloud project مرتبط با اسکریپت را بررسی کنید؛ در صورت نیاز اسکریپت را از Project Settings → Change project با **Project number** پروژه تست خودتان مرتبط کنید، تنظیمات OAuth و Test users را برای حساب خود تکمیل و Cloud Firestore API را در همان پروژه فعال کنید. پرداخت یا Blaze لازم نیست.

۴. در Editor تابع `notifyTeachers` را Run کنید. مجوزها را فقط برای اسکریپت خودتان بررسی و تأیید کنید. در نبود درخواست جدید ایمیلی نمی‌آید. در Executions وضعیت Completed را بررسی کنید. برای 403، حساب اجراکننده، IAM، فعال بودن API و مجوز OAuth را بررسی کنید؛ Rules را باز نکنید.

۵. Triggers → Add Trigger → notifyTeachers → Time-driven → Minutes timer → Every 15 minutes → Save. فقط یک Trigger بسازید. Deploy، Web App، App Password یا Service Account لازم نیست. برای توقف، Trigger را حذف کنید.

۶. درخواست‌های جدید با notificationSent=false، حداکثر ۲۵ مورد در یک نوبت بررسی می‌شوند. ایمیل فقط تعداد و مسیر مراجعه را دارد. خطاهای ارسال و سهمیه روی سند و خطاهای اجرا در Executions قابل بررسی هستند. با اتمام سهمیه، تلاش بعدی با اجرای بعدی انجام می‌شود. قفل و ثبت ارسال احتمال تکرار را کم می‌کنند؛ قطع ناگهانی بین ارسال و ثبت نتیجه می‌تواند ایمیل تکراری ایجاد کند. درخواست‌های قدیمی فاقد این فیلد در پنل دیده می‌شوند اما اعلان خودکار ندارند. برای یک درخواست قدیمی که واقعاً pending است، در صورت نیاز در کنسول notificationSent از نوع Boolean برابر false و notificationAttempts از نوع Number برابر 0 بسازید.

## ۷. تست پذیرش با داده ساختگی

- روی دستگاه دوم یا پروفایل اندروید مجزا، یک معلم آزمایشی ثبت کنید. برنامه پس از اولین ورود موفق به UID همان معلم متصل می‌شود. قبل از تأیید، ورود عادی نباید ممکن باشد.
- قبل از تصمیم‌گیری notifyTeachers را دو بار اجرا کنید. برای یک گروه جدید یک ایمیل و notificationSent=true انتظار می‌رود. در پنل مدیر جست‌وجو و تأیید را امتحان کنید. معلم دوباره وارد شود؛ نباید دکمه مدیریت ببیند.
- یک کلاس ساختگی، یک شاگرد و تکلیف ایجاد کنید. در حالت پرواز و در همان نشست باز، ویرایش و سپس اتصال مجدد و Sync را امتحان کنید. ورود سرد به حساب به اینترنت نیاز دارد. نخستین Sync هر نشست و Sync دستی، اسناد قبلی را کامل می‌خوانند؛ دفعات خودکار بعدی به changedAt متکی‌اند. بعد از تغییر با نسخه قدیمی Sync دستی بزنید. تغییر هم‌زمان یک رکورد روی چند دستگاه توصیه نمی‌شود؛ ساعت گوشی‌ها خودکار باشد.
- خروجی JSON آزمایشی بگیرید. ابتدا Restore با حالت ادغام، سپس اجرای تکراری و بررسی تعداد رکوردها. Replace ممکن است رکوردهای خارج از بکاپ را در ابر هم حذف کند؛ فقط در محیط دورریختنی تست کنید. از داده واقعی استفاده نکنید.
- لینک شاگرد و PIN را جداگانه ارسال کنید. ورود با PIN درست و غلط، تکلیف و رسید را بررسی کنید. میزبان فعلی `https://oldguy232.github.io/mc-student-v21/www/student.html` است. APK آن سایت را تغییر نمی‌دهد. از انتشار سورس معلم یا بکاپ روی سایت شاگرد خودداری کنید.
- مسدودسازی و فعال‌سازی مجدد معلم، رد یک درخواست دیگر، و کار پنل با Trigger خاموش را بررسی کنید. مسدودسازی دسترسی سرور را می‌بندد، داده محلی را پاک نمی‌کند. کنترل مجدد نشست آنلاین حدود هر پنج دقیقه و هنگام بازگشت انجام می‌شود.

این بسته برای تست است. قواعد زنده، Gmail، GitHub Actions، امضا و گوشی در محیط تهیه بسته آزمایش نشده‌اند. برای استفاده واقعی، قواعد دسترسی و سناریوهای هم‌زمانی و بازیابی را جداگانه با حساب‌های آزمایشی بررسی کنید.
