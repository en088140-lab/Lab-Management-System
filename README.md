# LabSync — نظام حجز المعامل (واجهة + باك إند)

## التشغيل
```bash
npm install
npm start          # ثم افتحي http://localhost:3000
```
يلزم Node.js 22 أو أحدث. قاعدة البيانات SQLite تُنشأ تلقائيًا في `data/labsync.db` مع بيانات تجريبية.
متغيرات اختيارية: `PORT` و `JWT_SECRET` (غيّريه قبل أي نشر حقيقي).

## الحسابات (كلمة المرور للجميع `labsync123`)
`student1@` · `staff1@` · `admin1@` · `tech1@` + `university.edu` (والحساب `student2@` معطّل للتجربة).

## ماذا يفعل كل دور
| الدور | الصلاحيات |
| --- | --- |
| Student | يختار المبنى والمكان فقط ويشاهد الجدول (عرض فقط). لا حجز ولا إبلاغ. |
| Faculty Staff | يختار المبنى والمكان، يرى وصف المكان (الدور، المقاعد، الأجهزة)، يحجز، يعدّل/يلغي حجوزاته (المعمل، اليوم، الوقت، الغرض، الملاحظات وسبب التعديل)، ويبلّغ عن عطل أو تعارض. |
| Administrator | يوافق/يرفض الحجوزات، يضيف ويعدّل الأماكن (الدور، المقاعد، الأجهزة، الوصف)، يدير المستخدمين، يعالج التعارضات. |
| Technician | يرى الأعطال ويحدّث حالتها: Reported / In progress / Resolved. الجهاز يصبح Available عند Resolved فقط. |

## المزامنة
أي تغيير يحفظه السيرفر فورًا، والواجهة تجلب آخر البيانات كل 4 ثوانٍ، فيظهر المكان الجديد أو تغيّر حالة العطل أو القرار على الحجز عند كل المستخدمين بدون إعادة تحميل.

## الأمان
كلمات المرور مشفّرة بـ bcrypt، والجلسة JWT مدتها 8 ساعات، والصلاحيات تُفحص على السيرفر في كل طلب (وليس في الواجهة فقط)، وتحديد محاولات الدخول، والتحقق من المدخلات، ومنع الحجز المزدوج لنفس الفترة (409).

## واجهة API
`POST /api/login` · `GET /api/bootstrap` · `GET /api/spaces/:id/schedule` · `POST|PUT /api/spaces` (Admin) · `POST /api/bookings` · `PATCH /api/bookings/:id` · `POST /api/bookings/:id/decision` (Admin) · `POST /api/reports` (Staff) · `PATCH /api/reports/:id` (Technician/Admin) · `POST|PATCH /api/users` (Admin)


## Team Members

1. Eman Nabil
2. Ashrakat Nasr
3. Asmaa Saad
4. Asmaa Abdelnaser
5. Nada Mohamed
6. Nada Omar
