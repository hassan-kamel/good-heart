# قلب سليم

<div dir="rtl">

سجلّ يومي للعبادة، عربي أولًا: الصلوات الخمس، والقرآن، والأذكار، وما تحب أن تحافظ عليه.

**يعمل دون إنترنت بالكامل. لا حساب، ولا تسجيل دخول، وبياناتك لا تغادر هاتفك أبدًا.**

- تسجيل الصلوات يدويًا، أو بصوتك إن كان هاتفك يتعرّف على الكلام دون اتصال.
- مواقيت الصلاة تُحسب على الجهاز من موقعك.
- خطوات ومستويات وأوسمة وسلاسل وحديقة تنمو مع أيامك.
- نسخة احتياطية في ملف تحفظه حيث تشاء، واستعادة منه على أي هاتف.

## التثبيت

### أندرويد

حمّل ملف `qalb-saleem.apk` من آخر إصدار في صفحة [Releases](../../releases/latest)، ثم افتحه على
هاتفك واسمح بالتثبيت من هذا المصدر.

### آيفون

نوفّر ملف `qalb-saleem-unsigned.ipa` غير موقّع. وقّعه وثبّته بأداة مثل
[AltStore](https://altstore.io) أو [SideStore](https://sidestore.io) باستخدام حساب Apple الخاص بك.

## النسخة الاحتياطية

من صفحة الملف الشخصي اختر «حفظ نسخة في ملف». يحتوي الملف على كل سجلك، بما في ذلك أيام الإعفاء،
فاحفظه في مكان تثق به. «استعادة من ملف» تستبدل كل ما على الهاتف بما في الملف.

## الترخيص

GPL-3.0. انظر ملف [LICENSE](LICENSE).

</div>

---

# Qalb Saleem (قلب سليم)

An Arabic-first daily worship log: the five prayers, Quran, adhkar and the habits you want to
keep.

**It works fully offline. No account, no sign-in, and your data never leaves your phone.**

- Log prayers by hand, or by voice when your phone can recognize speech without a network.
- Prayer times are computed on the device from your location.
- Steps, levels, badges, streaks and a garden that grows with your days.
- Back up to a file you keep wherever you like, and restore it on any phone.

## Install

### Android

Download `qalb-saleem.apk` from the [latest release](../../releases/latest), open it on your phone
and allow installs from that source.

### iPhone

Each release has an unsigned `qalb-saleem-unsigned.ipa`. Sign and install it with a sideloading
tool such as [AltStore](https://altstore.io) or [SideStore](https://sidestore.io) and your own
Apple ID.

## Backup

On the Profile screen, tap "Save a copy to a file". The file holds your whole record, exemption
days included, so keep it somewhere you trust. "Restore from a file" replaces everything on the
phone with the file's contents.

## Build from source

Requires Node 24 and npm 12.

```bash
npm ci --include=dev
npm run verify
```

To build an Android APK or an iOS app yourself, see [apps/mobile/BUILD.md](apps/mobile/BUILD.md).
To contribute, see [CONTRIBUTING.md](CONTRIBUTING.md).

## How it is built

- `apps/mobile`: the Expo (React Native) app. `lib/local/` keeps every record in one SQLite
  database on the phone.
- `packages/core`: scoring, streaks, badges, quests, garden and prayer-time rules, shared and
  tested in Node.
- `packages/design-system`: colors, type and spacing.

## License

GPL-3.0. See [LICENSE](LICENSE).
