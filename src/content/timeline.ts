// เนื้อหาหน้า "เจาะลึกฟีเจอร์ : ตารางเช่าตามช่วงเวลา" (Chaoperty Web Admin, พ.ย. 2569)
// ข้อเท็จจริงทั้งหมดอ้างจากโค้ดใน lib/ChaoArea/Daily_View และเทสต์ของระบบจริง
import type { L } from "@/lib/i18n";

export type Note = { id: string; title: L; problem: L; approach: L; result?: L };
/** งานที่ส่งในรอบเดียวกัน — `demo` = query ของเดโม่เต็มจอที่เปิดไปดูของจริงได้ */
export type Shipped = { id: string; icon: string; tag: string; title: L; problem: L; points: L[]; demo: { q: string; hint: L } };

export const timeline = {
  slug: "rental-timeline",
  name: { th: "ตารางเช่าตามช่วงเวลา", en: "Rental Timeline" } satisfies L,
  kicker: { th: "เจาะลึกฟีเจอร์ · Chaoperty Web Admin", en: "Feature deep dive · Chaoperty Web Admin" } satisfies L,
  tagline: {
    th: "ทุกล็อกของทั้งโซนเทียบกับทุกวันในตารางเดียว — ใครขายวันไหน ล็อกไหนว่างวันพุธ สัญญาไหนใกล้หมด แล้วทำสัญญาหรือแชร์พื้นที่ต่อได้จากช่องที่กดเลย",
    en: "Every stall in a zone against every day, in one table — who sells when, which stalls are free on Wednesday, which contracts are ending — and act on it straight from the cell you click.",
  } satisfies L,
  meta: [
    { k: { th: "บทบาท", en: "Role" }, v: { th: "ออกแบบหน้าจอและพัฒนาฝั่งหน้าบ้านทั้งฟีเจอร์", en: "Designed the screens and built the whole front end" } },
    { k: { th: "ช่วงเวลา", en: "When" }, v: { th: "พฤศจิกายน 2569", en: "November 2026" } },
    { k: { th: "ขนาดงาน", en: "Size" }, v: { th: "~6,900 บรรทัด Dart · 89 เทสต์", en: "~6,900 lines of Dart · 89 tests" } },
    { k: { th: "เทคโนโลยี", en: "Stack" }, v: { th: "Flutter Web · MVVM · ChangeNotifier · REST (PHP)", en: "Flutter Web · MVVM · ChangeNotifier · REST (PHP)" } },
  ] as { k: L; v: L }[],

  tour: [
    { th: "โซน E ลานรายวัน : ติ๊ก = วันที่มีคนขาย, วงกลมเลข 2 = ล็อกแชร์ที่ขายสองรายวันเดียวกัน, คอลัมน์ลายทแยง = วันตลาดปิด", en: "Zone E (daily stalls): a tick = someone sells that day, a “2” = two tenants share the stall that day, the hatched column = market closed" },
    { th: "\"วันที่ขาย\" → \"เฉพาะวันพุธ\" แล้ว \"ตัวเลือกเพิ่มเติม\" → \"ไม่มีคนขาย\" = ล็อกที่ว่างวันพุธ", en: "“Selling days” → “Wednesdays only”, then “More options” → “Nobody selling” = stalls free on Wednesdays" },
    { th: "กดช่องเทา → \"ทำสัญญา\" — ฟอร์มเปิดมาพร้อมล็อก วันเริ่ม และวันขายจากช่องที่กด", en: "Click a grey cell → “Contract” — the form opens with the stall, start date and selling day already filled in" },
    { th: "กดกล่องขาวของ E02 (มีสัญญาแต่ไม่ได้ขายวันนั้น) → \"แชร์พื้นที่\" → \"เพิ่มผู้เช่าวันนั้น\"", en: "Click one of E02's white boxes (held but not selling) → “Share space” → “Add a tenant” for that day" },
    { th: "เปลี่ยนเป็นโซน A แล้วกดชื่อล็อก A03 — ดูสายต่อสัญญาที่ลากเส้นแบบ git และแถบแจ้งซ่อม", en: "Switch to Zone A and click stall A03 — see the git-style renewal chain and the repair bar" },
    { th: "\"รายเดือน\" แล้วกดเมาส์ค้างลากเพื่อเลื่อนตาราง / กด Esc หรือคลิกนอกแผงเพื่อปิด", en: "Go “Monthly”, then press and drag to pan the table / press Esc or click outside to close the panel" },
  ] as L[],

  problem: {
    before: {
      th: "หน้าพื้นที่เช่าเดิมแสดงการ์ดทีละล็อก บอกแค่สถานะ ณ วันนี้ของสัญญาปัจจุบัน แต่ตลาดนัดและลานรายวันไม่ได้ขายทุกวัน — ผู้เช่าบางรายขายแค่วันพุธ บางล็อกแบ่งกันขายสองรายคนละวัน พอถามว่า \"ล็อกไหนว่างวันพุธ\" หรือ \"เสาร์นี้ใครขายบ้าง\" พนักงานต้องเปิดสัญญาไล่ดูทีละใบ",
      en: "The old rental-area page showed one card per stall, with only today's status of the current contract. But weekly markets and daily lots don't trade every day — some tenants sell only on Wednesdays, some stalls are split between two tenants on different days. Answering “which stalls are free on Wednesday?” or “who's selling this Saturday?” meant opening contracts one at a time.",
    } satisfies L,
    after: {
      th: "ตารางเช่าตามช่วงเวลาวางล็อกทั้งโซนเป็นแถว วันเป็นคอลัมน์ ติ๊กเฉพาะวันที่มีคนขายจริง ดูได้ทั้งรายสัปดาห์ หลายวัน และรายเดือน เลือก \"วันที่ขาย\" เพื่อเหลือเฉพาะคอลัมน์วันนั้น และกดช่องไหนก็ได้เพื่อดูสัญญาทั้งหมดของล็อกแล้วทำรายการต่อทันที",
      en: "The rental timeline lays a whole zone out as rows of stalls against columns of days and ticks only the days someone actually sells. It works by week, custom range or month; “selling days” narrows the columns to the days you care about, and any cell opens every contract on that stall with the next action ready.",
    } satisfies L,
  },

  built: [
    { icon: "CalendarRange", title: { th: "ล็อก × วัน 3 ช่วง", en: "Stalls × days, three ranges" }, text: { th: "รายสัปดาห์ / กำหนดหลายวัน (ไม่เกิน 62 วัน มีปฏิทินเล็ก) / รายเดือน — หัววันและชื่อล็อกล็อกไว้ตอนเลื่อน", en: "Weekly / custom range (up to 62 days, mini calendar) / monthly — day headers and stall names stay pinned while scrolling" } },
    { icon: "Filter", title: { th: "วันที่ขาย = กรองคอลัมน์", en: "Selling days filter columns" }, text: { th: "\"เฉพาะวันพุธ\" เหลือแต่คอลัมน์วันพุธ — หน้าต่างกำหนดเองบอกจำนวนล็อกที่ขายแต่ละวันในช่วงที่ดู", en: "“Wednesdays only” keeps only Wednesday columns — the custom picker shows how many stalls sell on each weekday in view" } },
    { icon: "ListFilter", title: { th: "ยอดตามสถานะแบบ facet", en: "Facet-style status totals" }, text: { th: "ตัวเลขของแต่ละสถานะ = จำนวนแถวที่จะเห็นถ้ากด, ป้าย \"กรองอยู่\" กดเอาออกทีละตัวได้", en: "Each status count equals the rows you'll get if you click it; active filters show as removable chips" } },
    { icon: "PanelRight", title: { th: "แผงรายละเอียดลอย", en: "Floating detail panel" }, text: { th: "ลอยเต็มความสูงไม่เบียดตาราง ปุ่มทำต่อเปลี่ยนตาม 6 สถานการณ์ของช่อง (ว่าง / แชร์ / ส่วนตัว / ผูกสัญญาเดิม / ใบเสนอราคา / ยกเลิกล่วงหน้า)", en: "Full height without squeezing the table; the next action adapts to six cell situations (free / shared / private / still bound / quoted / cancelling early)" } },
    { icon: "GitBranch", title: { th: "สายต่อสัญญาแบบ git", en: "Git-style renewal chains" }, text: { th: "สัญญาทั้งหมดของล็อกเรียงล่าสุดก่อน ลากเส้นเชื่อมใบที่ต่อกันมาเหมือน git log --graph", en: "Every contract on a stall, newest first, with renewals linked like git log --graph" } },
    { icon: "Users", title: { th: "พื้นที่แชร์", en: "Shared spaces" }, text: { th: "แชร์พื้นที่ทั้งสายต่อสัญญา แล้วเพิ่มผู้เช่ารายใหม่เฉพาะวันที่ยังว่าง — ช่องที่ขายหลายรายแสดงเป็นตัวเลข", en: "Share a stall across its whole renewal chain, then add tenants on the free days — cells with several sellers show a count" } },
  ] as { icon: string; title: L; text: L }[],

  anatomy: [
    { n: 1, text: { th: "ติ๊กเขียว = วันนั้นมีคนขาย (เขียวสีเดียวไม่ว่าสัญญาสถานะไหน)", en: "Green tick = someone sells that day (one green, whatever the contract status)" } },
    { n: 2, text: { th: "กล่องขาว = มีสัญญาถือล็อกแต่วันนั้นไม่ได้ขาย หรือสัญญาจบแล้วแต่ยังไม่ปิด", en: "White box = a contract holds the stall but doesn't sell that day, or has ended without being closed" } },
    { n: 3, text: { th: "เทา = ว่าง ไม่มีใครถือล็อก — กดแล้วทำสัญญา/เสนอราคาได้เลย", en: "Grey = free, nobody holds the stall — click to contract or quote straight away" } },
    { n: 4, text: { th: "ตัวเลข = ล็อกแชร์ที่ขายหลายรายในวันเดียวกัน", en: "A number = a shared stall with several sellers that day" } },
    { n: 5, text: { th: "ลายทแยง \"ปิด\" = วันปิดพิเศษของตลาด กดไม่ได้", en: "Hatched “closed” = a special market closure; not clickable" } },
    { n: 6, text: { th: "สีชื่อล็อก = สถานะวันนี้ ชุดสีเดียวกับผังพื้นที่ พร้อมไอคอนแชร์ / CC / แจ้งซ่อม", en: "Stall color = today's status, the same palette as the floor plan, with shared / CC / repair icons" } },
    { n: 7, text: { th: "ป้ายเขียวที่หัวคอลัมน์ = วันนี้ หาเจอง่ายแม้ในมุมมองรายเดือน", en: "Green pill in the header = today, easy to spot even in the monthly view" } },
  ] as { n: number; text: L }[],

  decisions: [
    { title: { th: "เขียวสีเดียวในช่อง สีสถานะอยู่ที่ชื่อล็อก", en: "One green in the cells, status color on the stall name" }, text: { th: "30 คอลัมน์ × หลายร้อยแถว ถ้าระบายสีสถานะเต็มทุกช่องจะหนักตา — ตารางจึงใช้ติ๊กเขียวอย่างเดียว ส่วนสีสถานะ (ชุดเดียวกับการ์ดหน้าพื้นที่) อยู่ที่ชื่อล็อกด้านซ้ายที่เดียว ตามที่คนใช้จริงบอกว่าอยากได้แค่ \"ตารางติ๊กถูก แล้วรู้ว่าเป็นของสัญญาไหน\"", en: "Thirty columns by hundreds of rows gets heavy if every cell carries a status color — so cells only use a green tick, and the status color (the same palette as the area cards) lives once, on the stall name. That's what the people using it asked for: “a table of ticks, and which contract each one belongs to”." } },
    { title: { th: "\"วันที่ขาย\" กรองคอลัมน์ ไม่ใช่กรองแถว", en: "“Selling days” filters columns, not rows" }, text: { th: "คำถามจริงคือ \"ล็อกไหนว่างวันพุธ\" — จึงต้องเหลือเฉพาะคอลัมน์วันพุธแล้วยังเห็นล็อกที่ว่าง ถ้ากรองแถวตามวันขาย ล็อกว่างจะหายไปจากตารางพอดี", en: "The real question is “which stalls are free on Wednesday?” — so the filter keeps Wednesday columns and still shows empty stalls. Filtering rows by selling day would hide exactly the free stalls you're looking for." } },
    { title: { th: "แผงลอย ไม่ใช่หน้าใหม่", en: "A floating panel, not a new page" }, text: { th: "แผงลอยเหนือตารางเต็มความสูงจอ ไม่เลื่อนตามหน้า ส่วนที่ไม่ถูกบังกดช่องอื่นต่อได้ทันที เนื้อหาเปลี่ยนแบบจาง+เลื่อน และปิดด้วย Esc หรือคลิกนอกแผง", en: "The panel floats over the table at full height and doesn't scroll with the page; the uncovered part stays clickable, its content cross-fades between cells, and Esc or an outside click closes it." } },
  ] as { title: L; text: L }[],

  notes: [
    {
      id: "weekdays",
      title: { th: "วันขายสองชั้นที่เข้ารหัสกลับด้านกัน", en: "Two weekday encodings, flipped" },
      problem: { th: "วันเปิดของตลาด (c_rental_data.d1–d7) เริ่มนับวันอาทิตย์และ 1 = เปิด แต่วันขายของสัญญา (c_contract.d1–d7) เริ่มนับวันจันทร์และ 0 = ขาย — อ่านด้วยกติกาเดียวกันเมื่อไหร่ ติ๊กจะเลื่อนไปหนึ่งวันหรือกลับด้านทั้งแถว", en: "Market opening days (c_rental_data.d1–d7) start on Sunday with 1 = open, but contract selling days (c_contract.d1–d7) start on Monday with 0 = sells. Read them with one rule and the ticks shift by a day or flip entirely." },
      approach: { th: "แปลงทั้งสองชุดเป็นเซตวันแบบเดียวกัน (1 = จันทร์ … 7 = อาทิตย์) ตั้งแต่ขอบของ model ที่เดียว ค่าครบ 7 วันหรือไม่มีเลยถือว่าทุกวัน กันข้อมูลแปลกซ่อนสัญญา — ตลาดไม่เปิดวันไหนคอลัมน์นั้นหายไป ส่วนวันปิดพิเศษ (ds1–ds5) ยังอยู่เป็นคอลัมน์ \"ปิด\"", en: "Both are normalized at the model boundary into the same weekday set (1 = Monday … 7 = Sunday); all seven or none means every day, so odd data never hides a contract. Days the market never opens drop their column; special closures (ds1–ds5) stay as a hatched “closed” column." },
      result: { th: "มีเทสต์ครอบทั้งสองรูปแบบ รวมกรณีตลาดปิดบางวัน", en: "Both encodings are covered by tests, including markets that skip some weekdays" },
    },
    {
      id: "race",
      title: { th: "ข้อมูลเดือนเก่าโผล่ในเดือนใหม่", en: "Last month's data showing up in this month" },
      problem: { th: "API ดึงทีละโซนทีละเดือน ถ้ากดเลื่อนเดือนเร็วๆ คำตอบอาจกลับมาสลับลำดับ ตารางจะแสดงข้อมูลของเดือนที่เลิกดูไปแล้ว และปุ่มทำสัญญาในแผงก็ยังใช้ข้อมูลชุดนั้นอยู่", en: "The API loads one zone and one month at a time. Flip months quickly and responses can come back out of order — the table shows a month you've already left, and the panel's contract buttons still act on it." },
      approach: { th: "ผูกข้อมูลกับ \"โซน + เดือนที่โหลด\" (dataKey) แล้วให้ตาราง แผง และปุ่มทำรายการใช้ได้เฉพาะเมื่อตรงกับช่วงที่เลือกอยู่ (wantKey) — ระหว่างรอแสดงโครงตาราง คำขอที่ไม่ใช่ล่าสุดถูกทิ้งด้วยเลขคำขอ และถ้ากดโหลดใหม่แล้วพลาด ตารางเดิมยังอยู่แต่ปุ่มทำสัญญา/แชร์ถูกปิด เพราะเซิร์ฟเวอร์ไม่ตรวจล็อกว่างซ้ำตอนบันทึก", en: "Data is keyed by the zone + month it was loaded for (dataKey); the table, panel and actions only use it when it matches the current selection (wantKey). A skeleton shows while waiting, stale responses are dropped by request id, and if a reload fails the old table stays but contract/share actions are disabled — the server doesn't re-check availability when saving." },
      result: { th: "เลื่อนสัปดาห์ในเดือนเดิมไม่ต้องดึงใหม่ เพราะโหลดทั้งเดือนไว้แล้ว", en: "Moving between weeks of the same month needs no new request — the whole month is already loaded" },
    },
    {
      id: "deadlock",
      title: { th: "หน้าค้างตอนเปิดครั้งแรก — Future ที่รอตัวเอง", en: "Stuck on first open — a Future waiting on itself" },
      problem: { th: "เปิดมุมมองนี้ครั้งแรกแล้วหมุนโหลดค้าง ต้องสลับไปมุมมองอื่นแล้วกลับมาถึงขึ้น ต้นเหตุคือบรรทัดเดียวที่กันการยิงคำขอซ้ำ : callback ของ whenComplete แบบ arrow คืนค่าที่ map.remove() ลบออก ซึ่งคือ Future ตัวเดียวกับที่ whenComplete สร้าง — Future จึงรอตัวเองไม่มีวันจบ", en: "The first time this view opened, the spinner never stopped; switching views and back fixed it. The cause was the single line that de-duplicated requests: the arrow callback of whenComplete returned whatever map.remove() removed — which is the very Future whenComplete created, so it waited on itself forever." },
      approach: { th: "เขียนตัวจัดการคำขอที่กำลังรอ (DvInflight) ใหม่ : เก็บ Future ไว้ก่อน แล้วค่อยลบใน callback ที่ไม่คืนค่า และลบเฉพาะเมื่อยังเป็นตัวเดิม พร้อมทิ้งคำเตือนไว้ในโค้ดไม่ให้กลับไปเขียนแบบเดิม", en: "Rewrote the in-flight helper (DvInflight): store the Future first, remove it in a callback that returns nothing, and only if it's still the same Future — with a comment warning against the one-liner." },
    },
    {
      id: "perf",
      title: { th: "หลายร้อยล็อก × 31 วัน ต้องไม่หน่วงบนเว็บ", en: "Hundreds of stalls × 31 days, smooth in a browser" },
      problem: { th: "บางโซนมีหลายร้อยล็อก รายเดือนคือหมื่นกว่าช่อง บน Flutter Web ที่มี thread เดียว ถ้าสร้างทุกช่องพร้อมกัน หรือกรองใหม่ทุกครั้งที่กดแป้นพิมพ์ ตารางจะหน่วงทันที", en: "Some zones have hundreds of stalls — a month is over ten thousand cells, on single-threaded Flutter Web. Building every cell up front, or re-filtering on every keystroke, would make the table stutter." },
      approach: { th: "คอลัมน์ชื่อล็อกกับตารางเป็น ListView.builder คนละตัวที่สร้างเฉพาะแถวที่เห็น สูงเท่ากันและ sync offset กัน, คิดแถวที่ผ่านตัวกรองใหม่เฉพาะเมื่อข้อมูล/ตัวกรองเปลี่ยน, ค้นหารอหยุดพิมพ์ 200ms, ดึงทั้งเดือนครั้งเดียว จำไว้ 2 นาที และรวมคำขอซ้ำที่ยังรออยู่, POST แบบฟอร์มแทน JSON ให้เบราว์เซอร์ไม่ต้องยิง preflight", en: "The stall column and the grid are two ListView.builders that only build visible rows, with equal row heights and synced offsets; filtered rows are recomputed only when data or filters change; search waits for a 200 ms pause; a month is fetched once, cached for 2 minutes and in-flight duplicates are merged; and requests are form-encoded POSTs so the browser skips the CORS preflight." },
    },
    {
      id: "pan",
      title: { th: "คลิกแล้วมือสั่น = กลายเป็นลาก", en: "A shaky click turned into a drag" },
      problem: { th: "อยากให้กดเมาส์ค้างลากเลื่อนตารางได้ (เมาส์ส่วนใหญ่ไม่มีลูกกลิ้งแนวนอน) แต่ drag ของ scroll view นับขยับ 1px เป็นการลาก คลิกช่องแล้วมือสั่นนิดเดียวแผงก็ไม่เปิด", en: "The table needed press-and-drag panning (most mice can't scroll sideways), but the scroll view's drag counts 1 px of movement as a drag — a slightly shaky click wouldn't open the panel." },
      approach: { th: "ฟัง pointer เองแล้วต้องขยับเกิน 6px ก่อนถึงนับเป็นลาก, กดบนแถบ scrollbar ปล่อยให้ scrollbar ทำงานเอง และล้างสถานะลากหลัง tap ของช่องในรอบเดียวกัน ลากแล้วปล่อยจึงไม่เปิดแผงโดยไม่ตั้งใจ", en: "Handle raw pointer events and only start panning after 6 px of movement; presses on the scrollbar are left to the scrollbar; the drag flag clears after the cell's tap in the same event cycle, so releasing a drag never opens a panel by accident." },
    },
    {
      id: "tooltip",
      title: { th: "Tooltip ภาษาไทยตัดคำเพี้ยนบน Flutter Web", en: "Thai tooltips breaking apart on Flutter Web" },
      problem: { th: "tooltip หลายบรรทัดที่ขึ้นบรรทัดด้วย '\\n' บน html renderer ตัดคำไทยทุกคำขึ้นบรรทัดใหม่ เหลือแค่บรรทัดที่ยาวที่สุดที่อ่านได้", en: "Multi-line tooltips joined with '\\n' made the HTML renderer wrap every Thai word onto its own line — only the longest line stayed readable." },
      approach: { th: "สร้าง tooltip เป็น Column ของ Text บรรทัดละตัว (ไม่ตัดบรรทัด) แทนการต่อสตริง ใช้กับคำแนะนำท้ายแผงด้วย", en: "Build tooltips as a Column with one non-wrapping Text per line instead of a joined string — the same fix is used for the notes at the bottom of the panel." },
    },
    {
      id: "motion",
      title: { th: "แผงปิดแล้ว \"แวบหาย\"", en: "The panel “blinked” away" },
      problem: { th: "ตอนปิดแผง ความโปร่งใสลดลงจนหมดในราว 100ms แรก ทั้งที่การเลื่อนยังไม่ทันไปไหน ดูเหมือนแผงหายวับ", en: "On close, the opacity hit zero in the first ~100 ms while the slide had barely started, so the panel looked like it vanished." },
      approach: { th: "เข้า = เลื่อนเร็วแล้วชะลอจนนิ่ง (easeOutQuint 380ms) / ออก = ค่อยๆ ออกตัว (easeInOutCubic 320ms) ทึบไว้ช่วงแรกแล้วจางตอนใกล้พ้นจอ, เปลี่ยนช่อง = เนื้อหาจาง+เลื่อนเล็กน้อย การ์ดไล่เข้าทีละใบ และไม่มีแอนิเมชันเลยถ้าผู้ใช้ปิดแอนิเมชันในระบบ", en: "Enter = fast, then settle (easeOutQuint, 380 ms); exit = ease out gently (easeInOutCubic, 320 ms), staying opaque at first and fading near the edge; switching cells cross-fades with a small slide and staggers the cards — and nothing animates if the OS asks for reduced motion." },
    },
    {
      id: "mvvm",
      title: { th: "จาก State ก้อนเดียว เป็น MVVM ที่เทสต์ได้", en: "From one State class to testable MVVM" },
      problem: { th: "เวอร์ชันแรกทำงานได้ แต่ตัวกรอง การโหลด และการวาดรวมอยู่ใน State ตัวเดียวหลายพันบรรทัด แถมต้องย้ายเข้าเมนูพื้นที่เช่าเวอร์ชัน MVVM โดยที่หน้าสัญญาเดิมต้องได้ค่าเท่าเดิม", en: "The first version worked, but filters, loading and drawing all lived in one multi-thousand-line State — and it had to move into the MVVM version of the rental-area menu while the existing contract screens kept receiving the same values." },
      approach: { th: "แยกเป็น View / ViewModel / Model / Service (#205) แบบย้ายโค้ดอย่างเดียวไม่เปลี่ยนพฤติกรรม, model ไม่มี Flutter widget เทสต์บน VM ได้, ที่มาของข้อมูลเป็น interface (ข้อมูลจริง / ข้อมูลตัวอย่าง seed คงที่) แล้วต่อเข้ากับ state ร่วมของเมนูพื้นที่เช่าผ่าน bridge ที่ส่งค่าให้หน้าสัญญาเท่าเดิมทุกตัว (#210)", en: "Split into View / ViewModel / Model / Service (#205) as pure moves with no behavior change; the model has no Flutter widgets so it tests on the VM; the data source is an interface (real API / fixed-seed sample data); then wired into the area menu's shared state through a bridge that passes the contract screens exactly the same values (#210)." },
      result: { th: "89 เทสต์ : model, ViewModel, bridge และ widget test ที่ 3 ขนาดจอ", en: "89 tests: model, ViewModel, bridge and widget tests at three screen sizes" },
    },
  ] as Note[],

  /**
   * งาน UI อื่นที่ส่งในรอบเดียวกัน — อ้างจาก lib/AdminScaffold (Chao_SideBar, Chao_PageSwitcher), lib/Style/menu_tab.dart,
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
      id: "swatch",
      icon: "Palette",
      tag: "menu_tab.dart",
      title: { th: "ปุ่มสถานะที่เป็นคำอธิบายสีในตัว", en: "Status buttons that double as the color key" },
      problem: { th: "ในมุมมองตาราง ปุ่มกรองสถานะด้านบนกับคำอธิบายสีของตารางบอกเรื่องเดียวกันสองที่", en: "In the timeline view, the status filter buttons and the table's color legend said the same thing twice." },
      points: [
        { th: "MenuTab รับสี่เหลี่ยมสี 14px แทนไอคอนได้ — ปุ่มกรองสถานะจึงเป็นคำอธิบายสีไปในตัว แล้วซ่อนคำอธิบายสีของตาราง", en: "MenuTab can take a 14 px color swatch instead of an icon — the status filters become the legend, and the table's own legend is hidden" },
        { th: "สีพื้นอ่อนมีขอบสีเข้ม 1.5px ถึงจะเห็นบนปุ่มขาว ส่วนปุ่มที่ไม่ส่งสีมายังเป็นไอคอนเหมือนเดิม", en: "Light fills get a darker 1.5 px border so they show on white buttons; buttons without a swatch keep their icon" },
      ],
      demo: { q: "page=area", hint: { th: "ปุ่มสถานะเหนือผังพื้นที่", en: "The status buttons above the floor plan" } },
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
      demo: { q: "page=area&view=grid", hint: { th: "การ์ดล็อกที่เช่าอยู่ → \"กำหนดวัน\"", en: "A rented stall → “Set date”" } },
    },
  ] as Shipped[],

  /** ชื่อเทสต์จริงจาก test/daily_view_test.dart, daily_view_viewmodel_test.dart, daily_area_bridge_test.dart */
  tests: [
    { th: "ช่องเขียวเฉพาะวันขายของสัญญา", en: "Cells turn green only on the contract's selling days" },
    { th: "ตลาดปิดบางวัน: ไม่มีคอลัมน์วันที่ตลาดไม่เปิด", en: "Market closed on some weekdays: no column for those days" },
    { th: "cc_date ตัดวันใช้พื้นที่ / หมดสัญญาแล้วยังนับวันในอดีตที่อยู่ในช่วง", en: "cc_date cuts the days in use / an ended contract still counts its past days" },
    { th: "คำตอบสลับลำดับ: ผลของคำขอเก่าที่มาทีหลังถูกทิ้ง", en: "Out-of-order replies: a stale response that arrives late is dropped" },
    { th: "เปลี่ยนเดือนแล้วโหลดไม่สำเร็จ: ไม่แสดงข้อมูลเดือนเก่า + ลองใหม่ได้ข้อมูลเดือนใหม่", en: "Month change fails to load: old month is not shown + retry loads the new one" },
    { th: "แถวซ้าย-ขวาสูงเท่ากัน ตรงกัน ไม่ล้น @1187 @1920 @1024", en: "Left and right rows stay aligned with no overflow @1187 @1920 @1024" },
    { th: "ลากเมาส์เลื่อนตาราง: กดค้างลากซ้าย-ขวา / ขึ้น-ลง ไม่เปิดแผง", en: "Drag to pan left-right / up-down without opening the panel" },
    { th: "ใบเสนอราคาทับวันเดียวกับสัญญา: ติ๊กตามสัญญา ไม่นับเป็นหลายราย", en: "A quotation overlapping a contract: tick follows the contract, not counted twice" },
    { th: "สัญญาปัจจุบันหมดแล้วแต่ยังไม่ปิด: ห้ามทำสัญญาใหม่ ให้ต่อสัญญา", en: "Current contract ended but not closed: no new contract, renew instead" },
    { th: "ปิดแผง: เลื่อนออกนุ่ม ๆ ทึบช่วงแรก แล้วค่อยจางตอนท้าย", en: "Closing the panel: slides out smoothly, opaque first, fading at the end" },
  ] as L[],
};
