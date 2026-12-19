# MW 36 PROJECT HUB — Master Project Plan & System Requirements V1.0

**โครงการ:** ครบ 3 รอบ 36 ปี โรงพยาบาลแม่วาง  
**คำขวัญ:** เคียงอยู่ คู่คนแม่วาง  
**วันงานหลัก:** 7 มีนาคม 2570 (2027-03-07)  
**เจ้าของระบบ:** ผู้อำนวยการโรงพยาบาลแม่วาง  
**วันที่จัดทำ:** 19 ธันวาคม 2569  
**วัตถุประสงค์ของเอกสาร:** ส่งให้ Google AI Studio ออกแบบและพัฒนา Dashboard / Web Application เฉพาะโครงการ

---

## 0. คำสั่งสำหรับ Google AI Studio (อ่านก่อนเริ่มพัฒนา)

จงทำหน้าที่เป็น Senior Full-stack Developer, UX/UI Designer และ Project Management System Architect เพื่อสร้างระบบ MW 36 Project Hub ตามข้อกำหนดในเอกสารฉบับนี้ สร้างเป็น Web Application แบบ Interactive ที่ใช้งานได้จริงในระดับต้นแบบ ไม่ใช่เพียงภาพ Mockup

- พัฒนาระบบแยกจาก MW Strategy และ LifeOS โดยใช้แนวทาง UI ที่กระชับแบบ Executive Dashboard
- เน้นการจัดการงานและข้อมูลแบบ Dynamic ผู้ใช้แก้ไขโครงสร้างได้เองโดยไม่แก้ Code
- สร้างเริ่มต้นด้วยข้อมูลตัวอย่างที่แยกชัดเจนจากข้อมูลจริง และกำหนดการจริง 6 รายการในภาคผนวกที่ดึงจาก Google Calendar แล้ว อย่าสมมติสถานะความสำเร็จ เปอร์เซ็นต์ หรือยอดบริจาคจริง
- **Phase 1:** สร้างระบบอิสระพร้อม data model, CRUD, การจัดเก็บข้อมูลต้นแบบแบบ persistent, file upload ต้นแบบ และเส้นทางเชื่อมระบบ (adapter/interface) ที่ยังไม่เรียกบริการจริง
- **Phase 2:** จะให้ Google AI Studio ช่วยเชื่อม Google Sheets/Firestore หรือฐานข้อมูลจริง, Google Drive, Google Tasks, Google Calendar, MW Strategy, LifeOS/Todoist และ LINE Messaging API หลังจากตรวจสอบและได้รับอนุญาต
- ห้ามลบ เปลี่ยนแปลง หรือ Sync กลับไปยังข้อมูลต้นฉบับในระบบอื่นโดยอัตโนมัติ ห้ามสร้างรายการ Google Calendar ซ้ำ
- อย่าแสดงปุ่มเชื่อมต่อว่าสำเร็จหรือข้อความว่าส่ง LINE สำเร็จหากยังเป็นโหมดจำลอง
- ทำระบบให้รองรับ desktop, tablet และ mobile โดย desktop เป็นหน้าจอหลักของผู้บริหาร
- เสนอเทคโนโลยีที่เหมาะสมก่อนหรือพร้อมการสร้าง: React + TypeScript เป็นทางเลือกแนะนำ ไม่ใช่ข้อบังคับ; แยก business logic, data repository, integration adapters และ UI ให้ชัดเจนเพื่อพัฒนาต่อ
- ส่งมอบแอปที่เปิดใช้งานได้, source code, data schema, ตัวอย่างข้อมูล, README วิธีรันและแนวทางเชื่อมต่อระบบจริง, พร้อมทดสอบการทำงานหลักตามหัวข้อ Acceptance Criteria

## 1. Background & Objectives

โครงการไม่ได้มีเพียงการจัดงานวันครบรอบ แต่ครอบคลุมการระดมทุนเพื่อปรับปรุงเสริมความมั่นคงอาคารฉุกเฉินพระครูบาบุญหลวง, งานวิศวกรรม, การประสานภาคี, การประชาสัมพันธ์, การจัดงาน, การบริหารเงินบริจาคและการติดตามผลหลังงาน

ปัญหาปัจจุบัน:
- งานกระจายอยู่ใน MW Strategy, LifeOS, Google Calendar, Google Tasks, Todoist, เอกสารและบันทึกแยก
- มองไม่เห็น Progression, ลำดับขั้นตอนและความเชื่อมโยง; ผอ. ต้องจดจำและติดตามด้วยตนเอง
- มีโอกาสเกิดงานซ้ำ, งานตกหล่น, ข้อมูลคนละเวอร์ชัน
- ต้องการระบบให้คณะทำงานอัปเดตความคืบหน้าและรายงานอุปสรรคได้โดยตรง

เป้าหมาย:
1. เป็น Single Source of Truth ของรายละเอียดโครงการ
2. เห็นภาพรวมความพร้อม, งานเร่งด่วน, งานล่าช้า, ผู้รับผิดชอบและ Next Action
3. ติดตาม Milestone และความก้าวหน้าที่ตรวจสอบได้
4. เชื่อมโยงงานกับเอกสาร, การประชุม, มติ, บุคคล, กำหนดการและงบประมาณ
5. สนับสนุนการแจ้งเตือนและการสื่อสารผ่าน LINE ในอนาคต
6. ไม่สร้างภาระกรอกข้อมูลซ้ำและไม่กระทบระบบเดิม

## 2. System Architecture และ Source of Truth

| ระบบ | บทบาท |
|---|---|
| MW 36 Project Hub (ระบบใหม่) | แผนงานรายละเอียด, งานย่อย, ความก้าวหน้า, มติ, การประสานงาน, เอกสารที่เชื่อมกับงาน, การกำกับติดตาม |
| MW Strategy | ภาพรวมเชิงยุทธศาสตร์ของโรงพยาบาล; รับเฉพาะสรุปที่จำเป็นในอนาคต |
| LifeOS / Todoist | ภารกิจส่วนตัวของ ผอ. ที่ต้องลงมือทำ/อนุมัติ/ติดตาม |
| Google Calendar | กำหนดการนัดหมายจริง เป็นระบบหลักของการนัดหมาย |
| Google Tasks | รายการงานส่วนตัวจากระบบเดิม; นำเข้าเฉพาะงานโครงการที่เกี่ยวข้อง |
| Google Drive | คลังไฟล์ต้นฉบับและเอกสารที่ได้รับอนุญาตให้เข้าถึง |
| LINE กลุ่ม / LINE OA | การสื่อสารและแจ้งเตือนตามเงื่อนไข; ไม่ใช่ฐานข้อมูลหลัก |

Architecture: UI → Application Services → Data Repository → Storage Adapter; Integration Adapters (Calendar, Tasks, Drive, Strategy, LifeOS, LINE) แยกต่างหากและปิดไว้โดยค่าเริ่มต้น
Phase 1 ใช้ local/demo repository เช่น IndexedDB (เหมาะกับ Blob) และ/หรือ backend sandbox; หากใช้ localStorage ให้เก็บเฉพาะ metadata ขนาดเล็ก ไม่เก็บไฟล์ขนาดใหญ่หรือ secrets; แจ้งชัดว่าข้อมูลเฉพาะ browser และอุปกรณ์นี้ ไม่รองรับ multi-user จริงจนกว่าจะต่อ backend

## 3. กลุ่มงานหลัก (Workstreams) — ค่าเริ่มต้น แก้ไขได้ทั้งหมด

| รหัส | กลุ่มงาน | ขอบเขตตัวอย่าง |
|---|---|---|
| WS01 | บริหารโครงการ | โครงสร้างกรรมการ, แผนงาน, ประชุม, มติ, กำกับติดตาม |
| WS02 | วิศวกรรมและอาคาร | ข้อมูลตรวจสอบอาคาร, แบบเสริมโครงสร้าง, BOQ, แผนใช้ประโยชน์และติดตามด้านอาคาร |
| WS03 | ระดมทุนและผ้าป่า | ต้นผ้าป่า, จุดกระจาย, ช่องทางบริจาค, กิจกรรมฟุตบอลการกุศลและการระดมทุน |
| WS04 | ภาคีเครือข่าย | วัด, ชุมชน, ภาครัฐ, เอกชน, ผู้สนับสนุน, การประสานงาน |
| WS05 | ประชาสัมพันธ์ | โลโก้, Poster, Onepage, LINE OA, คลิป, สื่อออนไลน์, สื่อหน้างาน |
| WS06 | การเงินและธรรมาภิบาล | บัญชีบริจาค, หลักฐาน, การรับมอบ, ค่าใช้จ่าย, คณะกรรมการกำกับ, รายงาน |
| WS07 | การจัดงาน 7 มี.ค. 2570 | พิธีการ, สถานที่, แขก, กำหนดการ, ทีมปฏิบัติงาน |
| WS08 | ติดตามผลหลังจัดงาน | สรุปผล, ขอบคุณผู้สนับสนุน, รายงานและติดตามการดำเนินงานด้านอาคาร |

ในแต่ละกลุ่มมีแผนงานหลัก → งานย่อย → ขั้นตอน/Checklist → Milestone ตามต้องการ ผู้บริหารเปลี่ยนชื่อ เพิ่ม ลด ย้าย จัดลำดับ หมวดหมู่ได้ผ่าน Settings

## 4. Navigation & Page requirements

### 4.1 Executive Overview
- หน้าแรกเน้นข้อมูลที่จำเป็น ไม่ใส่ filter bar ใหญ่ด้านบน
- Countdown วันงานหลัก (คำนวณ Asia/Bangkok), Overall Progress, จำนวนงานทั้งหมด/เสร็จ/กำลังทำ/เกินกำหนด/รอตัดสินใจ
- กล่อง Workstream Progress ของทุกกลุ่มงาน กดเปิดรายละเอียดได้, แสดง denominator และ coverage ของการรายงาน
- Upcoming milestones, Critical Issues, Next 7 Days, งานที่รอ ผอ. ตัดสินใจ
- แนวโน้มความก้าวหน้าตามเวลาเฉพาะเมื่อมี snapshot จริง, ไม่มีข้อมูลให้แสดง “ยังไม่มีข้อมูล”
- ปุ่ม Export / Print summary ที่กระชับ. ตัวเลขทุกกล่องมาจาก data source เดียวกัน

### 4.2 Director's Attention
มุมมองเฉพาะผู้บริหาร:
- รออนุมัติ/ตัดสินใจ, งานที่ ผอ. รับผิดชอบเอง, รอรายงาน, ถูกบล็อก, ล่าช้า, ใกล้ครบกำหนด
- เรียงตามความสำคัญและกำหนดเวลา; แสดงผู้รับผิดชอบ, ปัญหา, Next Action, เอกสาร, วันที่อัปเดตล่าสุด
- กดเข้า record เดียวกับ Workspace, บันทึกมติ/มอบหมาย/ขอรายงานได้ตามสิทธิ์

### 4.3 Project Workspace
- ตาราง compact responsive, ค้นหาทั้งงานหลัก/งานย่อย/รายละเอียด, filter แบบ multi-select (กลุ่มงาน, ผู้รับผิดชอบ, สถานะ, priority, กำหนดเวลา), sort คอลัมน์, reset filters
- ปรับสลับ List / Kanban / grouped workstream view ได้หากทำได้โดยไม่เพิ่มความซับซ้อน
- แสดงชื่อแผนงาน, กลุ่มงาน, เจ้าของงานหลายคน, สถานะ, Progress, start/due, งานถัดไป, dependency, risk, updatedAt
- คลิกเปิด Drawer หรือ Modal รายละเอียด: วัตถุประสงค์, ผลลัพธ์, Checklists, งบ, KPI, ความเห็น, ประวัติ, เอกสาร, นัดหมายที่เกี่ยวข้อง
- เพิ่ม/แก้ไข/ทำสำเนา/ย้ายหมวด, แก้ไขสถานะ, อัปเดตผลและแนบหลักฐาน
- **ไม่วางปุ่มลบถาวรใน Workspace**; เก็บถาวร/กู้คืนผ่าน Data & Settings

### 4.4 Master Timeline
- Gantt/Timeline มุมมองเดือน/สัปดาห์/วัน; เริ่มจากช่วงแผนงานที่ตั้งค่าได้, แสดงวันงานหลักและ Milestone
- จัดกลุ่มตาม workstream, เรียงตาม start date, แสดง start/due จริง; งานไม่ระบุวันอยู่กลุ่ม “ยังไม่กำหนด”
- งานย่อยซ่อนเป็นค่าเริ่มต้นและ toggle เปิดได้, ✓/✗ หรือสถานะชัดเจน
- Zoom, คลิก bar ดูรายละเอียด, เปิดมุมมองปฏิทิน; แสดง dependency และงานถูกบล็อก
- Critical Path แสดงเมื่อมี dependency และ duration พอคำนวณได้เท่านั้น (ไม่สร้างเส้นวิกฤติปลอม)
- Event จาก Calendar เป็นกำหนดการ ไม่ถือว่า task เสร็จเพียงเพราะวันผ่านไป

### 4.5 Team & Stakeholders
- จัดการรายชื่อคณะกรรมการ/คณะทำงาน, กลุ่มทีม, ผู้ประสานงาน, ภาคี, บทบาท, ช่องทางติดต่อที่ได้รับอนุญาต
- แสดงงานที่ได้รับมอบหมาย ความคืบหน้า และ next action ของแต่ละทีม
- บันทึกการประสานงาน, ผลการติดต่อ, นัดหมายครั้งถัดไป
- ข้อมูลส่วนบุคคลจำกัดสิทธิ์; ห้ามนำเบอร์หรือข้อมูลส่วนบุคคลมาเผยแพร่โดยอัตโนมัติ

### 4.6 Fundraising & Finance
- ติดตามแผนกิจกรรมระดมทุน, ยอดบริจาคที่บันทึกและตรวจสอบ, ค่าใช้จ่าย, ยอดสุทธิ, หลักฐาน และการกระทบยอด
- แยกรายการประมาณการกับยอดจริง, รายการรอตรวจสอบกับยืนยันแล้ว
- ข้อมูลรายรับเขียว/รายจ่ายแดง, แสดงจำนวนเงินและช่วงเวลา
- ห้ามสมมติเป้าหมายระดมทุน 8 ล้านบาทในหน้าสาธารณะหรือค่าเริ่มต้น (เดิมขอเอาออกจากสื่อเผยแพร่); อนุญาตกรอกเป้าหมายภายในได้ตามสิทธิ์
- ข้อมูลผู้บริจาค, บัญชี, หลักฐานการเงินจำกัดสิทธิ์; ไม่ส่ง LINE OA หากยังไม่ผ่านอนุมัติ
- แสดงการเงินของโครงการ ไม่ใช่ระบบบัญชีราชการทดแทน

### 4.7 Document Center — ต้องมีระบบ Upload
- หมวดเอกสารตั้งต้น: บริหาร/รายงานประชุม, วิศวกรรม/แบบ, หนังสือราชการ, ระดมทุน/ผ้าป่า, การเงิน, ประชาสัมพันธ์, กำหนดการจัดงาน, ภาพ/วิดีโอ
- Upload หลายไฟล์, progress/error, รองรับ PDF, DOCX, XLSX, PPTX, JPG/PNG และวิดีโอตามข้อจำกัดการจัดเก็บ
- จัดเก็บไฟล์/metadata อย่างถาวรในขอบเขตของต้นแบบ, เปิด preview/download, ค้นหา, filter, version และวันที่/ผู้แนบ
- แนบ Google Drive, Canva หรือ URL อื่นได้; แสดง permission/visibility ไม่เปิดข้อมูลโดยอัตโนมัติ
- ไฟล์เดียวเชื่อมได้หลายงาน/หลายกิจกรรม โดยไม่ต้อง upload ซ้ำ ใช้ document_links
- ใช้ฝั่ง server ตรวจ MIME/ขนาด/ชื่อไฟล์และสิทธิ์ก่อนให้บริการไฟล์ใน production; ห้าม public link สำหรับเอกสารภายใน
- ใช้ Archive แทนการลบถาวร; ต้นแบบเก็บ Blob ใน IndexedDB หรือ storage sandbox; export metadata ไม่เท่ากับ export ไฟล์จริง ต้องให้ backup file โดยชัดเจน
- ในอนาคตใช้ Google Drive folder ของโครงการตามสิทธิ์; ยังไม่ย้ายไฟล์ต้นฉบับจาก project หรือ Drive ใน Phase 1

### 4.8 Meeting & Decision Log
- รายละเอียดประชุม วัน เวลา สถานที่ ผู้เข้าร่วม วาระ เอกสารประกอบ มติ
- Action items จากมติ, ผู้รับผิดชอบ, due, link งานที่มีอยู่หรือสร้างงานใหม่โดยไม่สร้างซ้ำ
- Decision log: เรื่องที่รออนุมัติ, ทางเลือก, ผลตัดสินใจ, ผู้อนุมัติ, วันที่, หลักฐาน
- แยกกำหนดการประชุมกับผลประชุมจริง; วันที่ใน Calendar ที่ผ่านมา ไม่เท่ากับประชุมเสร็จ

### 4.9 LINE Communication Center
- สร้าง/แก้ไขรายชื่อปลายทาง เช่น กลุ่มกรรมการ, กลุ่มคณะทำงาน, กลุ่มประชาสัมพันธ์, LINE OA
- เลือกกลุ่มรับข้อความ, template, preview รูปแบบข้อความ, เลือกงาน/เอกสาร/ลิงก์รายละเอียด
- Manual Send แบบยืนยันก่อนส่ง และ automatic notification ตาม Automation Center
- ต้นแบบปุ่ม "จำลองการส่ง/สร้างตัวอย่างข้อความ" เท่านั้น; ไม่มี API token จริง ไม่มีการส่งออก
- Outbox/Send Log: queued / simulated / sent / failed / skipped, เวลา, ปลายทาง, rule/record, retry count, error ที่ไม่เปิดเผย secret; ห้ามบันทึก simulated เป็น sent
- ข้อความกระชับ ชื่องาน เจ้าของ due สถานะ action link โดยลิงก์ภายในต้อง login และตรวจสิทธิ์
- LINE Notify เลิกบริการ 31 มีนาคม 2568; ใช้ LINE Messaging API ใน production; LINE OA ต้องถูกเชิญเข้า LINE group และอนุญาตเข้ากลุ่ม; groupId ต้องได้จาก webhook ตามสิทธิ์ (กลุ่มหนึ่งมี OA ได้หนึ่งบัญชีในเวลาเดียวกัน), ส่วน OA followers ใช้ messaging ตามช่องทางและ audience; แยก internal group จาก public followers
- API Reference: https://developers.line.biz/en/docs/messaging-api/group-chats/ และ https://developers.line.biz/en/docs/messaging-api/sending-messages/

### 4.10 Automation Center
- global enable/disable switch (เริ่ม off); rule per trigger, เปิด/ปิดได้, กลุ่มเป้าหมาย, Template, schedule, timezone Asia/Bangkok, quiet hours, approval policy, throttle และ deduplication
- การแจ้งเตือน: งานมอบหมายใหม่; due อีก 7/3/1 วัน; overdue; รออนุมัติ; งานถูกบล็อก; มติประชุมใหม่; สรุปความก้าวหน้ารายสัปดาห์; Countdown; ข้อมูลระดมทุนที่อนุมัติแล้ว
- ตั้ง schedule ได้ เช่น ทุกศุกร์ 16:00 เป็นเพียงค่าตัวอย่าง
- การแจ้งงานภายในส่งตามสิทธิ์; broadcast ข่าวสาธารณะและข้อมูลการเงินต้องมีการอนุมัติก่อน
- Phase 1 scheduler จำลอง/preview เท่านั้น ไม่สัญญาทำงานเบื้องหลังตอนปิด Browser; Phase 2 server-side scheduled job พร้อม idempotency, rate limit, retry/backoff และ audit

### 4.11 Data & Settings — สำคัญมาก
- CRUD กลุ่มงาน, หมวด, ประเภทงาน, สถานะ, สี, priority, milestone/weight, ผู้รับผิดชอบหลายคน, ทีม, ประเภทเอกสาร, กลุ่ม LINE, Template และสิทธิ์
- Drag/reorder หรือเลื่อนขึ้นลง, เปิด/ปิดการใช้งาน, Archive/Restore, ค้นหา, Import/Export/Backup
- เปลี่ยนชื่อหมวดไม่กระทบ record ที่อ้างอิง ID; ไม่ hard-code หมวดใน business logic
- ก่อน Archive หมวดที่มีงาน ให้แสดงจำนวน record ที่อ้างอิง, เลือกเก็บหมวดเดิมแบบ archived หรือย้ายไปหมวดอื่น; ป้องกัน orphan
- audit log ระบุ actor, เวลา, action, record, before/after ที่ไม่เปิดเผย secret
- จัดการ deletion ที่มีผลกว้างพร้อม confirmation เฉพาะผู้ดูแล ไม่ลบต้นฉบับจาก external system

## 5. Data Model (แนะนำ, ปรับได้ตามสถาปัตยกรรม)

ทุก entity ใช้ stable UUID, createdAt, updatedAt; archivedAt/createdBy/updatedBy ตามเหมาะสม. เก็บ date เป็น ISO 8601, แสดงไทย/พ.ศ., timezone Asia/Bangkok. date-only ไม่แปลง UTC จนเลื่อนวัน. เงินเป็นจำนวนเต็มหน่วยสตางค์หรือ decimal ที่แม่นยำ.

| Collection/table | Required fields/relationship |
|---|---|
| projects | id, name, slogan, eventDate, timezone, startDate, endDate, settings |
| workstreams | id, projectId, name, description, color, order, weight, active |
| categories / taskTypes | id, projectId, name, order, active |
| statuses | id, projectId, label, color, order, semanticState (unverified/todo/in_progress/blocked/review/done/cancelled), active |
| priorities | id, label, rank, color, active |
| tasks | id, projectId, workstreamId, categoryId, typeId, parentTaskId, title, description, objective, deliverable, statusId, priorityId, startDate, dueDate, progressMode, manualProgress, weight, needsDirectorDecision, nextAction, blocker, budgetEstimate, notes, sourceType, externalId, sourceUrl, verifiedAt, archivedAt |
| task_assignments | id, taskId, personId, role |
| checklist_items | id, taskId, label, done, weight, dueDate, completedAt, order |
| dependencies | id, predecessorTaskId, successorTaskId, dependencyType; ห้าม cycle |
| milestones | id, projectId, workstreamId, taskId, title, targetDate, achievedAt, weight, status |
| people / teams / team_members | id, name, role, contact fields ตามสิทธิ์, active; association ใช้ id |
| stakeholders / contact_logs | id, organization, type, contactPersonId, ownerId, status, notes, nextContact, linkedTaskId |
| events | id, title, start, end, allDay, timezone, location, status, sourceType, sourceCalendarId, externalId, sourceUrl, linkedTaskId, verificationStatus |
| meetings / decisions | id, eventId, title, heldAt, agenda, minutes, decision, decisionStatus, approvedBy, approvedAt, linkedTaskId |
| documents | id, title, categoryId, storageProvider, storageKey, originalName, mime, size, version, visibility, uploadedBy, uploadedAt, externalUrl |
| document_links | id, documentId, entityType, entityId |
| fundraising / transactions | id, type(income/expense), category, amount, currency, date, reference, verificationStatus, visibility, activityId, documentId, recordedBy, approvedBy, approvedAt |
| line_destinations | id, displayName, destinationType(group/room/oa_audience), externalRef, visibility, active; secret ไม่เก็บใน client |
| notification_templates / rules | id, name, trigger, destinationIds, schedule, timezone, enabled, templateId, approvalRequired, quietHours, dedupKey |
| notification_outbox | id, ruleId, destinationId, recordType, recordId, preview, status, attempt, queuedAt, sentAt, result |
| integrations / external_mappings | id, provider, mode, externalContainerId, externalId, entityType, localId, externalUpdatedAt, lastSyncedAt, conflictStatus |
| progress_snapshots | id, projectId, workstreamId, asOf, progress, coverage, denominator, calculationVersion |
| audit_logs | id, actorId, action, entityType, entityId, timestamp, summary |

สถานะเริ่มต้น: รอตรวจสอบ, ยังไม่เริ่ม, กำลังดำเนินการ, รอข้อมูล/ติดปัญหา, รออนุมัติ, เสร็จสิ้น, ยกเลิก. สถานะชื่อไทยแก้ได้ แต่ semanticState ใช้คำนวณให้คงความหมาย.

## 6. Progression / Business Rules (ข้อเสนอสำหรับ V1)

- งานที่ยังไม่มีการรายงาน progress = null/ไม่ทราบ (แสดง “รอตรวจสอบ” ไม่ใช่ 0% โดยอัตโนมัติ)
- งานที่ยืนยันยังไม่เริ่ม = 0%, งานยืนยันเสร็จ = 100%; กำลังทำเลือก manual progress หรือ weighted checklist
- checklist progress = sum(weight ของข้อที่เสร็จ) / sum(weight ของรายการทั้งหมด) × 100, เฉพาะเมื่อมีรายการและน้ำหนักมากกว่า 0; default weight 1; ป้องกัน double count งานหลักกับงานย่อย
- parent task ใช้ rollup จากงานลูกที่เป็น leaf หรือมีค่าที่เจ้าของงานยืนยัน; ไม่รวม parent ซ้ำกับ children
- Workstream Progress = น้ำหนักเฉลี่ยของงานที่มีข้อมูลและอยู่ในขอบเขต; แสดง Coverage = น้ำหนักงานที่มีข้อมูล / น้ำหนักงานที่ต้องรายงานทั้งหมด. หาก coverage ไม่ครบ แสดงว่าเป็น progress ที่รายงานแล้ว ไม่กล่าวอ้างว่าเป็น progress ทั้งหมด
- Project Progress = น้ำหนักเฉลี่ย Workstream/Milestone ตามวิธีที่ตั้งค่า; เริ่มต้นเท่ากันและให้แก้ได้; แสดงสูตรและ coverage; baseline/scope change มีบันทึก, ไม่สุ่มเลข
- ไม่นับ canceled/archived ใน active denominator; แจ้งผลการเปลี่ยนขอบเขตและน้ำหนัก
- Overdue = dueDate ก่อนวันปัจจุบันใน Bangkok และยังไม่เสร็จ/ไม่ยกเลิก; งานไม่ระบุวันไม่ถือเป็นล่าช้า; due วันนี้แสดง due today; blocked แยกจาก overdue
- RAG: แดง = overdue/critical blocked; เหลือง = ใกล้กำหนด/มีความเสี่ยง; เขียว = on track หรือเสร็จตามเงื่อนไข; เทา = ไม่ทราบ; ผู้ใช้เห็นคำกำกับไม่พึ่งสีอย่างเดียว
- Calendar status confirmed = ยืนยันนัดใน Calendar ไม่เท่ากับเสร็จสิ้นงาน; ห้าม inference attendance/decision/progress
- รายการเงินนับยอดจริงเฉพาะ verified/approved ตามนโยบาย; ห้ามนับยอดประมาณการรวมซ้ำ
- เก็บ snapshot จริงตามเวลาที่บันทึก ไม่สร้างประวัติย้อนหลังจากการเดา

## 7. UX/UI Design Requirements

- Modern Executive Dashboard, minimal clean, professional และ compact
- Branding: gold/cream/brown/accent สีเขียวเข้มที่เหมาะกับงาน 36 ปี; ใช้พื้นอ่านง่ายและ contrast ดี ไม่ทำทั้งหน้าจอเป็นสีเหลือง; ให้ผู้ใช้ปรับธีมได้ในอนาคต
- ใช้ชื่อ “MW 36 Project Hub” และคำขวัญ “เคียงอยู่ คู่คนแม่วาง”; ใช้ โลโก้ 36 ปีของโรงพยาบาลเมื่อได้รับไฟล์ต้นฉบับจริง ห้ามวาดแทนแล้วอ้างว่าเป็นโลโก้จริง
- desktop: sidebar compact พับได้, content กว้างแนวนอน, top bar เฉพาะเรื่องจำเป็น
- tablet/phone: navigation drawer, card/table responsive และ detail drawer; ไม่ต้องเลื่อนแนวนอนในหน้า overview ส่วนตาราง/Timeline ให้ scroll ตามจำเป็น
- filter/search อยู่เฉพาะหน้าใช้งานที่ต้องการ; hide/show filter; multi-select, sort, count, clear filters
- สรุปก่อน เจาะรายละเอียดได้ทุกการ์ดที่มีความหมาย, หลีกเลี่ยง whitespace มากเกินไป, ไม่ใส่ icon/ข้อความตกแต่งหรือคำอธิบายซ้ำ
- ใช้ status badge พร้อม label ชัดเจน, typography ไทยอ่านง่าย, หน่วย/วันที่สม่ำเสมอ
- Empty/loading/error states ที่ชัดเจนและมี action; ออกแบบ keyboard, focus, accessible contrast และ form validation
- ไม่ใส่ปุ่ม/เมนูที่กดแล้วไม่มีคำอธิบายหรือผล; placeholder integration ต้องแจ้งว่า “ยังไม่ได้เชื่อมต่อ / จำลอง”

## 8. Roles, Security & Permissions

| บทบาท | สิทธิ์ |
|---|---|
| Director | ดูภาพรวมและรายละเอียด, ตัดสินใจ/อนุมัติ, กำกับติดตาม, ดูรายงานและเอกสารตามสิทธิ์ |
| Project Admin | จัดการโครงการ, งาน, โครงสร้าง, ทีม, เอกสาร, การตั้งค่า, import/export, audit; ไม่อนุมัติแทน ผอ. หากไม่ได้รับสิทธิ์ |
| Team Leader / Member | อัปเดตงานที่รับผิดชอบ, รายงานอุปสรรค, แนบเอกสาร, ดูข้อมูลที่ได้รับมอบหมาย |
| Viewer (เพิ่มเติมถ้าจำเป็น) | อ่านเฉพาะข้อมูลที่อนุญาต |

Phase 1 ใช้ role demo สำหรับตรวจ UX และติดป้ายว่าไม่ใช่ security boundary; Phase 2 ต้องมี authentication + server-side RBAC ราย entity/field, protected file downloads, access audit, backup/restore, CSRF/XSS prevention ตาม stack. ไม่ใส่ credentials หรือ Access Token ใน JS, source repo หรือ export; ใช้ Secret Manager / server-side environment. ไม่เผยเอกสารภายในทาง public link. ไม่เปิดเผยข้อมูลส่วนบุคคล/การเงินไป LINE OA อัตโนมัติ.

## 9. Integration & Migration Plan (ยังไม่ต้องเชื่อมจริงใน Phase 1)

### 9.1 Import staging
- Import JSON/CSV พร้อม preview/mapping, validation, duplicate checking, review, apply selected, import history และ error report
- key สำหรับข้อมูลภายนอก: provider + container/account scope + externalId; งานที่มี mapping เดิม update record หลัง review, ไม่ insert ซ้ำ
- ถ้า title/date ใกล้เคียงแต่ไม่มี ID เดิม ให้ flag possible duplicate ให้คนตัดสิน; ไม่ merge อัตโนมัติ
- บันทึก source URL/ID, sourceUpdatedAt, importedAt, lastSyncedAt; external status ไม่เขียนทับ local project progress โดยอัตโนมัติ
- สิ่งที่ไม่ได้ตรวจสอบให้ระบุรอตรวจสอบ; preserve external original

### 9.2 Adapter contracts (ชื่อ illustrative)
- CalendarAdapter.listEvents(filters), TasksAdapter.listTaskLists/listTasks, DriveAdapter.listFiles/uploadFile/getAuthorizedLink, StrategyAdapter.listPlans, LifeOSAdapter.listTasks, LineAdapter.preview/send (หลังอนุมัติและเปิดระบบจริง)
- Local repository: list/get/create/update/archive/restore; integration mock return typed result plus simulated flag
- ใน Phase 2 Google Calendar/Tasks เริ่ม read-only scopes เท่าที่จำเป็น; Calendar เป็นข้อมูลหลักของนัดหมาย, sync external-updates review conflicts; write-back ต้องได้รับอนุมัติแยก
- ไม่เปลี่ยนแปลง LifeOS/MW Strategy เดิม; หากภายหลังส่งเฉพาะงาน ผอ. กลับไป ให้ใช้ explicit opt-in/unique mapping
- Google Drive real upload ต้องกำหนดโฟลเดอร์และสิทธิ์ก่อน; ห้ามสร้าง public sharing เอง
- LINE Messaging API ต้องมี channel token/server secret, webhook signature verification, กลุ่มถูกผูกอย่างถูกต้อง, manual test send ที่ได้รับอนุญาต, quota/rate limit และโหมด sandbox/prod แยก
- dashboard integration status: not_connected / configured / test_passed / active / failed, last verified/sync, error, retry, emergency off. ค่าเริ่มต้น not_connected
- เอกสารอ้างอิง LINE Notify termination: https://developers.line.biz/en/news/2024/?article=line-notify-will-be-discontinued&day=07&month=10

## 10. Seed data จาก Calendar (ข้อมูลจริงที่ค้นพบ ณ 19 ธ.ค. 2569)

นำเข้าเป็น events แยกจาก task โดยใช้ ID ในไฟล์ MW36_Calendar_Seed.json. ข้อมูลด้านล่างยืนยันเฉพาะว่ามีการลงกำหนดการ ไม่ใช่ยืนยันผลการดำเนินงาน. หมวดเป็นคำแนะนำให้ตรวจสอบ

| วันที่ (พ.ศ.) | เวลา | กำหนดการ | หมวดแนะนำ |
|---|---|---|---|
| 5 พ.ย. 2569 | 13:30–16:00 | ประชุมงานครบ 3 รอบ 36 ปี โรงพยาบาลแม่วาง | WS01 |
| 18 พ.ย. 2569 | 13:30–15:00 | ประชุมติดตามงาน 36 ปี รพ.แม่วาง | WS01 |
| 26 พ.ย. 2569 | 09:00–12:00 | นพ.สสจ./รอง นพ. ลงพื้นที่ รพ.แม่วาง (วาระผ้าป่า/ตึก) | WS01/WS02/WS03 |
| 15 ม.ค. 2570 | ทั้งวัน | ฟุตบอลการกุศล งาน 36 ปี รพ.กับดารา | WS03 |
| 6–7 มี.ค. 2570 | ทั้งวัน | กิจกรรมระดมทุน ผ้าป่า รพ.แม่วาง | WS03 |
| 7 มี.ค. 2570 | ทั้งวัน | กิจกรรมสำคัญครบ 3 รอบ 36 ปี รพ.แม่วาง | WS07 |

รายการ 5 พ.ย. 2569 มีต้นทาง Todoist ผ่าน LifeOS Sync (Task ID 6hrXCgC94X6Jp3Vm); ควรใช้เป็น mapping เบื้องต้นเพื่อไม่ให้เกิดงานซ้ำ.
Calendar ที่ค้นพบ: ตารางงาน ผอ.วิทิต; ช่วงค้นหา มิถุนายน 2569–พฤษภาคม 2570; Google Tasks ยังไม่ได้อ่านข้อมูลจริง. รายการที่อาจเพิ่มจากเอกสารและระบบอื่นต้องตรวจสอบแยก.
All-day event end date ใน seed เป็น exclusive ตามรูปแบบ Calendar (6–7 มี.ค. = end 8 มี.ค.)

## 11. ลำดับการพัฒนา (Deliverables)

### Phase 1A — Core Project Management
1. สร้าง repository + schema และ seed
2. Executive Overview + Director's Attention
3. Project Workspace + Workstream configuration + Task CRUD + assignments + progress
4. Master Timeline + Calendar events
5. Data & Settings + archive + audit + import/export

### Phase 1B — Supporting Modules
6. Team & Stakeholders, Meeting & Decision Log
7. Document Center พร้อม upload/preview/download/link
8. Fundraising & Finance
9. LINE Communication & Automation mock/preview; ไม่มี external connection
10. Responsive layout, usability checks, README และ export package

### Phase 2 — Real Integration (Google AI Studio ดำเนินการภายหลัง)
- เลือก storage backend, Auth, permission, secrets และ hosting; migrate demo data หลัง review
- เชื่อม Calendar/Tasks/Drive read-only ก่อน, ตรวจ MW Strategy/LifeOS mapping, ทดสอบ no duplication
- เชื่อม LINE test group ก่อนเปิดใช้งานจริง, review schedule และ audience, test failed/duplicate message
- เปิดใช้งานจริงเมื่อเจ้าของระบบรับรองข้อมูล สิทธิ์ และนโยบายการส่ง

## 12. Acceptance Criteria (ตรวจรับต้นแบบ)

- [ ] เปิดแอปได้โดยไม่ต้องเชื่อมบริการจริง และระบุโหมด demo ชัดเจน
- [ ] เพิ่ม/แก้ไข/ย้าย/จัดลำดับ/Archive/Restore workstream, status, priority ได้ และ task ที่อ้างอิงไม่หาย
- [ ] สร้างแผนหลัก งานย่อย Checklist และมอบหมายผู้รับผิดชอบหลายคนได้
- [ ] Progress/coverage/overdue และยอดรวมทุกหน้าคำนวณจากข้อมูลชุดเดียว; null ไม่ถูกตีความเป็นเสร็จหรือ 0%
- [ ] ค้นหาและกรองหลายเงื่อนไข, sort, drill-down และ Master Timeline ใช้งานได้
- [ ] กำหนดการทั้ง 6 รายการแสดงวันที่ไทยถูกต้อง ไม่ถือรายการย้อนหลังเป็นเสร็จโดยอัตโนมัติ
- [ ] Upload/preview/download file และเชื่อมเอกสารกับหลาย record ได้; error/dedup/version/visibility ชัดเจน
- [ ] บันทึกประชุม มติ งานที่เกิดจากมติ และเรื่องรอตัดสินใจได้
- [ ] แสดงรายรับรายจ่ายและหลักฐาน ไม่สร้างยอดจริงสมมติ
- [ ] ตั้งกลุ่ม LINE, rule, schedule, preview และส่งจำลองได้; log ระบุ simulated ไม่ส่งจริง
- [ ] ข้อมูลเปลี่ยนแล้วคงอยู่หลัง refresh ภายในขอบเขตต้นแบบ; backup/export/import ทดสอบแล้วและระบุหากไฟล์แนบไม่รวม
- [ ] role demo มี label; production prerequisites ระบุชัดเจน; ไม่มี token, secret หรือข้อมูลส่วนบุคคลที่ไม่จำเป็นใน frontend
- [ ] ใช้งานได้บน desktop/tablet/mobile; สถานะ empty/loading/error ครบ; ปุ่มที่ทำงานจริงและ validation ครบ
- [ ] ส่งมอบ source และ README ที่ Google AI Studio นำไปพัฒนาต่อได้

## 13. ขอบเขตที่ยังต้องตัดสินใจร่วมกับ ผอ.

- เลือก backend จริง: Google Sheets เหมาะกับเริ่มต้น/งานไม่ซับซ้อน; หากหลายผู้ใช้พร้อมกัน, ไฟล์, RBAC, transaction และ automation จริง ควรประเมิน Firestore/ฐานข้อมูลอื่น
- รายชื่อคณะทำงานจริง, สิทธิ์, น้ำหนัก workstream/Milestone, วันเริ่ม/ครบกำหนดงาน, Progress baseline และยอดบริจาคจริง
- โฟลเดอร์ Drive, calendar/account scope, tasks lists, MW Strategy/LifeOS integration contract
- LINE OA ที่จะใช้, group destination, ผู้อนุมัติ, quota, quiet hours และ policy การสื่อสาร
- เอกสารเดิมยังอยู่ที่เดิม; ไม่ต้องย้ายหรือเชื่อมจริงจนกว่าจะยืนยัน
- หน่วยงานสามารถเพิ่มเติม/ลดหมวด ฟังก์ชัน และ UI ได้ตามความเหมาะสม โดยรักษาเสถียรภาพของข้อมูลและไม่สร้างภาระซ้ำ

**หลักการสำคัญ:** Dynamic • Centralized • Connected • Automated • Collaborative • Executive-friendly  
**เป้าหมาย:** ระบบทำหน้าที่จดจำ ติดตาม และแจ้งเตือน ส่วน ผอ. ทำหน้าที่บริหาร ตัดสินใจ และกำกับผลลัพธ์
