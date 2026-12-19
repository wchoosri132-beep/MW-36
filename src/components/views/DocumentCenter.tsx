import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Archive,
  Download,
  ExternalLink,
  Eye,
  FileText,
  FolderSearch,
  Image as ImageIcon,
  Link2,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { useHub } from '../../context/HubContext';
import { OFFICIAL_ASSETS, type OfficialAssetItem } from '../../data/officialAssets';
import { loadFolderDocumentIndexCsv } from '../../data/seedData';
import { ImageLightboxModal } from '../ImageLightboxModal';
import { formatFileSize, formatThaiDateTime } from '../../services/progressEngine';
import type { DocumentRecord, FolderIndexItem, VisibilityLevel } from '../../types/mw36';

export const DocumentCenter: React.FC = () => {
  const {
    state,
    permissions,
    uploadDocumentFiles,
    addExternalDocumentLink,
    archiveDocument,
    linkDocument,
    unlinkDocument,
    getDocumentBlobUrl,
    notify,
  } = useHub();

  // Default to Official Media Gallery so users immediately see the gorgeous 15 official project assets!
  const [tab, setTab] = useState<'official_media' | 'hub_docs' | 'folder_index'>('official_media');
  const [mediaCategory, setMediaCategory] = useState<string>('all');
  const [lightboxAsset, setLightboxAsset] = useState<OfficialAssetItem | null>(null);

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Upload form state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadCategory, setUploadCategory] = useState(state.documentCategories[0]?.id ?? 'doccat-admin');
  const [uploadVisibility, setUploadVisibility] = useState<VisibilityLevel>('internal');
  const [uploadVersion, setUploadVersion] = useState('');
  const [uploadNotes, setUploadNotes] = useState('');
  const [uploadLinkTaskId, setUploadLinkTaskId] = useState('');
  const [isUploading, setIsUploading] = useState(false);

  // External link modal
  const [showLinkModal, setShowLinkModal] = useState(false);
  const [extTitle, setExtTitle] = useState('');
  const [extUrl, setExtUrl] = useState('');
  const [extCategory, setExtCategory] = useState(state.documentCategories[0]?.id ?? 'doccat-admin');
  const [extVisibility, setExtVisibility] = useState<VisibilityLevel>('internal');
  const [extNotes, setExtNotes] = useState('');

  // Preview modal for uploaded blobs
  const [previewDoc, setPreviewDoc] = useState<{ doc: DocumentRecord; url: string } | null>(null);

  // Link to task popover
  const [linkingDocId, setLinkingDocId] = useState<string | null>(null);
  const [targetTaskId, setTargetTaskId] = useState('');

  // 185 Folder Index CSV
  const [folderIndex, setFolderIndex] = useState<FolderIndexItem[]>([]);
  const [indexFormatFilter, setIndexFormatFilter] = useState('all');
  const [indexSearch, setIndexSearch] = useState('');

  useEffect(() => {
    loadFolderDocumentIndexCsv().then(setFolderIndex);
  }, []);

  const filteredOfficialAssets = useMemo(() => {
    if (mediaCategory === 'all') return OFFICIAL_ASSETS;
    return OFFICIAL_ASSETS.filter((a) => a.category === mediaCategory);
  }, [mediaCategory]);

  const activeDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.documents.filter((d) => {
      if (d.archivedAt) return false;
      if (categoryFilter !== 'all' && d.categoryId !== categoryFilter) return false;
      if (q) {
        return (
          d.title.toLowerCase().includes(q) ||
          d.originalName.toLowerCase().includes(q) ||
          d.notes.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [categoryFilter, search, state.documents]);

  const filteredFolderIndex = useMemo(() => {
    const q = indexSearch.trim().toLowerCase();
    return folderIndex.filter((item) => {
      if (indexFormatFilter !== 'all' && item.format.toLowerCase() !== indexFormatFilter) return false;
      if (q) {
        return (
          item.name.toLowerCase().includes(q) ||
          item.libraryFileId.toLowerCase().includes(q) ||
          item.reviewStatus.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [folderIndex, indexFormatFilter, indexSearch]);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setIsUploading(true);
    try {
      await uploadDocumentFiles(Array.from(fileList), {
        categoryId: uploadCategory,
        visibility: uploadVisibility,
        version: uploadVersion,
        notes: uploadNotes,
        linkedEntity: uploadLinkTaskId ? { entityType: 'task', entityId: uploadLinkTaskId } : undefined,
      });
      setUploadVersion('');
      setUploadNotes('');
      setUploadLinkTaskId('');
      if (fileInputRef.current) fileInputRef.current.value = '';
    } finally {
      setIsUploading(false);
    }
  };

  const handlePreview = async (doc: DocumentRecord) => {
    if (doc.storageProvider === 'indexeddb_blob' && doc.storageKey) {
      const url = await getDocumentBlobUrl(doc.storageKey);
      if (!url) {
        notify('ไม่พบไฟล์ในเครื่องนี้', 'error');
        return;
      }
      setPreviewDoc({ doc, url });
    } else if (doc.externalUrl) {
      notify('กรุณากดปุ่มเปิดลิงก์เพื่อดูเอกสารภายนอก', 'info');
    } else {
      notify('รายการนี้อยู่ในดัชนีอ้างอิง สามารถอัปโหลดไฟล์จริงเพิ่มได้', 'info');
    }
  };

  const handleDownload = async (doc: DocumentRecord) => {
    if (doc.storageProvider === 'indexeddb_blob' && doc.storageKey) {
      const url = await getDocumentBlobUrl(doc.storageKey);
      if (!url) {
        notify('ไม่พบไฟล์ในเครื่องนี้', 'error');
        return;
      }
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.originalName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  const handleAddExternal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!extTitle.trim() || !extUrl.trim()) return;
    addExternalDocumentLink({
      title: extTitle,
      categoryId: extCategory,
      externalUrl: extUrl,
      visibility: extVisibility,
      version: 'ลิงก์ภายนอก',
      notes: extNotes,
    });
    setExtTitle('');
    setExtUrl('');
    setExtNotes('');
    setShowLinkModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#4E2A0E]">สื่อและเอกสารโครงการ</h1>
          <p className="mt-1 text-sm text-[#7C5D3E]">
            รวมภาพโปสเตอร์ โลโก้ ข้อมูลอาคาร ไฟล์อัปโหลด และดัชนีเอกสารทั้งหมดไว้ในที่เดียว
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-[#EFE2C4] bg-white p-1 text-xs">
          <button
            onClick={() => setTab('official_media')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold whitespace-nowrap ${
              tab === 'official_media' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            สื่อและภาพโครงการ ({OFFICIAL_ASSETS.length})
          </button>
          <button
            onClick={() => setTab('hub_docs')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold whitespace-nowrap ${
              tab === 'hub_docs' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            เอกสารและอัปโหลด ({activeDocs.length})
          </button>
          <button
            onClick={() => setTab('folder_index')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 font-semibold whitespace-nowrap ${
              tab === 'folder_index' ? 'bg-[#8C5214] text-white' : 'text-[#7C5D3E] hover:text-[#4E2A0E]'
            }`}
          >
            <FolderSearch className="h-3.5 w-3.5" />
            ดัชนีไฟล์ทั้งหมด ({folderIndex.length})
          </button>
        </div>
      </div>

      {/* TAB 1: OFFICIAL VISUAL MEDIA GALLERY (15 ATTACHED ASSETS) */}
      {tab === 'official_media' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {[
              { id: 'all', label: `ทั้งหมด (${OFFICIAL_ASSETS.length})` },
              { id: 'concept', label: 'แนวคิดหลัก' },
              { id: 'donation', label: 'สื่อระดมทุน / QR' },
              { id: 'engineering', label: 'วิศวกรรมอาคาร' },
              { id: 'poster', label: 'โปสเตอร์ประชาสัมพันธ์' },
              { id: 'logo', label: 'ตราสัญลักษณ์ 36 ปี' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setMediaCategory(cat.id)}
                className={`rounded-xl border px-3.5 py-1.5 font-semibold transition-colors whitespace-nowrap ${
                  mediaCategory === cat.id
                    ? 'border-[#8C5214] bg-[#8C5214] text-white'
                    : 'border-[#EFE2C4] bg-white text-[#4E2A0E] hover:border-[#D49B27]'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredOfficialAssets.map((asset) => (
              <div
                key={asset.id}
                className="group flex flex-col overflow-hidden rounded-2xl border border-[#EFE2C4] bg-white hover:border-[#D49B27] transition-all"
              >
                <button
                  type="button"
                  onClick={() => setLightboxAsset(asset)}
                  className="aspect-[4/3] w-full overflow-hidden bg-[#FDF5E1] flex items-center justify-center p-2"
                >
                  <img
                    src={asset.path}
                    alt={asset.title}
                    className={`h-full w-full rounded-lg transition-transform duration-300 group-hover:scale-[1.03] ${
                      asset.category === 'logo' ? 'object-contain p-4' : 'object-cover object-top'
                    }`}
                  />
                </button>
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-[11px] font-semibold text-[#A66A15]">{asset.categoryLabel}</div>
                    <h3 className="mt-0.5 font-display text-sm font-bold text-[#4E2A0E] leading-snug">
                      {asset.title}
                    </h3>
                    <p className="mt-1 text-xs text-[#7C5D3E] leading-relaxed">{asset.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-[#F4E9CE]">
                    <button
                      type="button"
                      onClick={() => setLightboxAsset(asset)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#FFF6DD] px-3 py-2 text-xs font-semibold text-[#8C5214] hover:bg-[#FDE9B2]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      ดูภาพใหญ่
                    </button>
                    <a
                      href={asset.path}
                      download
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#E5D3AD] px-3 py-2 text-xs font-semibold text-[#4E2A0E] hover:bg-[#FFFBF0]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      โหลด
                    </a>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: HUB DOCUMENTS & UPLOAD */}
      {tab === 'hub_docs' && (
        <div className="space-y-5">
          {permissions.canUploadDocuments && (
            <div className="rounded-2xl border border-[#EFE2C4] bg-white p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-display text-base font-bold text-[#4E2A0E] flex items-center gap-2">
                    <Upload className="h-4 w-4 text-[#B87414]" />
                    อัปโหลดเอกสารใหม่
                  </h2>
                  <p className="text-xs text-[#7C5D3E]">
                    รองรับไฟล์ PDF, Word, Excel, PowerPoint และรูปภาพ (เก็บไว้ในเครื่องนี้อัตโนมัติ)
                  </p>
                </div>
                <button
                  onClick={() => setShowLinkModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5D3AD] px-3.5 py-2 text-xs font-semibold text-[#4E2A0E] hover:bg-[#FFF6DD] whitespace-nowrap"
                >
                  <Link2 className="h-3.5 w-3.5 text-[#9A5B13]" />
                  แนบลิงก์ Google Drive / Canva
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <select
                  value={uploadCategory}
                  onChange={(e) => setUploadCategory(e.target.value)}
                  className="rounded-xl border border-[#E5D3AD] bg-[#FFFDF7] px-3 py-2 text-[#4E2A0E]"
                >
                  {state.documentCategories.filter((c) => c.active).map((c) => (
                    <option key={c.id} value={c.id}>
                      หมวด: {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={uploadVisibility}
                  onChange={(e) => setUploadVisibility(e.target.value as VisibilityLevel)}
                  className="rounded-xl border border-[#E5D3AD] bg-[#FFFDF7] px-3 py-2 text-[#4E2A0E]"
                >
                  <option value="internal">ใช้ภายในโครงการ</option>
                  <option value="restricted">จำกัดเฉพาะผู้บริหาร/การเงิน</option>
                  <option value="approved_public">พร้อมเผยแพร่สาธารณะ</option>
                </select>
                <select
                  value={uploadLinkTaskId}
                  onChange={(e) => setUploadLinkTaskId(e.target.value)}
                  className="rounded-xl border border-[#E5D3AD] bg-[#FFFDF7] px-3 py-2 text-[#4E2A0E]"
                >
                  <option value="">เชื่อมกับงาน (ไม่บังคับ)...</option>
                  {state.tasks
                    .filter((t) => !t.archivedAt)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                </select>
              </div>

              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  handleFilesSelected(e.dataTransfer.files);
                }}
                className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-dashed border-[#D49B27] bg-[#FFF9EB] px-5 py-4"
              >
                <div className="text-xs text-[#7C5D3E]">
                  ลากไฟล์มาวางตรงนี้ หรือกดปุ่มด้านขวาเพื่อเลือกไฟล์จากเครื่อง
                </div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.png,.jpg,.jpeg,.webp,.mp4,.webm,.csv,.md,.txt"
                  onChange={(e) => handleFilesSelected(e.target.files)}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-xl bg-[#8C5214] px-5 py-2 text-xs font-semibold text-white hover:bg-[#6E3E0D] disabled:opacity-50 whitespace-nowrap"
                >
                  {isUploading ? 'กำลังบันทึก...' : 'เลือกไฟล์อัปโหลด'}
                </button>
              </div>
            </div>
          )}

          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A7B56]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="ค้นหาชื่อเอกสาร..."
                className="w-full rounded-xl border border-[#E5D3AD] bg-white pl-10 pr-3 py-2 text-xs focus:border-[#C88A1E] focus:outline-none"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-[#E5D3AD] bg-white px-3 py-2 text-xs text-[#4E2A0E]"
            >
              <option value="all">ทุกหมวดเอกสาร</option>
              {state.documentCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Document Cards List */}
          <div className="divide-y divide-[#F4E9CE] rounded-2xl border border-[#EFE2C4] bg-white overflow-hidden">
            {activeDocs.length === 0 ? (
              <div className="px-6 py-10 text-center text-sm text-[#7C5D3E]">ไม่พบเอกสารที่ค้นหา</div>
            ) : (
              activeDocs.map((doc) => {
                const cat = state.documentCategories.find((c) => c.id === doc.categoryId);
                const links = state.documentLinks.filter((l) => l.documentId === doc.id);
                return (
                  <div key={doc.id} className="p-4 sm:p-5 space-y-2.5 hover:bg-[#FFFBF0]/60 transition-colors">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#7C5D3E]">
                          <span className="font-semibold text-[#9A5B13]">{cat?.name ?? 'ทั่วไป'}</span>
                          <span>·</span>
                          <span>{doc.version}</span>
                          <span>·</span>
                          <span className="tabular-nums">{formatFileSize(doc.size)}</span>
                        </div>

                        <h3 className="text-sm font-bold text-[#4E2A0E]">{doc.title}</h3>
                        <div className="text-xs text-[#7C5D3E] break-all">
                          {doc.originalName} · โดย {doc.uploadedBy} · {formatThaiDateTime(doc.uploadedAt)}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
                        {doc.storageProvider === 'indexeddb_blob' && (
                          <>
                            <button
                              onClick={() => handlePreview(doc)}
                              className="inline-flex items-center gap-1 rounded-xl border border-[#E5D3AD] px-3 py-1.5 font-semibold text-[#4E2A0E] hover:bg-[#FFF6DD]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              เปิดดู
                            </button>
                            <button
                              onClick={() => handleDownload(doc)}
                              className="inline-flex items-center gap-1 rounded-xl border border-[#E5D3AD] px-3 py-1.5 font-semibold text-[#8C5214] hover:bg-[#FFF6DD]"
                            >
                              <Download className="h-3.5 w-3.5" />
                              ดาวน์โหลด
                            </button>
                          </>
                        )}
                        {doc.externalUrl && (
                          <a
                            href={doc.externalUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-xl border border-[#E5D3AD] px-3 py-1.5 font-semibold text-[#8C5214] hover:bg-[#FFF6DD]"
                          >
                            เปิดลิงก์
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                        {permissions.canEditTasks && (
                          <>
                            <button
                              onClick={() => setLinkingDocId(linkingDocId === doc.id ? null : doc.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-[#EFE2C4] px-3 py-1.5 text-[#4E2A0E] hover:bg-[#FFF6DD]"
                            >
                              <Link2 className="h-3.5 w-3.5" />
                              เชื่อมงาน ({links.length})
                            </button>
                            <button
                              onClick={() => archiveDocument(doc.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-[#EFE2C4] px-3 py-1.5 text-[#B45309] hover:bg-[#FFF6DD]"
                            >
                              <Archive className="h-3.5 w-3.5" />
                              เก็บ
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    {links.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#7C5D3E]">
                        <span>เชื่อมกับงาน:</span>
                        {links.map((lnk) => (
                          <span key={lnk.id} className="inline-flex items-center gap-1 font-medium text-[#8C5214]">
                            {lnk.entityId}
                            {permissions.canEditTasks && (
                              <button
                                onClick={() => unlinkDocument(lnk.id)}
                                className="text-[#DC2626] hover:underline ml-0.5"
                                title="ยกเลิกการเชื่อมโยง"
                              >
                                ×
                              </button>
                            )}
                          </span>
                        ))}
                      </div>
                    )}

                    {linkingDocId === doc.id && (
                      <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#FFF9EB] border border-[#EFE2C4] p-3 text-xs">
                        <select
                          value={targetTaskId}
                          onChange={(e) => setTargetTaskId(e.target.value)}
                          className="flex-1 rounded-xl border border-[#E5D3AD] bg-white px-3 py-1.5"
                        >
                          <option value="">เลือกงานที่ต้องการเชื่อมเอกสารนี้...</option>
                          {state.tasks
                            .filter((t) => !t.archivedAt)
                            .map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.title}
                              </option>
                            ))}
                        </select>
                        <button
                          disabled={!targetTaskId}
                          onClick={() => {
                            if (!targetTaskId) return;
                            linkDocument(doc.id, 'task', targetTaskId);
                            setTargetTaskId('');
                            setLinkingDocId(null);
                          }}
                          className="rounded-xl bg-[#8C5214] px-4 py-1.5 font-semibold text-white disabled:opacity-40"
                        >
                          เชื่อมโยง
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: 185 FOLDER DOCUMENT INDEX */}
      {tab === 'folder_index' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 text-xs">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9A7B56]" />
              <input
                type="text"
                value={indexSearch}
                onChange={(e) => setIndexSearch(e.target.value)}
                placeholder="ค้นหาชื่อไฟล์ในดัชนี 185 รายการ เช่น โปโล, โลโก้, ผ้าป่า, BOQ..."
                className="w-full rounded-xl border border-[#E5D3AD] bg-white pl-10 pr-3 py-2 focus:border-[#C88A1E] focus:outline-none"
              />
            </div>
            <select
              value={indexFormatFilter}
              onChange={(e) => setIndexFormatFilter(e.target.value)}
              className="rounded-xl border border-[#E5D3AD] bg-white px-3 py-2 text-[#4E2A0E]"
            >
              <option value="all">ทุกประเภทไฟล์ ({folderIndex.length})</option>
              <option value="pdf">PDF</option>
              <option value="docx">DOCX</option>
              <option value="png">PNG</option>
              <option value="webp">WEBP</option>
              <option value="jpg">JPG</option>
              <option value="jpeg">JPEG</option>
            </select>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-[#EFE2C4] bg-white max-h-[60vh]">
            <table className="w-full min-w-[700px] border-collapse text-left text-xs">
              <thead className="sticky top-0 bg-[#FFF9EB] border-b border-[#EFE2C4] text-[#7C5D3E]">
                <tr>
                  <th className="px-4 py-3 font-semibold">#</th>
                  <th className="px-3 py-3 font-semibold">ชื่อไฟล์ในโฟลเดอร์โครงการ</th>
                  <th className="px-3 py-3 font-semibold">ชนิด</th>
                  <th className="px-3 py-3 font-semibold text-right">ขนาด</th>
                  <th className="px-4 py-3 font-semibold">หมายเหตุตรวจทาน</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F4E9CE]">
                {filteredFolderIndex.map((item) => (
                  <tr key={item.libraryFileId + item.index} className="hover:bg-[#FFFBF0]">
                    <td className="px-4 py-2.5 text-[#7C5D3E] tabular-nums">{item.index}</td>
                    <td className="px-3 py-2.5 font-medium text-[#3B2313]">{item.name}</td>
                    <td className="px-3 py-2.5 font-mono uppercase text-[#9A5B13]">{item.format}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums text-[#7C5D3E]">
                      {formatFileSize(item.sizeBytes)}
                    </td>
                    <td className="px-4 py-2.5 text-[#7C5D3E]">{item.reviewStatus}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* External Link Modal */}
      {showLinkModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1A0B]/45 backdrop-blur-xs p-4">
          <form onSubmit={handleAddExternal} className="w-full max-w-lg rounded-2xl border border-[#EFE2C4] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFE2C4] bg-[#FFF9EB] px-6 py-4 rounded-t-2xl">
              <h2 className="font-display text-base font-bold text-[#4E2A0E]">แนบลิงก์ Google Drive / Canva</h2>
              <button type="button" onClick={() => setShowLinkModal(false)} className="p-1 text-[#7C5D3E]">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-3 text-xs">
              <input
                required
                type="text"
                placeholder="ชื่อเอกสาร *"
                value={extTitle}
                onChange={(e) => setExtTitle(e.target.value)}
                className="w-full rounded-xl border border-[#E5D3AD] px-3.5 py-2.5"
              />
              <input
                required
                type="url"
                placeholder="วางลิงก์ https://... *"
                value={extUrl}
                onChange={(e) => setExtUrl(e.target.value)}
                className="w-full rounded-xl border border-[#E5D3AD] px-3.5 py-2.5"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={extCategory}
                  onChange={(e) => setExtCategory(e.target.value)}
                  className="rounded-xl border border-[#E5D3AD] bg-white px-3 py-2"
                >
                  {state.documentCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <select
                  value={extVisibility}
                  onChange={(e) => setExtVisibility(e.target.value as VisibilityLevel)}
                  className="rounded-xl border border-[#E5D3AD] bg-white px-3 py-2"
                >
                  <option value="internal">ใช้ภายในโครงการ</option>
                  <option value="restricted">จำกัดเฉพาะผู้บริหาร</option>
                  <option value="approved_public">เผยแพร่สาธารณะได้</option>
                </select>
              </div>
              <textarea
                rows={2}
                placeholder="หมายเหตุเพิ่มเติม (ถ้ามี)"
                value={extNotes}
                onChange={(e) => setExtNotes(e.target.value)}
                className="w-full rounded-xl border border-[#E5D3AD] px-3.5 py-2"
              />
            </div>
            <div className="flex justify-end gap-2 border-t border-[#EFE2C4] bg-[#FFF9EB] px-6 py-3.5 rounded-b-2xl">
              <button
                type="button"
                onClick={() => setShowLinkModal(false)}
                className="rounded-xl border border-[#E5D3AD] bg-white px-4 py-2 text-xs text-[#7C5D3E]"
              >
                ยกเลิก
              </button>
              <button type="submit" className="rounded-xl bg-[#8C5214] px-5 py-2 text-xs font-semibold text-white">
                บันทึกลิงก์
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Inline File Preview Modal */}
      {previewDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#2C1A0B]/60 p-4">
          <div className="flex max-h-[90vh] w-full max-w-4xl flex-col rounded-2xl border border-[#EFE2C4] bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-[#EFE2C4] bg-[#FFF9EB] px-6 py-3.5 rounded-t-2xl">
              <div>
                <h3 className="text-sm font-bold text-[#4E2A0E]">{previewDoc.doc.title}</h3>
                <div className="text-xs text-[#7C5D3E]">{previewDoc.doc.originalName}</div>
              </div>
              <button
                onClick={() => {
                  URL.revokeObjectURL(previewDoc.url);
                  setPreviewDoc(null);
                }}
                className="rounded-lg p-1.5 text-[#7C5D3E] hover:bg-[#F3E2BA]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-[#FAF3E0]">
              {previewDoc.doc.mime.startsWith('image/') ? (
                <img
                  src={previewDoc.url}
                  alt={previewDoc.doc.title}
                  className="max-h-[70vh] rounded-xl object-contain"
                />
              ) : previewDoc.doc.mime === 'application/pdf' ? (
                <iframe
                  src={previewDoc.url}
                  title={previewDoc.doc.title}
                  className="h-[70vh] w-full rounded-xl border border-[#EFE2C4] bg-white"
                />
              ) : (
                <div className="text-center space-y-3 py-10">
                  <p className="text-sm text-[#4E2A0E]">ไม่สามารถแสดงตัวอย่างไฟล์ประเภทนี้บนหน้าเว็บได้</p>
                  <button
                    onClick={() => handleDownload(previewDoc.doc)}
                    className="rounded-xl bg-[#8C5214] px-4 py-2 text-xs font-semibold text-white"
                  >
                    ดาวน์โหลดไฟล์เพื่อเปิดดู
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <ImageLightboxModal asset={lightboxAsset} onClose={() => setLightboxAsset(null)} />
    </div>
  );
};
