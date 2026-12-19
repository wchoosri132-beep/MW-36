export interface OfficialAssetItem {
  id: string;
  title: string;
  subtitle: string;
  category: 'concept' | 'donation' | 'engineering' | 'poster' | 'logo';
  categoryLabel: string;
  path: string;
  featured?: boolean;
  aspect?: 'landscape' | 'portrait' | 'square';
}

export const OFFICIAL_LOGO_TRANSPARENT =
  '/assets/aistudio/Warm_Modern_Lanna_36_Logo-removebg-preview_dff1e9ef.png';

export const OFFICIAL_LOGO_WHITE =
  '/assets/aistudio/Warm_Modern_Lanna_36_Logo_8c8746c0.png';

export const OFFICIAL_HERO_BANNER =
  '/assets/aistudio/Background_4a07acfb.jpg';

export const OFFICIAL_PROJECT_OVERVIEW_POSTER =
  '/assets/aistudio/36_____________________________________697c6f3b.png';

export const OFFICIAL_ENGINEERING_BRIEF =
  '/assets/aistudio/Mae_Wang_Hospital_Engineering_Brief_c148ac27.png';

export const OFFICIAL_DONATION_CHANNEL_WIDE =
  '/assets/aistudio/______________36______._______4f67abf3.png';

export const OFFICIAL_DONATION_BOX_SQUARE =
  '/assets/aistudio/____________f117f63c.png';

export const OFFICIAL_DONATION_TEMPLATE =
  '/assets/aistudio/Mae_Wang_Hospital_Donation_Template_e4138c29.png';

export const OFFICIAL_ASSETS: OfficialAssetItem[] = [
  {
    id: 'asset-hero',
    title: 'ภาพแนวคิดหลักโครงการ 36 ปี',
    subtitle: 'ร่วมบุญ เพื่อโรงพยาบาลของเรา · อาคารฉุกเฉิน พระครูบาบุญหลวง',
    category: 'concept',
    categoryLabel: 'แนวคิดหลัก',
    path: OFFICIAL_HERO_BANNER,
    featured: true,
    aspect: 'landscape',
  },
  {
    id: 'asset-overview',
    title: 'อินโฟกราฟิกภาพรวมโครงการ 36 ปี',
    subtitle: 'ที่มา วัตถุประสงค์ ประโยชน์ 6 ด้าน และกำหนดการ 7 มีนาคม 2570',
    category: 'concept',
    categoryLabel: 'แนวคิดหลัก',
    path: OFFICIAL_PROJECT_OVERVIEW_POSTER,
    featured: true,
    aspect: 'portrait',
  },
  {
    id: 'asset-engineering',
    title: 'สรุปข้อมูลวิศวกรรม อาคารพระครูบาบุญหลวง',
    subtitle: 'อาคาร ค.ส.ล. 3 ชั้น · 1,633.50 ตร.ม. · แนวทางเสริมกำลังโครงสร้าง',
    category: 'engineering',
    categoryLabel: 'วิศวกรรมอาคาร',
    path: OFFICIAL_ENGINEERING_BRIEF,
    featured: true,
    aspect: 'portrait',
  },
  {
    id: 'asset-donation-wide',
    title: 'ป้ายช่องทางร่วมบริจาค (แนวนอน)',
    subtitle: 'ธนาคารออมสิน สาขาแม่วาง · 020494442476 · ลดหย่อนภาษี 2 เท่า',
    category: 'donation',
    categoryLabel: 'สื่อระดมทุน',
    path: OFFICIAL_DONATION_CHANNEL_WIDE,
    featured: true,
    aspect: 'landscape',
  },
  {
    id: 'asset-donation-box',
    title: 'ป้ายกล่องรับบริจาค (จัตุรัส)',
    subtitle: 'ร่วมค้ำจุนอาคารแห่งศรัทธา ให้เป็นที่พึ่งของคนแม่วาง',
    category: 'donation',
    categoryLabel: 'สื่อระดมทุน',
    path: OFFICIAL_DONATION_BOX_SQUARE,
    aspect: 'square',
  },
  {
    id: 'asset-donation-standing',
    title: 'ป้ายตั้งพื้นประชาสัมพันธ์บริจาค (Standing)',
    subtitle: 'ร่วมสร้างโอกาสในการรักษา · e-Donation QR',
    category: 'donation',
    categoryLabel: 'สื่อระดมทุน',
    path: '/assets/aistudio/Promote_____________Standing_7142da68.png',
    aspect: 'portrait',
  },
  {
    id: 'asset-donation-a4',
    title: 'โปสเตอร์ประชาสัมพันธ์บริจาค (A4)',
    subtitle: 'ร่วมบุญ เพื่อโรงพยาบาลของเรา · ภาพทีมแพทย์และชุมชนแม่วาง',
    category: 'donation',
    categoryLabel: 'สื่อระดมทุน',
    path: '/assets/aistudio/Promote________A4_500fbd6f.png',
    aspect: 'portrait',
  },
  {
    id: 'asset-donor-template',
    title: 'เทมเพลตป้ายขอบคุณผู้บริจาค',
    subtitle: 'แบบฟอร์มป้ายขอขอบพระคุณผู้ร่วมสมทบทุนผ้าป่ามหากุศล',
    category: 'donation',
    categoryLabel: 'สื่อระดมทุน',
    path: OFFICIAL_DONATION_TEMPLATE,
    aspect: 'landscape',
  },
  {
    id: 'asset-qr-card',
    title: 'การ์ด QR Code ร่วมบริจาค (แนวตั้ง)',
    subtitle: 'ร่วมค้ำจุนอาคารแห่งศรัทธา · วันอาทิตย์ที่ 7 มีนาคม 2570',
    category: 'donation',
    categoryLabel: 'สื่อระดมทุน',
    path: '/assets/aistudio/3_4aaf5d0e.png',
    aspect: 'portrait',
  },
  {
    id: 'asset-concept-card',
    title: 'การ์ดเชิญร่วมงานผ้าป่ามหากุศล (แนวนอน)',
    subtitle: 'ร่วมค้ำจุนอาคารแห่งศรัทธา ให้เป็นที่พึ่งของคนแม่วาง',
    category: 'concept',
    categoryLabel: 'แนวคิดหลัก',
    path: '/assets/aistudio/Card_9a49e97f.png',
    aspect: 'landscape',
  },
  {
    id: 'asset-poster-opportunity',
    title: 'โปสเตอร์ “ร่วมสร้างโอกาสในการรักษา”',
    subtitle: 'สมทบทุนเสริมโครงสร้าง อาคารฉุกเฉิน พระครูบาบุญหลวง',
    category: 'poster',
    categoryLabel: 'โปสเตอร์',
    path: '/assets/aistudio/1_000299db.png',
    aspect: 'portrait',
  },
  {
    id: 'asset-poster-1',
    title: 'โปสเตอร์ประชาสัมพันธ์ แบบที่ 1',
    subtitle: 'ทีมแพทย์และพี่น้องชาวแม่วางใต้ต้นไม้หัวใจสีทอง',
    category: 'poster',
    categoryLabel: 'โปสเตอร์',
    path: '/assets/aistudio/Poster_1_f493fc13.png',
    featured: true,
    aspect: 'portrait',
  },
  {
    id: 'asset-poster-2',
    title: 'โปสเตอร์ประชาสัมพันธ์ แบบที่ 2',
    subtitle: 'ภาพวาดสีน้ำอาคารโรงพยาบาลแม่วาง โทนสีทองอบอุ่น',
    category: 'poster',
    categoryLabel: 'โปสเตอร์',
    path: '/assets/aistudio/Poster_2_eba34e7d.png',
    aspect: 'portrait',
  },
  {
    id: 'asset-logo-transparent',
    title: 'โลโก้ 36 ปี โรงพยาบาลแม่วาง (พื้นหลังโปร่งใส)',
    subtitle: 'Warm Modern Lanna 36 Logo PNG สำหรับงานออกแบบ',
    category: 'logo',
    categoryLabel: 'ตราสัญลักษณ์',
    path: OFFICIAL_LOGO_TRANSPARENT,
    aspect: 'square',
  },
  {
    id: 'asset-logo-white',
    title: 'โลโก้ 36 ปี โรงพยาบาลแม่วาง (พื้นขาว)',
    subtitle: 'Warm Modern Lanna 36 Logo สำหรับเอกสารทางการ',
    category: 'logo',
    categoryLabel: 'ตราสัญลักษณ์',
    path: OFFICIAL_LOGO_WHITE,
    aspect: 'square',
  },
];
