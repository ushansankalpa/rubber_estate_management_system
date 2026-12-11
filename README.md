# රබර් වතු කළමනාකරණ පද්ධතිය | Rubber Estate Mobile & Web App

ශ්‍රී ලංකාවේ රබර් වතු සඳහාම විශේෂයෙන් නිර්මාණය කළ, **සිංහල (ප්‍රධාන භාෂාව)** සහ **English** ද්විභාෂා පහසුකම් සහිත **Android APK + iPhone (iOS) PWA + Web** පද්ධතියකි.

---

## 📱 Mobile App එක Phone එකට දාගන්නා ක්‍රම 3 (Android & iPhone)

### ක්‍රමය 1: Android සහ iPhone දෙකටම — Play Store / App Store නැතිව විනාඩියෙන් Install කිරීම (PWA)
මෙම ව්‍යාපෘතිය **Vercel** හෝ **Netlify** වෙත නොමිලේ Deploy කළ පසු ලැබෙන HTTPS ලින්ක් එක Phone එකෙන් විවෘත කරන්න:
- **Android (Chrome):** තිරයේ ඉහළින්ම එන **"Install"** බොත්තම ඔබන්න (හෝ Chrome Menu `⋮` → **Install app**). එවිට සාමාන්‍ය Android App එකක් ලෙසම Home Screen එකට Install වේ.
- **iPhone / iPad (Safari):** Safari browser එකෙන් විවෘත කර යට ඇති **Share `[↑]`** බොත්තම ඔබා **"Add to Home Screen"** ඔබන්න. iPhone Notch / Dynamic Island සහ Fullscreen පහසුකම් සහිතව සාමාන්‍ය iOS App එකක් ලෙසම ක්‍රියා කරයි.

### ක්‍රමය 2: Android `.apk` ගොනුවක් සාදා ගැනීම (Capacitor Native Android)
- **Android Studio මගින් (Computer එකෙන්):**
  ```bash
  npm run mobile:sync
  npm run mobile:android
  ```
  Android Studio විවෘත වූ පසු **Build → Build Bundle(s) / APK(s) → Build APK(s)** ක්ලික් කිරීමෙන් `app-debug.apk` ගොනුව ලබාගෙන ඕනෑම Android දුරකථනයකට Install කළ හැක.
- **Android Studio නොමැතිව Cloud හරහා ස්වයංක්‍රීයව APK එක ගැනීම (GitHub Actions):**
  මෙම project එකේ `.github/workflows/build-android-apk.yml` ගොනුව සකසා ඇත. ඔබ GitHub වෙත code එක Push කළ සැණින් GitHub Actions තුළ ස්වයංක්‍රීයව **`rubber-estate-android-apk`** නමින් `.apk` ගොනුව Build වී Download කරගැනීමට ලැබේ! (GitHub Repo Settings → Secrets තුළ `VITE_SUPABASE_URL` සහ `VITE_SUPABASE_ANON_KEY` එක් කරන්න).

### ක්‍රමය 3: එකම Wi-Fi ජාලයේදී Phone එකෙන් සජීවීව පරීක්ෂා කිරීම
```bash
npm run dev
```
Terminal එකේ පෙන්වන `Network: http://192.168.x.x:5173` ලිපිනය ඔබේ Phone එකේ Browser එකේ ටයිප් කර ක්ෂණිකව පරීක්ෂා කළ හැක.

---

## ප්‍රධාන පහසුකම් (Key Features)

1. **දෛනික කිරි සහ පැමිණීම සටහන් කිරීම** (`src/pages/DailyEntryPage.tsx`)
2. **කිරි ටැංකිය සහ ලොරි "බෝලේ" (150 → ×0.4) ගණනය** (`src/pages/LorryCollectionPage.tsx`)
3. **සේවක වැටුප්, අත්තිකාරම් සහ WhatsApp / Printable සිංහල පඩි පත** (`src/pages/WorkersPayrollPage.tsx`)
4. **ඔට්ටපාලු සහ වත්තේ වෙනත් වියදම්** (`src/pages/ScrapAndExpensesPage.tsx`)
5. **හිමිකරු (Owner) සහ වත්ත බලාගන්නා (Supervisor) වෙනම Mobile ප්‍රවේශයන්** + **Supabase Cloud Sync**
