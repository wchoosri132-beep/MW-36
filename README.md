# MW 36 Project Hub

ระบบบริหารจัดการโครงการ **“ครบ 3 รอบ 36 ปี โรงพยาบาลแม่วาง — เคียงอยู่ คู่คนแม่วาง”** (วันงานหลัก 7 มีนาคม 2570)

## สถาปัตยกรรมระบบ (Phase 1 Local Prototype → Phase 2 Production Ready)

- **Frontend Stack**: React 19 + TypeScript + Tailwind CSS v4 + Vite
- **Persistence (Phase 1)**: IndexedDB (`src/storage/indexedDb.ts`) จัดเก็บทั้งโครงสร้างข้อมูลโครงการและไฟล์แนบ (Binary Blobs) ถาวรภายในเบราว์เซอร์เครื่องปัจจุบัน โดยยังไม่เชื่อมต่อฐานข้อมูลภายนอก Google APIs หรือ LINE Messaging API จริง
- **Single Source of Truth Engine (`src/services/progressEngine.ts`)**:
  - คำนวณวันนับถอยหลัง (Asia/Bangkok) สู่ `2027-03-07`
  - งานที่ยังไม่รายงานเก็บเป็น `null` (`รอตรวจสอบ`) ไม่สมมติเป็น `0%` หรือ `100%`
  - คำนวณความก้าวหน้าและ **Coverage** รายกลุ่มงานและภาพรวมจากข้อมูลชุดเดียวกัน
  - แยกกำหนดการจริงจาก Google Calendar Seed (`6 รายการ`) ออกจากผลสำเร็จของงาน และจัดการ All-day exclusive end date (`6–7 มี.ค. 2570`) อย่างถูกต้อง
- **Strict Zero-Hallucination & Governance**:
  - แยก **ยอดรับ–จ่ายจริงที่ยืนยันแล้ว** ออกจาก **ตัวเลขประมาณการ/ร่างในเอกสาร (`B01–B09`)**
  - ระบบ Policy Guard ใน LINE Communication Center เตือนอัตโนมัติหากข้อความ LINE OA พาดพิงเป้าระดมทุนร่าง 8 ล้านบาท หรือข้อมูล BOQ/วิศวกรรมภายใน

## โครงสร้างโมดูลทั้ง 11 ส่วน

1. **Executive Overview** — ภาพรวมผู้บริหาร, Countdown, 8 Workstreams, Real Snapshot Trend, Weekly Summary
2. **Director's Attention** — คิวรอ ผอ. ตัดสินใจ, คิวทบทวนวันแรก `Q01–Q12`, งานติดปัญหา/ล่าช้า และส่งร่างขอรายงานผ่าน LINE
3. **Project Workspace** — ตาราง Compact / จัดกลุ่มตาม Workstream / Kanban, ตัวกรองหลายเงื่อนไข, งานย่อย, Checklist ถ่วงน้ำหนัก, Dependency พร้อมตรวจ Cycle
4. **Master Timeline** — Gantt Chart + กลุ่มงานยังไม่กำหนดวัน + ปฏิทินโครงการ (6 นัดหมายจริง) + Milestones (`M01–M09`) + Critical Path เฉพาะเมื่อมีข้อมูลจริง
5. **Team & Stakeholders** — รายชื่อคณะทำงานและภาคีเครือข่าย (`P01–P08`) พร้อมประวัติการประสานงาน
6. **Fundraising & Finance** — ยอดจริงที่ยืนยันแล้วแยกจากประมาณการร่าง (`B01–B09`) และรายการค่าใช้จ่ายร่าง `79,100` บาท
7. **Document Center** — อัปโหลดหลายไฟล์ลง IndexedDB, Preview/Download, เชื่อม 1 ไฟล์กับหลายงาน และค้นหาดัชนีไฟล์โครงการ 185 รายการ (`MW36_Folder_Document_Index.csv`)
8. **Meeting & Decision Log** — บันทึกประชุม `MT01` (27 ต.ค. 2569), มติ `D01/D02` และสร้างงานติดตามเชื่อม Workspace
9. **LINE Communication Center** — กลุ่มภายใน vs LINE OA สาธารณะ, ระบบอนุมัติก่อนส่ง, Policy Guard และ Outbox จำลอง (`simulated`)
10. **Automation & Integrations** — กฎแจ้งเตือนอัตโนมัติ (Dry-run Preview) + Staging Import & Deduplication สำหรับ **LifeOS 2570 (โฟลเดอร์งานครบ 36 ปี)**, Google Tasks และ Google Calendar
11. **Data, Roles & Settings** — เพิ่ม/แก้ไข/จัดลำดับ/Archive Workstreams แบบป้องกัน Orphan, สลับสิทธิ์จำลอง (Demo RBAC), คลังความรู้, Backup/Restore JSON/CSV และ Audit Log

## แนวทางเชื่อมต่อระบบจริงใน Phase 2

1. **Database & Auth**: ย้าย Repository จาก IndexedDB ไปยัง **Firebase Firestore + Firebase Auth** (หรือฐานข้อมูลกลางที่ ผอ. เลือก) พร้อมบังคับ Server-side RBAC
2. **Google Calendar / Tasks / Drive & LifeOS 2570**: ใช้ Read-only OAuth Scopes นำเข้าผ่าน Staging Review Queue และกันซ้ำด้วย `external_mappings` (`provider + containerId + externalId`) โดยไม่แก้ไขข้อมูลต้นฉบับใน MW Strategy, LifeOS 2570 หรือ Google Calendar
3. **LINE Messaging API**: ใช้ Server-side Webhook รับ `groupId` และเก็บ Channel Access Token ใน Secret Manager (ไม่ใช้ LINE Notify ซึ่งยุติบริการแล้ว และไม่เก็บ Secret ใน Frontend)
