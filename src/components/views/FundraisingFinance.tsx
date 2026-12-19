import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Eye, Plus, ShieldCheck } from 'lucide-react';
import { useHub } from '../../context/HubContext';
import {
  OFFICIAL_ASSETS,
  OFFICIAL_DONATION_CHANNEL_WIDE,
  OFFICIAL_DONATION_TEMPLATE,
  type OfficialAssetItem,
} from '../../data/officialAssets';
import { ImageLightboxModal } from '../ImageLightboxModal';
import { formatTHB, formatThaiDate } from '../../services/progressEngine';
import type { FundraisingTransaction } from '../../types/mw36';

export const FundraisingFinance: React.FC = () => {
  const {
    state,
    metrics,
    permissions,
    addTransaction,
    updateTransactionStatus,
    updateProjectMeta,
  } = useHub();

  const [tab, setTab] = useState<'actuals' | 'drafts'>('actuals');
  const [showAddForm, setShowAddForm] = useState(false);
  const [lightboxAsset, setLightboxAsset] = useState<OfficialAssetItem | null>(null);

  const [txType, setTxType] = useState<FundraisingTransaction['type']>('income');
  const [txCategory, setTxCategory] = useState('เงินบริจาคทอดผ้าป่า');
  const [txDesc, setTxDesc] = useState('');
  const [txAmount, setTxAmount] = useState('');
  const [txDate, setTxDate] = useState(metrics.todayISO);
  const [txRef, setTxRef] = useState('');
  const [txDonor, setTxDonor] = useState('');
  const [txDocId, setTxDocId] = useState('');
  const [txNotes, setTxNotes] = useState('');

  const [internalTargetInput, setInternalTargetInput] = useState(
    state.project.internalFundraisingTargetTHB ? String(state.project.internalFundraisingTargetTHB) : ''
  );

  const handleAddTx = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(txAmount);
    if (!txDesc.trim() || !numeric || numeric <= 0) return;
    addTransaction({
      type: txType,
      category: txCategory.trim() || 'ทั่วไป',
      description: txDesc.trim(),
      amountTHB: numeric,
      date: txDate,
      reference: txRef.trim(),
      donorOrPayee: txDonor.trim() || 'ไม่ระบุชื่อ',
      verificationStatus: 'pending_verification',
      reconciled: false,
      visibility: 'restricted',
      workstreamId: txType === 'expense' ? 'WS06' : 'WS03',
      documentId: txDocId || null,
      notes: txNotes.trim(),
    });
    setTxDesc('');
    setTxAmount('');
    setTxRef('');
    setTxDonor('');
    setTxDocId('');
    setTxNotes('');
    setShowAddForm(false);
  };

  const draftExpensesSum = state.draftExpenseItems.reduce((s, item) => s + item.amountTHB, 0);

  const donationWideAsset = OFFICIAL_ASSETS.find((a) => a.id === 'asset-donation-wide') ?? null;
  const donorTemplateAsset = OFFICIAL_ASSETS.find((a) => a.id === 'asset-donor-template') ?? null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#4E2A0E]">การเงินและการรับบริจาค</h1>
          <p className="mt-1 text-sm text-[#7C5D3E]">
            ติดตามยอดบริจาคจริงแยกชัดเจนจากตัวเลขประมาณการในเอกสาร
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-2xl border border-[#EFE2C4] bg-white p-1 text-xs">
          <button
            onClick={() => setTab('actuals')}
            className={`rounded-xl px-4 py-2 font-semibold whitespace-nowrap ${
              tab === 'actuals' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
            }`}
          >
            ยอดจริง ({state.transactions.length})
          </button>
          <button
            onClick={() => setTab('drafts')}
            className={`rounded-xl px-4 py-2 font-semibold whitespace-nowrap ${
              tab === 'drafts' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
            }`}
          >
            ประมาณการในเอกสาร ({state.financialScenarios.length})
          </button>
        </div>
      </div>

      {/* Verified Actuals Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#EFE2C4] bg-white p-5">
          <div className="text-xs font-medium text-[#7C5D3E]">ยอดบริจาคจริง (ยืนยันแล้ว)</div>
          <div className="mt-2 font-display text-2xl font-bold text-[#15803D] tabular-nums">
            {formatTHB(metrics.verifiedIncomeTHB)}
          </div>
          <div className="mt-1 text-[11px] text-[#7C5D3E]">นับเฉพาะรายการที่ยืนยันยอดแล้ว</div>
        </div>

        <div className="rounded-2xl border border-[#EFE2C4] bg-white p-5">
          <div className="text-xs font-medium text-[#7C5D3E]">รายจ่ายจริง (ยืนยันแล้ว)</div>
          <div className="mt-2 font-display text-2xl font-bold text-[#DC2626] tabular-nums">
            {formatTHB(metrics.verifiedExpenseTHB)}
          </div>
          <div className="mt-1 text-[11px] text-[#7C5D3E]">ไม่รวมร่างงบจัดงาน</div>
        </div>

        <div className="rounded-2xl border border-[#EFE2C4] bg-white p-5">
          <div className="text-xs font-medium text-[#7C5D3E]">คงเหลือสุทธิ</div>
          <div className="mt-2 font-display text-2xl font-bold text-[#4E2A0E] tabular-nums">
            {formatTHB(metrics.verifiedNetTHB)}
          </div>
          <div className="mt-1 text-[11px] text-[#7C5D3E] tabular-nums">
            ยอดแสดงเจตนา: {formatTHB(metrics.pledgeTotalTHB)}
          </div>
        </div>

        <div className="rounded-2xl border border-[#E5C57B] bg-[#FFF9EB] p-5">
          <div className="text-xs font-semibold text-[#8C5214]">รายการรอตรวจสอบ</div>
          <div className="mt-2 font-display text-2xl font-bold text-[#B45309] tabular-nums">
            {metrics.pendingTransactionsCount} รายการ
          </div>
          <div className="mt-1 text-[11px] text-[#7C5D3E] tabular-nums">
            เป้าภายใน:{' '}
            {state.project.internalFundraisingTargetTHB
              ? formatTHB(state.project.internalFundraisingTargetTHB)
              : 'ยังไม่กำหนด'}
          </div>
        </div>
      </div>

      {/* Official Donation Media Preview Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <button
          type="button"
          onClick={() => setLightboxAsset(donationWideAsset)}
          className="group flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-[#EFE2C4] bg-white p-4 text-left hover:border-[#D49B27] transition-all"
        >
          <img
            src={OFFICIAL_DONATION_CHANNEL_WIDE}
            alt="ช่องทางร่วมบริจาค 36 ปี โรงพยาบาลแม่วาง"
            className="h-28 w-full sm:w-44 rounded-xl object-cover shrink-0 bg-[#FFF8E6]"
          />
          <div className="space-y-1 min-w-0">
            <div className="text-[11px] font-semibold text-[#A66A15]">ป้ายประชาสัมพันธ์ช่องทางบริจาค</div>
            <div className="font-display text-sm font-bold text-[#4E2A0E]">
              ธนาคารออมสิน สาขาแม่วาง · 020494442476
            </div>
            <div className="text-xs text-[#7C5D3E]">
              ชื่อบัญชี กองทุนครบรอบ 36 ปี โรงพยาบาลแม่วาง (คลิกขยายดูหรือดาวน์โหลด)
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C5214] pt-1">
              <Eye className="h-3.5 w-3.5" />
              เปิดดูป้ายเต็ม
            </span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setLightboxAsset(donorTemplateAsset)}
          className="group flex flex-col sm:flex-row items-center gap-4 rounded-2xl border border-[#EFE2C4] bg-white p-4 text-left hover:border-[#D49B27] transition-all"
        >
          <img
            src={OFFICIAL_DONATION_TEMPLATE}
            alt="แบบป้ายขอบคุณผู้บริจาค"
            className="h-28 w-full sm:w-44 rounded-xl object-cover shrink-0 bg-[#FFF8E6]"
          />
          <div className="space-y-1 min-w-0">
            <div className="text-[11px] font-semibold text-[#A66A15]">แบบฟอร์มงานผ้าป่า</div>
            <div className="font-display text-sm font-bold text-[#4E2A0E]">
              เทมเพลตป้ายขอขอบพระคุณผู้บริจาค
            </div>
            <div className="text-xs text-[#7C5D3E]">
              สำหรับพิมพ์ชื่อผู้มีจิตศรัทธาและยอดสมทบทุนในวันงาน 7 มีนาคม 2570
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#8C5214] pt-1">
              <Eye className="h-3.5 w-3.5" />
              เปิดดูเทมเพลต
            </span>
          </div>
        </button>
      </div>

      {/* TAB 1: ACTUAL TRANSACTIONS */}
      {tab === 'actuals' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-[#7C5D3E]">
              หมายเหตุ: บันทึกเฉพาะรายการที่มีหลักฐานจริง และไม่นำยอดโครงการ 35 ปีเดิมมารวม
            </div>
            {permissions.canManageFinance && (
              <button
                onClick={() => setShowAddForm(!showAddForm)}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#8C5214] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6E3E0D] whitespace-nowrap shrink-0"
              >
                <Plus className="h-4 w-4 text-[#FDE68A]" />
                บันทึกรายการรับ–จ่ายใหม่
              </button>
            )}
          </div>

          {showAddForm && permissions.canManageFinance && (
            <form onSubmit={handleAddTx} className="rounded-2xl border border-[#EFE2C4] bg-white p-5 space-y-4 text-xs">
              <h3 className="font-display text-sm font-bold text-[#4E2A0E]">เพิ่มรายการรับ–จ่าย (สถานะเริ่มต้น: รอตรวจสอบ)</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div>
                  <label className="block text-[#7C5D3E] font-medium mb-1">ประเภท *</label>
                  <select
                    value={txType}
                    onChange={(e) => setTxType(e.target.value as FundraisingTransaction['type'])}
                    className="w-full rounded-xl border border-[#E5D3AD] bg-white px-3 py-2"
                  >
                    <option value="income">รายรับบริจาคจริง</option>
                    <option value="expense">รายจ่ายจริง</option>
                    <option value="pledge">แสดงเจตนาสมทบ (ยังไม่รับเงิน)</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[#7C5D3E] font-medium mb-1">จำนวนเงิน (บาท) *</label>
                  <input
                    required
                    type="number"
                    min="1"
                    step="0.01"
                    placeholder="0.00"
                    value={txAmount}
                    onChange={(e) => setTxAmount(e.target.value)}
                    className="w-full rounded-xl border border-[#E5D3AD] px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[#7C5D3E] font-medium mb-1">วันที่ *</label>
                  <input
                    required
                    type="date"
                    value={txDate}
                    onChange={(e) => setTxDate(e.target.value)}
                    className="w-full rounded-xl border border-[#E5D3AD] px-3 py-2 tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[#7C5D3E] font-medium mb-1">หมวดหมู่</label>
                  <input
                    type="text"
                    value={txCategory}
                    onChange={(e) => setTxCategory(e.target.value)}
                    className="w-full rounded-xl border border-[#E5D3AD] px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[#7C5D3E] font-medium mb-1">รายละเอียด *</label>
                  <input
                    required
                    type="text"
                    placeholder="ระบุรายละเอียด..."
                    value={txDesc}
                    onChange={(e) => setTxDesc(e.target.value)}
                    className="w-full rounded-xl border border-[#E5D3AD] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[#7C5D3E] font-medium mb-1">ชื่อผู้บริจาค / ผู้รับเงิน</label>
                  <input
                    type="text"
                    placeholder="ข้อมูลภายใน"
                    value={txDonor}
                    onChange={(e) => setTxDonor(e.target.value)}
                    className="w-full rounded-xl border border-[#E5D3AD] px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block text-[#7C5D3E] font-medium mb-1">เลขใบเสร็จ / สลิป</label>
                  <input
                    type="text"
                    placeholder="เช่น RCP-001"
                    value={txRef}
                    onChange={(e) => setTxRef(e.target.value)}
                    className="w-full rounded-xl border border-[#E5D3AD] px-3 py-2"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-[#7C5D3E] font-medium mb-1">แนบหลักฐานจากคลังเอกสาร</label>
                  <select
                    value={txDocId}
                    onChange={(e) => setTxDocId(e.target.value)}
                    className="w-full rounded-xl border border-[#E5D3AD] bg-white px-3 py-2"
                  >
                    <option value="">ยังไม่แนบหลักฐาน</option>
                    {state.documents
                      .filter((d) => !d.archivedAt)
                      .map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.title}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="sm:col-span-2 flex items-end justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddForm(false)}
                    className="rounded-xl border border-[#E5D3AD] px-4 py-2 text-[#7C5D3E]"
                  >
                    ยกเลิก
                  </button>
                  <button type="submit" className="rounded-xl bg-[#8C5214] px-5 py-2 font-semibold text-white">
                    บันทึกรายการ
                  </button>
                </div>
              </div>
            </form>
          )}

          <div className="overflow-x-auto rounded-2xl border border-[#EFE2C4] bg-white">
            <table className="w-full min-w-[760px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE2C4] bg-[#FFF9EB] text-[#7C5D3E]">
                  <th className="px-4 py-3 font-semibold">วันที่</th>
                  <th className="px-3 py-3 font-semibold">ประเภท</th>
                  <th className="px-3 py-3 font-semibold">รายละเอียด</th>
                  <th className="px-3 py-3 font-semibold text-right">จำนวนเงิน</th>
                  <th className="px-3 py-3 font-semibold">สถานะ</th>
                  <th className="px-4 py-3 font-semibold text-right">การยืนยัน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4E9CE]">
                {state.transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#7C5D3E]">
                      ยังไม่มีรายการรับ–จ่ายจริงที่บันทึกไว้ (ระบบไม่สร้างตัวเลขสมมติ)
                    </td>
                  </tr>
                ) : (
                  state.transactions.map((tx) => (
                    <tr key={tx.id} className="hover:bg-[#FFFBF0]">
                      <td className="px-4 py-3 tabular-nums whitespace-nowrap text-[#7C5D3E]">
                        {formatThaiDate(tx.date)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`font-semibold ${
                            tx.type === 'income'
                              ? 'text-[#15803D]'
                              : tx.type === 'expense'
                              ? 'text-[#DC2626]'
                              : 'text-[#0369A1]'
                          }`}
                        >
                          {tx.type === 'income' ? 'รายรับจริง' : tx.type === 'expense' ? 'รายจ่ายจริง' : 'แสดงเจตนา'}
                        </span>
                      </td>
                      <td className="px-3 py-3">
                        <div className="font-semibold text-[#3B2313]">{tx.description}</div>
                        <div className="text-[11px] text-[#7C5D3E]">
                          {tx.donorOrPayee} {tx.reference ? `· ${tx.reference}` : ''}
                        </div>
                      </td>
                      <td
                        className={`px-3 py-3 text-right tabular-nums font-bold whitespace-nowrap ${
                          tx.type === 'income'
                            ? 'text-[#15803D]'
                            : tx.type === 'expense'
                            ? 'text-[#DC2626]'
                            : 'text-[#0369A1]'
                        }`}
                      >
                        {tx.type === 'expense' ? '-' : '+'}
                        {formatTHB(tx.amountTHB, true)}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={
                            tx.verificationStatus === 'approved' || tx.verificationStatus === 'verified'
                              ? 'text-[#15803D] font-semibold'
                              : 'text-[#B45309] font-semibold'
                          }
                        >
                          {tx.verificationStatus === 'approved' || tx.verificationStatus === 'verified'
                            ? 'ยืนยันแล้ว'
                            : 'รอตรวจสอบ'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        {permissions.canApproveFinance && tx.verificationStatus === 'pending_verification' && (
                          <button
                            onClick={() => updateTransactionStatus(tx.id, 'approved', true)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#8C5214] px-3 py-1.5 text-white font-semibold hover:bg-[#6E3E0D]"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            ยืนยันยอด
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {permissions.canApproveFinance && (
            <div className="rounded-2xl border border-[#EFE2C4] bg-white p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
              <div>
                <h3 className="font-display text-sm font-bold text-[#4E2A0E] flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-[#B87414]" />
                  เป้าหมายระดมทุนภายใน (สำหรับผู้บริหาร)
                </h3>
                <p className="text-[#7C5D3E] mt-0.5">
                  ใช้ติดตามภายในโรงพยาบาลเท่านั้น ไม่นำไปแสดงในสื่อสาธารณะ
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <input
                  type="number"
                  min="0"
                  placeholder="ระบุบาท..."
                  value={internalTargetInput}
                  onChange={(e) => setInternalTargetInput(e.target.value)}
                  className="w-40 rounded-xl border border-[#E5D3AD] px-3 py-2 tabular-nums focus:border-[#C88A1E] focus:outline-none"
                />
                <button
                  onClick={() =>
                    updateProjectMeta({
                      internalFundraisingTargetTHB: internalTargetInput ? Number(internalTargetInput) : null,
                    })
                  }
                  className="rounded-xl bg-[#8C5214] px-4 py-2 font-semibold text-white hover:bg-[#6E3E0D] whitespace-nowrap"
                >
                  บันทึก
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DRAFTS & ESTIMATES */}
      {tab === 'drafts' && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-[#E5C57B] bg-[#FFF8E6] px-5 py-3.5 text-xs text-[#6E3E0D] flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-[#B45309] shrink-0 mt-0.5" />
            <div>
              ตัวเลขหน้านี้เป็น <strong>ประมาณการจากเอกสารร่าง</strong> ไม่ใช่ยอดรับจริงและไม่ใช่งบที่อนุมัติแล้ว
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#EFE2C4] bg-white">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE2C4] bg-[#FFF9EB] text-[#7C5D3E]">
                  <th className="px-4 py-3 font-semibold">รายการประมาณการ</th>
                  <th className="px-3 py-3 font-semibold text-right">จำนวนเงิน (บาท)</th>
                  <th className="px-4 py-3 font-semibold">สถานะข้อมูล</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4E9CE]">
                {state.financialScenarios.map((sc) => (
                  <tr key={sc.id} className="hover:bg-[#FFFBF0]">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-[#3B2313]">{sc.label}</div>
                      {sc.note && <div className="mt-0.5 text-[11px] text-[#B45309]">{sc.note}</div>}
                    </td>
                    <td className="px-3 py-3 text-right tabular-nums font-bold text-[#4E2A0E] whitespace-nowrap">
                      {sc.minTHB === sc.maxTHB
                        ? formatTHB(sc.minTHB, sc.minTHB % 1 !== 0)
                        : `${sc.minTHB.toLocaleString('th-TH')} – ${sc.maxTHB.toLocaleString('th-TH')} บาท`}
                    </td>
                    <td className="px-4 py-3 text-[#7C5D3E]">
                      {sc.visibility === 'restricted' ? 'ใช้ภายในเท่านั้น' : 'ร่างเอกสาร'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl border border-[#EFE2C4] bg-white overflow-hidden">
            <div className="flex items-center justify-between border-b border-[#EFE2C4] bg-[#FFF9EB] px-5 py-3 text-xs">
              <span className="font-bold text-[#4E2A0E]">ร่างค่าใช้จ่ายจัดกิจกรรม (อ้างอิงร่าง 8 ธ.ค. 2569)</span>
              <span className="font-bold tabular-nums text-[#8C5214]">รวมตามร่าง {formatTHB(draftExpensesSum)}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:gap-px bg-[#EFE2C4]">
              {state.draftExpenseItems.map((item) => (
                <div key={item.label} className="bg-white px-4 py-3 text-xs flex items-center justify-between">
                  <span className="text-[#3B2313]">{item.label}</span>
                  <span className="font-semibold tabular-nums text-[#7C5D3E]">{formatTHB(item.amountTHB)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <ImageLightboxModal asset={lightboxAsset} onClose={() => setLightboxAsset(null)} />
    </div>
  );
};
