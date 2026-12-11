# Runway — гаргалтын ажлын жагсаалт

Сүүлд шинэчилсэн: 2026-12-11

Хийж дуусгасан зүйлийнхээ `[ ]`-г `[x]` болгоорой.

## 🔴 Яаралтай (аюулгүй байдал)

- [ ] **Repo эзэнд мэдэгдэх.** `orshikhjargal1990-prog` акаунтаас хортой код push хийгдсэн (`4933526` commit: `babel.config.js`-д нуусан JS, `init`/`service` скрипт, gradle `startApi` task). Эзэн нь компьютерээ шалгаж, нууц үг болон түлхүүрүүдээ солих хэрэгтэй.
- [ ] **`4933526`-г дахин татахгүй байх.** GitHub Desktop-ийн автоматаар pull хийдэг тохиргоог унтраах. Тэр commit-ийг reset эсвэл cherry-pick хийж болохгүй.
- [ ] **Metro серверийг дахин эхлүүлэх:** `npx expo start --clear` (cache цэвэрлэх).

## 🟠 Play Store-д upload хийхээс өмнө

- [x] **Package name-ээ эцэслэх:** `com.runningtrackerapp` хэвээр үлдээхээр шийдсэн.
- [ ] **Supabase migration ажиллуулах.** SQL Editor дээр `supabase/migrations/202612110001_account_deletion_and_moderation.sql`-г ажиллуулна. Үүнгүйгээр акаунт устгах, гомдол, блок ажиллахгүй.
- [ ] **Холбоо барих имэйл солих.** `src/native/legal.ts` дахь `LEGAL_CONTACT_EMAIL` (`support@runway.mn` бол түр жишээ) -г бодит имэйлээр солиод `npm run legal:build` ажиллуулна.
- [ ] **Privacy болон delete-account хуудсыг байршуулах.** `docs/` хавтсыг өөрийн хостинг дээр гаргана. `orshikhjargal1990-prog` акаунт хакдагдсан байж болзошгүй тул өөр хаяг ашиглахыг зөвлөж байна. Дараа нь `src/native/legal.ts` дахь `LEGAL_BASE_URL`-ийг шинэчилнэ.
- [ ] **Google Maps API key нэмэх.** `eas.json`-ийн production env-д `EXPO_PUBLIC_GOOGLE_MAPS_API_KEY` нэмнэ. Key-г package name `com.runningtrackerapp`-аар хязгаарлана. Үүнгүйгээр Android release дээр газрын зураг хоосон харагдана.
- [ ] **AAB-г дахин build хийх:** `eas build -p android --profile production`. Өмнөх build (versionCode 2)-д store-ийн шаардлагын засварууд ороогүй.

## 🟡 Play Console дээр

- [ ] **Апп үүсгэх:** нэр Runway, package `com.runningtrackerapp`, үндсэн хэл Mongolian (mn-MN), App, Free.
- [ ] **AAB-г Internal testing руу upload хийж, Play App Signing-ийг зөвшөөрөх.**
- [ ] **App content хэсгийг бөглөх:**
  - [ ] Privacy policy URL (`…/privacy-policy.html`)
  - [ ] Account deletion URL (`…/delete-account.html`)
  - [ ] Data safety: байршил, нэр, имэйл, зураг/видео, мессеж, апп доторх контент
  - [ ] Content rating асуулга
  - [ ] Foreground service (location) declaration, ажиллагааг харуулсан видео бичлэгтэй
  - [ ] Review хийх тест акаунт (имэйл, нууц үг)
  - [ ] Target audience: 13+
- [ ] **Store listing:** богино ба дэлгэрэнгүй тайлбар, screenshot, 512px icon, 1024×500 feature graphic.
- [ ] **Дараагийн хувилбаруудад:** `eas submit` ашиглахын тулд Google Play service account JSON үүсгэх.

## 🟢 Дараа нь хийх

- [ ] **Гомдол хянах.** Apple ирсэн гомдлыг 24 цагийн дотор шийдвэрлэхийг шаарддаг. Одоогоор Supabase-ийн `content_reports` хүснэгтээс шууд харна. Админ dashboard-д гомдол харах хэсэг нэмэх хэрэгтэй.
- [ ] **iOS App Store-д гаргахад бэлдэх:** Apple Developer акаунт, `eas build -p ios`, App Privacy хэсэг, тест акаунт.
- [ ] **Shop идэвхжүүлэх.** Бодит бараа болон QPay төлбөр холбогдсоны дараа `src/native/components/Shell.tsx` дахь `SHOP_ENABLED = true` болгоно.
- [ ] **Бодит утсан дээр турших:** бүртгүүлэх, нэвтрэх, гүйлт (дэлгэц унтарсан үед), газрын зураг, пост, гомдол/блок, акаунт устгах.

## Хийгдсэн ажил

- Бүртгэлийн тохиргоо: нэр, нууц үг, зураг солих, гарах (`ece8574`)
- Play Store-д бэлдсэн: нэр Runway, EAS тохиргоо, Android background location хассан (`5a0637c`)
- Store-ийн шаардлагууд (`3b7ab11`):
  - акаунт устгах
  - гомдол гаргах, блоклох
  - EULA болон нууцлалын бодлого
  - demo shop нуусан, хуурамч QPay төлбөрийг хассан
  - шаардлагагүй permission-уудыг цэвэрлэсэн
- Supabase-ийн дутуу хүснэгтүүдийг нэмсэн (repair SQL)
- EAS production AAB build хийсэн (versionCode 2). Дахин build хийх шаардлагатай.
