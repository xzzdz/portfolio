// เนื้อหาหน้า "เจาะลึกฟีเจอร์ : มุมมองวันที่ (Shared Space)" (Chaoperty Web Admin, พ.ย. 2569)
// ข้อเท็จจริงทั้งหมดอ้างจากโค้ดใน lib/ChaoArea/Daily_View/v2, contract_save_guard.dart, Shared_Space,
// Rental_Information.dart และเทสต์ของระบบจริง (test/ChaoArea/Daily_View, contract_save_guard_test)
import type { L } from "@/lib/i18n";

export type Note = { id: string; title: L; problem: L; approach: L; result?: L };
/** งานที่ส่งในรอบเดียวกัน — `demo` = query ของเดโม่เต็มจอที่เปิดไปดูของจริงได้ */
export type Shipped = { id: string; icon: string; tag: string; title: L; problem: L; points: L[]; demo: { q: string; hint: L } };

/** query ของเดโม่ที่เปิดมาที่มุมมองวันที่ โซน E ลานรายวัน */
export const dailyDemoQuery = "page=area&view=daily&zone=z-E";

export const timeline = {
  slug: "rental-timeline",
  name: { th: "มุมมองวันที่ (Shared Space)", en: "Daily View (Shared Space)" } satisfies L,
  kicker: { th: "เจาะลึกฟีเจอร์ · Chaoperty Web Admin", en: "Feature deep dive · Chaoperty Web Admin" } satisfies L,
  tagline: {
    th: "หนึ่งพื้นที่ หนึ่งวัน หนึ่งสัญญา — หลายร้านใช้ล็อกเดียวกันได้คนละวัน ดูได้ทีละสัปดาห์ เดือน หรือทั้งปี และตรวจวันชน พื้นที่ที่ยังไม่แชร์ และโควตา ให้จบก่อนไปหน้าทำสัญญา",
    en: "One area, one day, one contract — several shops can share a stall on different weekdays. Read it by week, month or year, and catch clashes, unshared spaces and quota limits before the contract form even opens.",
  } satisfies L,
  meta: [
    { k: { th: "บทบาท", en: "Role" }, v: { th: "ออกแบบหน้าจอและพัฒนาฝั่งหน้าบ้านทั้งฟีเจอร์ (V1 → V2)", en: "Designed the screens and built the whole front end (V1 → V2)" } },
    { k: { th: "ช่วงเวลา", en: "When" }, v: { th: "พฤศจิกายน 2569 · V2 ตามเอกสาร AC 16 พ.ย.", en: "November 2026 · V2 from the 16 Nov AC spec" } },
    { k: { th: "ขนาดงาน", en: "Size" }, v: { th: "~10,900 บรรทัด Dart (V2) · 178 เทสต์", en: "~10,900 lines of Dart (V2) · 178 tests" } },
    { k: { th: "เทคโนโลยี", en: "Stack" }, v: { th: "Flutter Web · MVVM · ChangeNotifier · REST (PHP)", en: "Flutter Web · MVVM · ChangeNotifier · REST (PHP)" } },
  ] as { k: L; v: L }[],

  tour: [
    { th: "โซน E ลานรายวัน สัปดาห์นี้ (เริ่มวันอาทิตย์) : E01 ป้าย SS ×2 = ร้านดอกไม้ จ.–ศ. กับร้านพวงมาลัย ส.–อา. ใช้ล็อกเดียวกันคนละวัน", en: "Zone E (daily stalls), this week (Sunday first): E01 says SS ×2 — a florist Mon–Fri and a garland stall Sat–Sun share one stall" },
    { th: "\"หาพื้นที่ว่าง\" → เลือก ศ. ส. → \"ว่าง\" : รายการเหลือเฉพาะพื้นที่ที่ว่างวันนั้น ตรงครบทุกวันขึ้นก่อน", en: "“Find free space” → pick Fri and Sat → “Free”: only stalls free on those days stay, full matches first" },
    { th: "กดช่อง \"+ ว่าง\" ของ E03 → ฟอร์มสัญญาใหม่ตรวจวันให้ แล้ว \"ถัดไป: กรอกสัญญา\" ไปหน้าทำสัญญาที่กรอกช่วงและวันขายไว้แล้ว", en: "Click a “+ Free” cell on E03 → the new-contract form checks the days, then “Next” opens the contract page with the term and days filled in" },
    { th: "E08 : วันอาทิตย์มีสองสัญญาใช้วันเดียวกัน (ข้อมูลเก่า) → \"ดูวิธีแก้\" บอกว่าต้อง CC ใบไหน ตั้งแต่วันไหน", en: "E08: two contracts use the same Sunday (legacy data) → “How to fix” says which one to CC, and from when" },
    { th: "\"เดือน\" = ตารางพื้นที่ × วันของทั้งโซน กดชื่อพื้นที่ = ปฏิทินเดือน / \"ทั้งปี\" = แถบสัญญา เส้นต่อสัญญา และส่วนที่ถูก CC", en: "“Month” = every stall × every day; click a stall for its calendar / “Year” = contract bars, renewal links and CC'd parts" },
    { th: "\"เปิดสัญญา ›\" → หน้าสัญญา → เอกสาร → พิมพ์สัญญาเช่า (ผู้ให้เช่า + พยาน) แล้วดูการพิมพ์ในแท็บ \"ประวัติ\"", en: "“Open contract ›” → contract page → Documents → print the lease (lessor + witnesses), then find the print in the “History” tab" },
  ] as L[],

  problem: {
    before: {
      th: "V1 ตอบได้ว่าใครขายวันไหน แต่ระบบยังไม่มีกติกาว่าล็อกหนึ่งใช้ร่วมกันได้แค่ไหน — ทำสัญญาใหม่ทับวันของสัญญาเดิมได้ ข้อมูลเก่ามีสองร้านในวันเดียวกัน และสัญญาที่ถูก CC ยังนับว่าใช้พื้นที่ถึงวัน CC สัญญาใหม่จึงเริ่มวันนั้นไม่ได้ เอกสาร AC (16 พ.ย.) จึงกำหนดกติกา \"Shared Space + Patch CC\" ที่ฝั่ง backend ยังไม่มี",
      en: "V1 answered who sells when, but nothing enforced how a stall may be shared — a new contract could land on an existing one's days, old data had two shops on the same day, and a CC'd contract still held the space on the CC date, so nothing new could start that day. The AC spec (16 Nov) defined the “Shared Space + Patch CC” rules, which the backend didn't have yet.",
    } satisfies L,
    after: {
      th: "V2 เป็นมุมมองใหม่ที่สร้างบนกติกานั้น : วันขายของสัญญาเป็น weekday_mask 7 บิต ตรวจชนด้วย & ที่ฟังก์ชันเดียว ดูได้สัปดาห์ เดือน และทั้งปี ป้ายบอกว่าพื้นที่ว่าง ส่วนตัว หรือแชร์แล้ว และฟอร์มสัญญาใหม่ไม่ปล่อยไปหน้าทำสัญญาจนกว่าวันจะไม่ชน พื้นที่แชร์แล้ว และโควตายังพอ — พอ backend เพิ่มด่านตรวจตอนบันทึก หน้าทำสัญญาก็รองรับคำตอบ \"blocked\" ด้วย",
      en: "V2 is a new view built on those rules: selling days become a 7-bit weekday_mask and a single & finds clashes; it reads by week, month or year; badges say whether a stall is free, private or shared; and the new-contract form won't hand over to the contract page until the days are clear, the space is shared and the quota allows it. When the backend later added its own save-time check, the contract page learned to handle its “blocked” reply too.",
    } satisfies L,
  },

  built: [
    { icon: "CalendarRange", title: { th: "สัปดาห์ / เดือน / ทั้งปี", en: "Week / month / year" }, text: { th: "สัปดาห์ = แถบ 7 วันของทุกพื้นที่ + ช่องรายวัน · เดือน = ตารางพื้นที่ × วันทั้งโซน กดเข้าเป็นปฏิทิน · ทั้งปี = 12 ช่องรายเดือน + แถบสัญญา", en: "Week = a 7-day strip per stall plus day cells · Month = stalls × days for the zone, drilling into a calendar · Year = 12 month cells plus contract bars" } },
    { icon: "Users", title: { th: "พื้นที่แชร์ (SS)", en: "Shared spaces (SS)" }, text: { th: "สัญญาที่เลือกน้อยกว่า 7 วันเป็น SS เอง ไม่มีสวิตช์ · ป้าย ว่าง / n สัญญา / SS ×N บอกสภาพพื้นที่ในช่วงที่ดู", en: "A contract on fewer than 7 days is SS automatically, no switch · badges free / n contracts / SS ×N describe the stall in the range on screen" } },
    { icon: "Filter", title: { th: "หาพื้นที่ว่างตามวัน", en: "Find space by weekday" }, text: { th: "เลือกวัน (เช่น ศ. ส.) + ว่าง/มีคนใช้ + ช่วง 1 / 4 / 12 สัปดาห์ — ตรงครบทุกวันขึ้นก่อน ไม่นับวันที่ผ่านแล้วและวันปิดพิเศษ", en: "Pick weekdays (e.g. Fri, Sat) + free / in use + 1, 4 or 12 weeks — full matches first; past days and special closures don't count" } },
    { icon: "ShieldCheck", title: { th: "ฟอร์มสัญญาใหม่ที่ตรวจก่อน", en: "A form that checks first" }, text: { th: "ประเภท + อายุสัญญา → วันสิ้นสุด · ชิป 7 วันบอกว่าว่าง ติดใคร หรือล็อก · บอกเหตุที่ไปต่อไม่ได้ (ช่วงผิด ไม่มีวันนั้น ตลาดปิด ชน ยังไม่แชร์ โควตาเต็ม) พร้อมปุ่มแก้", en: "Rental type + length → end date · 7 day chips say free, taken by whom, or locked · every blocker (bad range, missing weekday, market closed, clash, not shared, quota full) comes with a fix button" } },
    { icon: "GitBranch", title: { th: "วันซ้อนพร้อมวิธีแก้", en: "Overlaps with a fix" }, text: { th: "ข้อมูลเก่าที่สองสัญญาใช้วันเดียวกันขึ้น ! ที่ช่องวัน แล้วบอกว่าแก้ใบไหน : CC ใบที่เริ่มก่อน / แก้วัน CC ที่ช้าไป / ยกเลิกใบเสนอราคา", en: "Legacy days used by two contracts get a ! and the fix: CC the earlier one / move a CC that's too late / cancel the quotation" } },
    { icon: "Gauge", title: { th: "โควตาพื้นที่ของโซน", en: "Zone quota" }, text: { th: "นับสัญญาที่มีผลวันนี้ 1 สัญญา = 1 พื้นที่ แถบสีบอกใกล้เต็ม/เต็ม และฟอร์มบอกว่าสัญญาใหม่จะทำให้ใช้เป็นเท่าไร", en: "Counts contracts in effect today, 1 contract = 1 area; the bar warns when it's nearly full, and the form shows what the new contract does to it" } },
  ] as { icon: string; title: L; text: L }[],

  /** ภาพมุมมองสัปดาห์ของ E08 (ส่วนตัวบางวัน + วันซ้อน + ตลาดปิด) */
  anatomy: [
    { n: 1, text: { th: "แถวพื้นที่ : แถบ 7 วันสีอ่อนตามสถานะของสัญญาที่ใช้วันนั้น กรอบเขียว = ว่าง", en: "Stall row: a 7-day strip tinted by the status of whoever uses each day; green outline = free" } },
    { n: 2, text: { th: "ป้ายพื้นที่ : ว่าง / n สัญญา (ส่วนตัว) / SS ×N (แชร์แล้ว N = มีผลพร้อมกันมากสุด)", en: "Stall badge: free / n contracts (private) / SS ×N (shared, N = most in effect at once)" } },
    { n: 3, text: { th: "ช่องวัน : ตัวอักษร A, B = สัญญาเรียงตามวันเริ่ม ขอบบนเป็นสีสถานะ กดแล้วเปิดสัญญา", en: "Day cell: letters A, B = contracts by start date, the top edge in status colour; click to open" } },
    { n: 4, text: { th: "แม่กุญแจ = ว่าง แต่พื้นที่ยังเป็นของสัญญาส่วนตัว ต้องเปิดแชร์ก่อน", en: "Lock = free, but the stall still belongs to a private contract — share it first" } },
    { n: 5, text: { th: "ติดสองสัญญาในวันเดียว = วันซ้อน แถบด้านล่างบอกวิธีแก้", en: "Two contracts on one day = an overlap; the strip below says how to fix it" } },
    { n: 6, text: { th: "ลายทแยง = ตลาดปิด / สัปดาห์เริ่มวันอาทิตย์ ป้ายเขียว = วันนี้", en: "Hatched = market closed / weeks start on Sunday, the green pill = today" } },
  ] as { n: number; text: L }[],

  decisions: [
    { title: { th: "บนจอเริ่มวันอาทิตย์ ตรรกะยังเริ่มวันจันทร์", en: "Sunday first on screen, Monday first in the logic" }, text: { th: "ผู้ใช้ขอให้เหมือนปฏิทินไทย (20 พ.ย.) — ทุกจุดบนจอเรียง อา. → ส. ผ่านลำดับเดียว (kSsWeekOrder) ส่วนข้อมูลและตรรกะยังใช้ DateTime.weekday (จ. = 1 … อา. = 7) ไม่ต้องแตะข้อมูลเดิม", en: "Users asked for a Thai-style calendar (20 Nov) — everything on screen runs Sun → Sat through one ordering (kSsWeekOrder), while data and logic keep DateTime.weekday (Mon = 1 … Sun = 7), so no stored data changes." } },
    { title: { th: "1 แถว = 1 พื้นที่ ในทุกโหมด", en: "One row = one stall, in every mode" }, text: { th: "เดิมมีสวิตช์ดูทีละพื้นที่ / ทุกพื้นที่ ผู้ใช้ขอเอาออก (24 พ.ย.) — ทุกโหมดใช้แถวพื้นที่ชุดเดียว ช่องเล็กคือหน่วยของช่วงที่ดู และปุ่มที่มีผลทั้งหน้าอยู่แถวบนแถวเดียว", en: "A one-stall / all-stalls switch was removed at the users' request (24 Nov) — every mode shares one list of stall rows, the small cells are the unit of the range on screen, and page-wide controls live in one top bar." } },
    { title: { th: "ตรวจในฟอร์ม ก่อนถึงหน้าทำสัญญา", en: "Check in the form, before the contract page" }, text: { th: "backend ยังไม่มีกติกานี้ (NF-02) ฟอร์มสัญญาใหม่จึงเป็นด่านแรก บอกเหตุและทางแก้ก่อนส่งต่อ หน้าทำสัญญาเดิมรับเฉพาะช่วงที่ผ่านแล้ว โดยกรอกวันเริ่ม ประเภท อายุสัญญา และวันขายไว้ให้", en: "The backend didn't have these rules yet (NF-02), so the new-contract form is the first gate — it explains the problem and the fix before handing over, and the old contract page only receives ranges that passed, pre-filled with start, rental type, length and days." } },
  ] as { title: L; text: L }[],

  notes: [
    {
      id: "mask",
      title: { th: "วันขายเป็น 7 บิต แล้วตรวจชนด้วย & ตัวเดียว", en: "Selling days as 7 bits, clashes with a single &" },
      problem: { th: "เอกสาร AC เขียนกติกาเป็น weekday_mask แบบ Carbon (อา. = บิต 0) แต่ข้อมูลเดิมเก็บวันขายใน c_contract.d1–d7 ที่เริ่มวันจันทร์ และ Dart นับ DateTime.weekday จ. = 1 … อา. = 7 — ถ้าแต่ละหน้าตีความเอง ข้อความ \"ชนวันไหน\" กับช่องในตารางจะไม่ตรงกัน", en: "The AC spec states the rule as a Carbon-style weekday_mask (Sun = bit 0), but stored selling days are c_contract.d1–d7 starting on Monday, and Dart counts DateTime.weekday Mon = 1 … Sun = 7. If every screen decoded them its own way, the “clashes on…” message and the grid would disagree." },
      approach: { th: "แปลงที่เดียว : บิต = 1 << (weekday % 7) ไม่มีวันขายหรือครบ 7 วัน = 127 (สัญญาปกติ) น้อยกว่านั้นคือ SS — ทับกัน = พื้นที่เดียวกัน + ช่วงทับ + maskA & maskB ≠ 0 และต้อง & กับวันที่มีจริงในช่วงที่ทับ (กรณีทับไม่ถึง 7 วัน) ตรวจที่ ssClashes ฟังก์ชันเดียวทั้ง CC และ SS ผลของ & คือรายการวันชนที่เอาไปทำข้อความได้ทันที", en: "Decode in one place: bit = 1 << (weekday % 7); no days or all seven = 127 (a regular contract), anything less is SS. A clash = same stall + overlapping periods + maskA & maskB ≠ 0, also &-ed with the weekdays that actually exist inside the overlap (when it's shorter than a week). ssClashes is the only check, for both CC and SS, and the & result is already the list of clash days for the message." },
      result: { th: "เทสต์ใช้ตัวอย่างจากเอกสารตรง ๆ : X จ.อ. = 6, Y พ.–อา. = 121, Z จ. = 2 → 6 & 121 = 0 ไม่ชน, 6 & 2 = 2 ชนวันจันทร์", en: "Tests use the spec's own example: X Mon–Tue = 6, Y Wed–Sun = 121, Z Mon = 2 → 6 & 121 = 0 (no clash), 6 & 2 = 2 (Monday)" },
    },
    {
      id: "cc",
      title: { th: "CC มีผลวันไหน = วันแรกที่ว่าง", en: "The CC date is the first free day" },
      problem: { th: "ตารางเดิมนับว่าสัญญาที่ถูก CC ยังใช้พื้นที่ถึงวัน CC สัญญาใหม่ที่จะเริ่มวันนั้นพอดีจึงชน ทั้งที่ผู้เช่าเดิมออกไปแล้ว", en: "The old grid treated a CC'd contract as still using the space on the CC date, so a new contract starting that very day clashed even though the old tenant had left." },
      approach: { th: "วันสุดท้ายที่ใช้พื้นที่ = min(วันสิ้นสุด, วัน CC − 1) ใช้ทุกจุดทั้งตรวจชน นับโควตา และวาด (ส่วนหลัง CC เป็นเส้นประ) · CC ก่อนวันเริ่ม = สัญญาไม่เคยมีผล ไม่ชนและไม่นับโควตา · กติกานี้ยังรอตัดสิน (Q1) จึงอยู่หลังค่าคงที่ตัวเดียว เปลี่ยนกลับได้ที่เดียว", en: "Last day in use = min(end, CC date − 1), used everywhere: clash checks, quota and drawing (the part after a CC is dashed) · a CC before the start means the contract never took effect — no clash, no quota · the rule was still pending sign-off (Q1), so it sits behind one constant that can flip it back." },
      result: { th: "เทสต์ CC-01 … CC-11 ตามเอกสาร เช่น CC มีผล 1 ก.ค. → ใช้ถึง 30 มิ.ย. สัญญาใหม่เริ่ม 1 ก.ค. ได้ แต่ 30 มิ.ย. ไม่ได้", en: "Spec cases CC-01 … CC-11, e.g. CC effective 1 Jul → in use until 30 Jun; a new contract may start 1 Jul but not 30 Jun" },
    },
    {
      id: "private",
      title: { th: "ว่าง แต่ยังไม่ใช่ของเรา — พื้นที่ส่วนตัว", en: "Free, but not yours yet — private spaces" },
      problem: { th: "สัญญาที่ใช้แค่บางวันแต่ไม่ได้แชร์ยังถือพื้นที่ทั้งล็อก วันที่เหลือดูเหมือนว่างแต่ทำสัญญาไม่ได้ และการแชร์แบบเดิมเปลี่ยนแค่สายต่อสัญญาของใบนั้น สัญญาอื่นในพื้นที่เดียวกันยังเป็นส่วนตัว", en: "A contract that uses only some days but isn't shared still holds the whole stall: the other days look free yet can't be booked. And sharing used to flip only that contract's renewal chain, leaving other contracts on the same stall private." },
      approach: { th: "วันว่างของพื้นที่ส่วนตัวแสดงแม่กุญแจ ฟอร์มบอก \"พื้นที่ยังไม่ได้เปิดแชร์\" พร้อมปุ่มเปิดแชร์แล้วทำสัญญาต่อได้เลย — หน้าต่างแชร์ (contract_shared_space.php) แชร์ทั้งพื้นที่ : สายต่อสัญญานี้ + ทุกสัญญาที่ยังใช้พื้นที่เดียวกันในครั้งเดียว · ป้ายถือว่าแชร์แล้วเมื่อไม่มีสัญญาส่วนตัวทับช่วงของใบที่แชร์ และใบที่เริ่มล่าสุดยังแชร์อยู่", en: "Free days on a private stall show a lock; the form says “the space isn't shared” with a button that shares it and carries on — the share dialog (contract_shared_space.php) now shares the whole area: this renewal chain plus every contract still on the stall, in one go · the badge counts a stall as shared only when no private contract overlaps the shared ones and the latest-starting contract is still shared." },
    },
    {
      id: "overlap",
      title: { th: "ข้อมูลเก่าที่ซ้อนกัน ต้องบอกว่าแก้ใบไหน", en: "Legacy overlaps: say which contract to fix" },
      problem: { th: "ก่อนมีกติกามีพื้นที่ที่สองสัญญาใช้วันเดียวกันอยู่แล้ว ถ้าแค่ขึ้นสีแดง พนักงานไม่รู้ว่าต้อง CC ใบไหน ตั้งแต่วันไหน — บางใบ CC ไปแล้วแต่ยังว่างช้ากว่าวันที่อีกใบเริ่ม", en: "Before the rules, some stalls already had two contracts on the same day. A red cell alone doesn't tell staff which one to CC or from when — and some were CC'd already, just later than the other one starts." },
      approach: { th: "ssOverlapFixes คิดเป็นคู่ : ใบที่เริ่มก่อน (ยังไม่ CC) = ไปทำ CC ให้ว่างตั้งแต่วันแรกที่ซ้อนจริง (วันขายแรกที่ตรงกันหลังอีกใบเริ่ม) · CC แล้วแต่ว่างช้าไป = ให้แก้วัน CC หรือวันเริ่ม ห้ามบอกให้ CC ซ้ำ · ใบเสนอราคาชนสัญญา = แก้ที่ใบเสนอราคาแม้เริ่มก่อน · ซ้อนสามใบ = รวมตามใบที่ต้องแก้ ย่อเป็นบรรทัดเดียว กด \"ดูวิธีแก้\" แล้วมีปุ่มเปิดใบนั้น", en: "ssOverlapFixes works in pairs: the earlier contract (not CC'd) → CC it so the stall is free from the first real overlap (the first shared weekday after the other starts) · already CC'd but freeing up too late → change the CC date or the start, never “CC again” · a quotation against a contract → fix the quotation, even if it started first · three on one day → grouped by the contract to fix, folded to one line until you hit “How to fix”." },
      result: { th: "11 เทสต์ทั้งกติกาและหน้าจอ รวมจอแคบที่ปุ่มย้ายไปใต้ข้อความ", en: "11 tests across rules and UI, including narrow screens where buttons wrap under the text" },
    },
    {
      id: "race",
      title: { th: "ข้อมูลปีเก่าโผล่ในปีใหม่", en: "Last year's data showing up in this year" },
      problem: { th: "V2 โหลดทีละโซนทีละปี (เลื่อนสัปดาห์/เดือนในปีเดียวกันไม่ยิงใหม่) ถ้าข้ามปีหรือสลับโซนเร็ว ๆ คำตอบอาจกลับมาสลับลำดับ — ตารางแสดงปีที่เลิกดูแล้ว และปุ่มทำสัญญายังใช้ข้อมูลชุดนั้น", en: "V2 loads one zone and one year at a time (moving weeks or months inside a year doesn't refetch). Jump years or switch zones quickly and replies can arrive out of order — the grid shows a year you've left, and the contract buttons still act on it." },
      approach: { th: "ข้อมูลผูกกับ \"โซน + ปีที่โหลด\" (dataKey) ตาราง แผง และปุ่มใช้ได้เฉพาะเมื่อตรงกับที่เลือก (wantKey) คำขอเก่าถูกทิ้งด้วยเลขคำขอ โหลดใหม่ไม่สำเร็จ = ข้อมูลเดิมยังแสดงแต่งดปุ่มทำสัญญา และจำข้อมูลที่โหลดแล้วต่อ wantKey ไว้ เปลี่ยนเดือนหรือพื้นที่แล้วจอไม่กระพริบ (ผู้ใช้แจ้ง 25 พ.ย.)", en: "Data is keyed by the zone + year it was loaded for (dataKey); grid, panel and buttons only use it when it matches the selection (wantKey). Stale replies are dropped by request id, a failed reload keeps the old grid but disables contract actions, and loaded data is remembered per wantKey so changing month or stall no longer flickers (user report, 25 Nov)." },
      result: { th: "เทสต์ : สัปดาห์ในปีเดียวกันไม่โหลดใหม่ / ข้ามปี = โหลดปีใหม่ / โหลดไม่สำเร็จ = ไม่มีข้อมูล + error", en: "Tests: weeks in the same year don't reload / crossing a year loads the new one / a failed load shows no data + an error" },
    },
    {
      id: "guard",
      title: { th: "backend เริ่มตอบ \"blocked\" — ห้ามเอาไปเป็นเลขสัญญา", en: "The backend started saying “blocked” — don't treat it as a contract id" },
      problem: { th: "ภายหลัง backend เพิ่มด่านตรวจพื้นที่ซ้อนตอนบันทึก (contract_area_guard.php, 26 พ.ย.) ที่ตอบ {\"status\":\"blocked\",\"message\":…} แทนเลขสัญญา แต่หน้าทำสัญญาเดิมเช็คแค่ว่าคำตอบไม่ใช่ 'No' — JSON จะถูกใช้เป็นเลขสัญญาแล้วไปผูกพื้นที่ต่อ", en: "The backend later added a save-time overlap check (contract_area_guard.php, 26 Nov) that replies {\"status\":\"blocked\",\"message\":…} instead of a contract id. The old contract page only checked that the reply wasn't 'No' — the JSON would have become the contract id and gone on to bind areas." },
      approach: { th: "contract_save_guard.dart ดักคำตอบก่อน ถ้าเป็น blocked โยน ContractSaveBlocked ออกจากขั้นบันทึก ให้ปุ่มบันทึกหยุดหมุนก่อน แล้วค่อยเปิดหน้าต่าง \"บันทึกสัญญาไม่ได้\" ชุดเดียวกับหน้าต่างพิมพ์ — ใช้ทั้งหน้าทำสัญญาและหน้าต่อสัญญา", en: "contract_save_guard.dart inspects the reply first; on “blocked” it throws ContractSaveBlocked out of the save step so the button stops spinning, then shows a “Can't save the contract” dialog in the same style as the print dialog — on both the new-contract and renewal pages." },
      result: { th: "ลองในเดโม่ : ทำสัญญาบนพื้นที่ที่มีใบเสนอราคาค้างอยู่", en: "Try it in the demo: make a contract on a stall that still has a quotation" },
    },
    {
      id: "deadlock",
      title: { th: "หน้าค้างตอนเปิดครั้งแรก — Future ที่รอตัวเอง", en: "Stuck on first open — a Future waiting on itself" },
      problem: { th: "เปิดมุมมองนี้ครั้งแรกแล้วหมุนโหลดค้าง ต้องสลับไปมุมมองอื่นแล้วกลับมาถึงขึ้น ต้นเหตุคือบรรทัดเดียวที่กันการยิงคำขอซ้ำในบริการโหลดข้อมูล (V2 ใช้ต่อจาก V1) : callback ของ whenComplete แบบ arrow คืนค่าที่ map.remove() ลบออก ซึ่งคือ Future ตัวเดียวกับที่ whenComplete สร้าง — จึงรอตัวเองไม่มีวันจบ", en: "The first time the view opened, the spinner never stopped; switching views and back fixed it. The cause was one line that de-duplicated requests in the data service (V2 reuses V1's): the arrow callback of whenComplete returned whatever map.remove() removed — the very Future whenComplete created — so it waited on itself forever." },
      approach: { th: "เขียนตัวจัดการคำขอที่กำลังรอ (DvInflight) ใหม่ : เก็บ Future ไว้ก่อน แล้วค่อยลบใน callback ที่ไม่คืนค่า และลบเฉพาะเมื่อยังเป็นตัวเดิม พร้อมทิ้งคำเตือนไว้ในโค้ดไม่ให้กลับไปเขียนแบบเดิม", en: "Rewrote the in-flight helper (DvInflight): store the Future first, remove it in a callback that returns nothing, and only if it's still the same Future — with a comment warning against the one-liner." },
    },
    {
      id: "printlog",
      title: { th: "ประวัติการพิมพ์ขึ้นในแท็บประวัติของสัญญา", en: "Prints appear in the contract's History tab" },
      problem: { th: "หน้าต่างพิมพ์ใหม่เก็บผู้ให้เช่าและพยานลงตาราง contract_print_log แยกจาก c_syslog แท็บประวัติจึงไม่เห็นการพิมพ์ และแถว \"เรียกดูเอกสาร\" แบบเดิมยังลงซ้ำ", en: "The new print dialog stores the lessor and witnesses in contract_print_log, separate from c_syslog — so the History tab never showed prints, while the old “viewed document” rows kept piling up." },
      approach: { th: "แปลง log การพิมพ์เป็นแถวประวัติ (ไอคอนเครื่องพิมพ์ · พิมพ์ชื่อเอกสาร + เวอร์ชันแม่แบบ · ผู้ให้เช่า · พยาน 1 · พยาน 2) รวมกับ c_syslog เรียงล่าสุดก่อน แล้วตัดแถว \"เรียกดูเอกสาร\" ของเอกสาร 4 ชนิดเฉพาะตั้งแต่วันที่มีการพิมพ์ครั้งแรก — แถวก่อนหน้านั้นยังอยู่เป็นประวัติ", en: "Print logs become history rows (printer icon · document name + template version · lessor · witness 1 · witness 2), merged with c_syslog newest first, and “viewed document” rows for the four printable documents are dropped only from the first logged print onward — older rows stay as history." },
      result: { th: "ลองในเดโม่ : พิมพ์สัญญาแล้วเปิดแท็บประวัติ", en: "Try it in the demo: print a lease, then open History" },
    },
  ] as Note[],

  /**
   * งาน UI อื่นที่ส่งในรอบเดียวกัน — อ้างจาก lib/AdminScaffold (Chao_SideBar, Chao_PageSwitcher),
   * lib/Report (report_zone_multi_select, report_search_button) และ lib/ChaoArea/cancel_schedule_window.dart
   */
  alsoShipped: [
    {
      id: "sidebar",
      icon: "PanelLeft",
      tag: "Chao_SideBar.dart",
      title: { th: "แถบเมนูที่ไฮไลต์เลื่อนตาม และย่อเหลือไอคอนได้", en: "A sidebar whose highlight glides — and folds into an icon rail" },
      problem: { th: "แถบเมนูซ้ายใช้ SideBar สำเร็จรูปของ flutter_admin_scaffold — เมนูที่เปิดอยู่ไม่มีพื้นไฮไลต์ที่เคลื่อนตาม และย่อเหลือแค่ไอคอนไม่ได้", en: "The left menu was flutter_admin_scaffold's stock SideBar — no moving highlight under the active item, and no way to fold it down to icons." },
      points: [
        { th: "เขียนแถบเมนูใหม่ให้หน้าตาเหมือนเดิมทุกอย่าง (สี ไอคอน ตัวอักษร กลุ่ม \"อื่นๆ\") แล้วเพิ่มการเคลื่อนไหว : พื้นไฮไลต์เลื่อนไปหาเมนูใหม่ 360ms ส่วน hover / กด / ย่อ-ขยายกลุ่มมีแอนิเมชันทั้งหมด", en: "Rebuilt it to look exactly the same (colors, icons, type, the “More” group), then added motion: the highlight slides to the new item in 360 ms, and hover, press and group expand all animate" },
        { th: "ตัวอักษรบนไฮไลต์เป็นอีกชั้นที่ตัดตามขอบพื้น สีจึงเปลี่ยนตรงขอบพอดีระหว่างเลื่อน — พื้นคือสีแถบผสมขาว 86% แล้วไล่ความเข้มของสีตัวอักษรลงจนคอนทราสต์ถึง 4.5:1", en: "The text on the highlight is a second layer clipped to the pill, so its color flips exactly at the pill's edge mid-slide — the pill is the bar color mixed with 86% white, and the text tone steps darker until contrast reaches 4.5:1" },
        { th: "กด ☰ ย่อเหลือแถบไอคอน 62px : ไอคอนไม่ขยับ ชื่อเมนูจางออกช่วงต้นของการย่อและกลับมาช่วงท้ายของการขยาย ชี้ไอคอนค้าง 180ms มีป้ายชื่อเมนู", en: "☰ folds it into a 62 px icon rail: icons stay put, labels fade out early in the collapse and return late in the expand, and hovering an icon for 180 ms shows its name" },
        { th: "แอนิเมชันทำให้ header ของแถบ build ทุกเฟรม — widget ที่ยิง API ทุกครั้งที่ build (เช่น ตัวนับเวลาถอยหลัง) จึงห่อด้วย BuildOnce ให้สร้างครั้งเดียวต่อการ mount", en: "Animation made the bar's header rebuild every frame, so widgets there that call an API on every build (like the countdown timer) are wrapped in BuildOnce — built once per mount" },
      ],
      demo: { q: "page=home", hint: { th: "กดเมนูซ้าย หรือ ☰ มุมซ้ายบน", en: "Click the left menu, or ☰ at the top left" } },
    },
    {
      id: "switcher",
      icon: "Layers",
      tag: "Chao_PageSwitcher.dart",
      title: { th: "เปลี่ยนหน้าเป็นจังหวะ ไม่ให้งานหนักไปชนแอนิเมชัน", en: "Page switches in beats, so heavy builds don't collide with the animation" },
      problem: { th: "หน้าส่วนใหญ่ build หนักในเฟรมแรก (ไฟล์ใหญ่ + ยิง API ใน initState) และ Flutter Web มี thread เดียว — ถ้าสร้างหน้าใหม่ทันทีที่กดเมนู แถบไฮไลต์ที่เพิ่งเริ่มเลื่อนจะค้างกลางทาง", en: "Most pages do a heavy first build (big files, API calls in initState) and Flutter Web has a single thread — building the new page the instant a menu item was clicked froze the highlight mid-slide." },
      points: [
        { th: "หน้าเดิมจางออก 140ms พร้อมกับที่แถบเมนูเริ่มเลื่อน", en: "The old page fades out over 140 ms as the highlight starts to move" },
        { th: "วาดเฟรมโปร่งใส 1 เฟรม แล้วค่อยสร้างหน้าใหม่ — ช่วงที่เครื่องค้างตรงกับตอนที่พื้นที่หน้าว่างอยู่", en: "One transparent frame is drawn, then the new page is built — the stall lands while the page area is empty" },
        { th: "หน้าใหม่จางเข้า + ลอยขึ้น 8px (220ms) · ระหว่างสลับกดอะไรไม่ได้ · กดกลับหน้าเดิมระหว่างจาง = หน้าเดิมจางกลับเข้ามา", en: "The new page fades in with an 8 px rise (220 ms) · input is blocked during the switch · going back mid-fade fades the old page back in" },
      ],
      demo: { q: "page=home", hint: { th: "สลับเมนูเร็วๆ แล้วกดกลับระหว่างจาง", en: "Switch menus quickly, then go back mid-fade" } },
    },
    {
      id: "zones",
      icon: "ListFilter",
      tag: "#239",
      title: { th: "รายงานเลือกได้หลายโซน และปุ่มค้นหาที่บอกว่ายังขาดอะไร", en: "Multi-zone reports, and a Search button that says what's missing" },
      problem: { th: "หน้ารายงานเลือกได้ทีละโซน (หรือทั้งหมด) และปุ่ม \"ค้นหา\" เขียวตลอด ผู้ใช้แยกไม่ออกว่ากดได้หรือยัง", en: "Report screens took one zone (or all of them), and the Search button was always green, so you couldn't tell whether it would run." },
      points: [
        { th: "ช่องเลือกหลายโซน : ค้นหาได้ \"ทั้งหมด\" ติ๊กได้ 3 สถานะ แถบล่างบอก \"เลือกแล้ว N จาก M โซน · ล้าง\" ยังไม่เลือกขึ้นตัวแดง ปิดด้วย Esc และเปิดขึ้นด้านบนเองถ้าด้านล่างที่ไม่พอ", en: "A multi-zone picker: searchable, a tri-state “All”, a footer reading “N of M zones selected · Clear”, red text when nothing is picked, Esc to close, and it opens upward when there's no room below" },
        { th: "ค่าที่ส่งให้ API ใช้ตัวแปร String ตัวเดิมของแต่ละหน้า : null = ยังไม่เลือก, '0' = ทั้งหมด, '3' = โซนเดียว, '1,3,5' = หลายโซน (ฝั่ง PHP แปลงเป็น IN) — หน้ารายงานเดิมไม่ต้องเพิ่ม state", en: "The API value reuses each screen's existing String: null = not chosen, '0' = all, '3' = one zone, '1,3,5' = several (PHP turns it into IN) — the old report screens needed no new state" },
        { th: "ปุ่มค้นหาเขียวเมื่อเงื่อนไขครบ / เทา + เคอร์เซอร์ห้าม + \"กรุณาเลือก เดือน, โซน ก่อนค้นหา\" — ใช้กับรายงาน 7 หน้า มี 21 เทสต์", en: "Search turns green once everything is set; otherwise it's grey with a not-allowed cursor and “Please select month, zone first” — across 7 report screens, with 21 tests" },
      ],
      demo: { q: "page=report", hint: { th: "ล้างช่องโซน แล้วชี้ปุ่มค้นหา", en: "Clear the zones, then hover Search" } },
    },
    {
      id: "cancel",
      icon: "CalendarX2",
      tag: "#237",
      title: { th: "แจ้งยกเลิกล่วงหน้าได้ถึง 90 วันหลังหมดสัญญา", en: "Scheduled cancellation up to 90 days past the contract end" },
      problem: { th: "ปฏิทินเลือกวันยกเลิกสัญญาล่วงหน้าเขียนตายตัวไว้ในหน้าจอว่าเลือกได้ถึงวันสิ้นสุดสัญญา + 50 วัน — โจทย์ #237 คือขยายเป็น 90 วัน", en: "The scheduled-cancellation date picker hard-coded “contract end + 50 days” inside the screen — issue #237 asked for 90." },
      points: [
        { th: "ย้ายกติกาไปไว้ในฟังก์ชันเดียว : สิ้นสุดสัญญา + 90 วัน, ไม่มีวันสิ้นสุดหรือ +90 วันแล้วยังเลยวันนี้ไปแล้ว = วันนี้ + 90 วัน, วันที่ 90 เลือกได้ วันที่ 91 ไม่ได้", en: "Moved the rule into one function: contract end + 90 days; with no end date, or if that's already in the past, today + 90; day 90 is selectable, day 91 isn't" },
        { th: "บวกวันด้วย DateTime(y, m, d + n) แทน Duration กันเวลาเพี้ยนช่วงเปลี่ยน DST และบีบวันเริ่มต้นของปฏิทินให้อยู่ในช่วงเสมอ — มี 10 เทสต์", en: "Days are added with DateTime(y, m, d + n) rather than a Duration so DST can't shift them, and the picker's initial date is clamped into range — with 10 tests" },
      ],
      demo: { q: "page=area", hint: { th: "การ์ดที่เช่าอยู่ → เช่าอยู่ → กระดิ่งมุมชิปวันหมดสัญญา", en: "A leased card → Leased → the bell on the contract-end chip" } },
    },
  ] as Shipped[],

  /** ชื่อเทสต์จริงจาก test/ChaoArea/Daily_View (ss_rules, ss_overlap, ss_view) และ contract_save_guard_test */
  tests: [
    { th: "บิตของวัน: อา.=1 จ.=2 อ.=4 พ.=8 พฤ.=16 ศ.=32 ส.=64", en: "Weekday bits: Sun=1 Mon=2 Tue=4 Wed=8 Thu=16 Fri=32 Sat=64" },
    { th: "ตัวอย่างในเอกสาร: X จ.อ.=6, Y พ.–อา.=121, Z จ.=2 / 6&121=0, 6&2=2", en: "Spec example: X Mon–Tue=6, Y Wed–Sun=121, Z Mon=2 / 6&121=0, 6&2=2" },
    { th: "CC มีผล 1 ก.ค. -> ใช้พื้นที่ถึง 30 มิ.ย. / ว่างตั้งแต่ 1 ก.ค.", en: "CC effective 1 Jul -> in use until 30 Jun / free from 1 Jul" },
    { th: "SS-05 Z เลือก จ. ช่วงที่ทับ: ติด X วันจันทร์ ถึง 31 ธ.ค.", en: "SS-05 Z picks Mon in the overlap: blocked by X on Mondays until 31 Dec" },
    { th: "ป้ายพื้นที่: ว่าง / n สัญญา (ส่วนตัว) / SS ×N (แชร์แล้ว แม้เหลือใบเดียว)", en: "Stall badge: free / n contracts (private) / SS ×N (shared, even with one left)" },
    { th: "ใบที่เริ่มก่อน CC แล้ว แต่ว่างหลังวันที่อีกใบเริ่ม = ccLate (ห้ามบอกให้ CC ซ้ำ)", en: "The earlier contract is CC'd but frees up after the other starts = ccLate (never say “CC again”)" },
    { th: "ใบเสนอราคาชนสัญญา = แก้ที่ใบเสนอราคา แม้ใบเสนอราคาเริ่มก่อน", en: "A quotation against a contract = fix the quotation, even if it started first" },
    { th: "SS-11 โควตาเต็ม -> ไปต่อไม่ได้ / เพิ่มโควตาแล้วได้", en: "SS-11 quota full -> can't continue / raising the quota allows it" },
    { th: "สัปดาห์ในปีเดียวกันไม่โหลดใหม่ / ข้ามปี = โหลดปีใหม่", en: "Weeks in the same year don't reload / crossing a year loads the new one" },
    { th: "In_Contrac_V2: blocked = ข้อความ / ser สัญญา หรือ No = ไม่ใช่การบล็อก", en: "In_Contrac_V2: blocked = the message / a contract ser or No = not blocked" },
  ] as L[],
};
