"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import { useUser } from "@clerk/nextjs";
import { Crown, FileText, Trash2, ChevronDown, AlertTriangle, Clock, ExternalLink, Send, Copy, Download, Check, Calendar, ChevronLeft, ChevronRight, X, Archive, Pencil, RefreshCw, ImageIcon } from "lucide-react";
import { exportDocx, exportPdf } from "@/lib/export-release";
import { isAnyAdmin } from "@/lib/admin";
import { RichEditor } from "@/components/editor/RichEditor";
import { Code2 } from "lucide-react";

// ── DatePicker do admin (sem restrições de feriado) ───────────────────────────
const MESES_FULL = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
const DOW_SHORT  = ["Dom","Seg","Ter","Qua","Qui","Sex","Sáb"];

function AdminDatePicker({ value, onChange }: { value: string; onChange: (d: string) => void }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const now = new Date();
  const [viewY, setViewY] = useState(value ? new Date(value + "T12:00:00").getFullYear() : now.getFullYear());
  const [viewM, setViewM] = useState(value ? new Date(value + "T12:00:00").getMonth() : now.getMonth());

  const toKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const todayKey = toKey(now);

  const fmtDisplay = (iso: string) => {
    const d = new Date(iso + "T12:00:00");
    return `${String(d.getDate()).padStart(2,"0")}/${String(d.getMonth()+1).padStart(2,"0")}/${d.getFullYear()}`;
  };

  const closeOnOutside = useCallback((e: MouseEvent) => {
    if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
  }, []);
  useEffect(() => {
    if (open) document.addEventListener("mousedown", closeOnOutside);
    return () => document.removeEventListener("mousedown", closeOnOutside);
  }, [open, closeOnOutside]);

  const lead = new Date(viewY, viewM, 1).getDay();
  const dim  = new Date(viewY, viewM + 1, 0).getDate();
  const prevDim = new Date(viewY, viewM, 0).getDate();
  const cells: { d: number; out: boolean; key: string }[] = [];
  for (let i = 0; i < lead; i++) {
    const d = new Date(viewY, viewM - 1, prevDim - lead + 1 + i);
    cells.push({ d: d.getDate(), out: true, key: toKey(d) });
  }
  for (let d = 1; d <= dim; d++) cells.push({ d, out: false, key: toKey(new Date(viewY, viewM, d)) });
  while (cells.length % 7 !== 0) {
    const d = new Date(viewY, viewM + 1, cells.length - (lead + dim) + 1);
    cells.push({ d: d.getDate(), out: true, key: toKey(d) });
  }

  function shiftMonth(dir: number) {
    let nm = viewM + dir, ny = viewY;
    if (nm < 0) { nm = 11; ny--; }
    if (nm > 11) { nm = 0; ny++; }
    setViewM(nm); setViewY(ny);
  }

  return (
    <div ref={ref} style={{ position: "relative" }}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="input"
        style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", background: value ? "#1a1a1a" : "#fff", color: value ? "#fff" : "#555", borderColor: value ? "#1a1a1a" : undefined, whiteSpace: "nowrap" }}
      >
        <Calendar size={14} />
        <span style={{ fontSize: 13 }}>{value ? fmtDisplay(value) : "Filtrar por data"}</span>
        {value && (
          <span
            onClick={e => { e.stopPropagation(); onChange(""); }}
            style={{ marginLeft: 2, display: "flex", alignItems: "center", opacity: 0.7, cursor: "pointer" }}
          >
            <X size={12} />
          </span>
        )}
      </button>
      {open && (
        <div style={{ position: "absolute", top: "calc(100% + 8px)", right: 0, zIndex: 999, background: "#fff", border: "1px solid #e8e8e8", borderRadius: 12, boxShadow: "0 8px 32px rgba(0,0,0,0.10)", padding: 16, width: 280 }}>
          <div style={{ display: "flex", alignItems: "center", marginBottom: 12 }}>
            <button type="button" onClick={() => shiftMonth(-1)} style={{ background: "none", border: "none", cursor: "pointer", padding: "4px 6px", borderRadius: 6, color: "#888" }}><ChevronLeft size={14} /></button>
            <span style={{ flex: 1, textAlign: "center", fontWeight: 700, fontSize: 13, color: "#1a1a1a" }}>{MESES_FULL[viewM]} {viewY}</span>
            <button type="button" onClick={() => shiftMonth(1)} style={{ background: "none", border: "none", cursor: "pointer", padding: "4px 6px", borderRadius: 6, color: "#888" }}><ChevronRight size={14} /></button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", marginBottom: 4 }}>
            {DOW_SHORT.map(d => <div key={d} style={{ textAlign: "center", fontSize: 11, fontWeight: 600, paddingBottom: 6, color: "#aaa" }}>{d}</div>)}
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 2 }}>
            {cells.map((c, i) => {
              const sel = c.key === value;
              const isToday = c.key === todayKey;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => { onChange(c.key); setOpen(false); }}
                  style={{
                    border: isToday && !sel ? "1.5px solid #1a1a1a" : "1.5px solid transparent",
                    borderRadius: 8,
                    background: sel ? "#1a1a1a" : "none",
                    color: sel ? "#fff" : c.out ? "#ddd" : "#1a1a1a",
                    fontSize: 12, fontWeight: sel ? 700 : 400,
                    padding: "6px 0", cursor: "pointer", textAlign: "center",
                  }}
                >{c.d}</button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

interface VehicleRef { id: string; name: string; }

interface ReleaseRow {
  id: string;
  shortId: string;
  title: string;
  summary: string | null;
  body: string;
  imageUrl: string | null;
  status: string;
  scheduledAt: string | null;
  publishedAt: string | null;
  archivedAt: string | null;
  createdAt: string;
  updatedAt: string;
  vehicles: string[];
  vehicleNames: VehicleRef[];
  adminNotes: string | null;
  publishedVehicleUrls: Record<string, string> | null;
  creditsUsed: number;
  author: { name: string; email: string };
  brand: { name: string; color: string | null; logoUrl: string | null } | null;
}

const ALL_STATUSES = [
  { value: "SCHEDULED",      label: "Agendado" },
  { value: "NEEDS_REVISION", label: "Precisa revisão" },
  { value: "PUBLISHED",      label: "Publicado" },
];

const STATUS_COLOR: Record<string, string> = {
  DRAFT: "#888", SCHEDULED: "#2563EB",
  NEEDS_REVISION: "#D97706", REJECTED: "#D94F4F",
  IN_PUBLICATION: "#059669", PUBLISHED: "#16A34A", CANCELLED: "#aaa",
};
const STATUS_BG: Record<string, string> = {
  DRAFT: "#f0f0f0", SCHEDULED: "#EFF6FF",
  NEEDS_REVISION: "#FFFBEB", REJECTED: "#FEF2F2",
  IN_PUBLICATION: "#ECFDF5", PUBLISHED: "#F0FDF4", CANCELLED: "#f5f5f5",
};

function StatusBadge({ status }: { status: string }) {
  const label = ALL_STATUSES.find(s => s.value === status)?.label ?? status;
  return (
    <span style={{
      display: "inline-block", padding: "3px 10px", borderRadius: 99,
      fontSize: 12, fontWeight: 600,
      color: STATUS_COLOR[status] ?? "#888",
      background: STATUS_BG[status] ?? "#f0f0f0",
    }}>{label}</span>
  );
}

// Formata HTML com quebras de linha entre tags para leitura no admin
function formatHtml(html: string): string {
  const BLOCK = /^(figure|p|div|h[1-6]|ul|ol|li|blockquote|pre|br|hr|img|figcaption)$/i;
  return html
    // Adiciona quebra antes e depois de tags de bloco
    .replace(/<(\/?)(\w+)(\s[^>]*)?(\/?)>/g, (match, close, tag) => {
      if (BLOCK.test(tag)) return "\n" + match + "\n";
      return match;
    })
    // Colapsa múltiplas linhas em branco em no máximo uma
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function fmtDate(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso);
  const brt = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(d);
  const p = Object.fromEntries(brt.map(x => [x.type, x.value]));
  const mm = ["jan","fev","mar","abr","mai","jun","jul","ago","set","out","nov","dez"];
  const mesIdx = d.toLocaleDateString("en-US", { timeZone: "America/Sao_Paulo", month: "numeric" });
  return `${p.day} ${mm[Number(mesIdx) - 1]} ${p.year} ${p.hour}:${p.minute}`;
}

function htmlToText(html: string): string {
  const div = document.createElement("div");
  div.innerHTML = html;
  return div.innerText ?? div.textContent ?? "";
}

function extractImages(html: string): string[] {
  const matches = [...html.matchAll(/<img[^>]+src=["']([^"']+)["']/gi)];
  return matches.map(m => m[1]);
}

// ── Painel de ações ───────────────────────────────────────────────────────────
function ReleaseActions({ release, onSaved, onDeleted, onArchived, onUnpublished }: {
  release: ReleaseRow;
  onSaved: () => void;
  onDeleted: () => void;
  onArchived: () => void;
  onUnpublished: () => void;
}) {
  const [newStatus, setNewStatus] = useState(release.status);
  const [notes, setNotes] = useState(release.adminNotes ?? "");
  const [vehicleUrls, setVehicleUrls] = useState<Record<string, string>>(release.publishedVehicleUrls ?? {});
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [confirmUnpublish, setConfirmUnpublish] = useState(false);
  const [unpublishing, setUnpublishing] = useState(false);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState("");
  const [copied, setCopied] = useState(false);
  const [slugCopied, setSlugCopied] = useState(false);

  // ── Substituição de capa ──────────────────────────────────────────────────
  const [coverUrl, setCoverUrl] = useState(release.imageUrl ?? "");
  const [savingCover, setSavingCover] = useState(false);
  const [coverOk, setCoverOk] = useState(false);

  async function saveCover() {
    setSavingCover(true); setErr(""); setOk("");
    try {
      const res = await fetch(`/api/admin/releases/${release.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageUrl: coverUrl || null }),
      });
      if (!res.ok) throw new Error(`Erro ${res.status}`);
      setCoverOk(true);
      setTimeout(() => setCoverOk(false), 2000);
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao salvar capa");
    } finally {
      setSavingCover(false);
    }
  }

  // ── Edição de conteúdo pelo admin ─────────────────────────────────────────
  const [editingContent, setEditingContent] = useState(false);
  const [editTitle, setEditTitle] = useState(release.title);
  const [editSummary, setEditSummary] = useState(release.summary ?? "");
  const [editBody, setEditBody] = useState(release.body);
  const [savingContent, setSavingContent] = useState(false);
  const [htmlMode, setHtmlMode] = useState(false);
  const [richKey, setRichKey] = useState(0);

  function openContentEdit() {
    setEditTitle(release.title);
    setEditSummary(release.summary ?? "");
    setEditBody(release.body);
    setHtmlMode(false);
    setRichKey(k => k + 1);
    setEditingContent(true);
  }

  function toggleHtmlMode() {
    if (htmlMode) {
      // Volta ao editor visual: normaliza em batch junto com o key para evitar stale
      const clean = editBody.replace(/\n+/g, "").trim();
      setEditBody(clean);
      setRichKey(k => k + 1);
      setHtmlMode(false);
    } else {
      // Entra no modo HTML: formata para leitura
      setEditBody(formatHtml(editBody));
      setHtmlMode(true);
    }
  }

  async function saveContent() {
    // Remove quebras de linha de formatação (adicionadas só para leitura no modo HTML)
    const bodyHtml = editBody.replace(/\n+/g, "").trim();
    setSavingContent(true); setErr(""); setOk("");
    try {
      const res = await fetch(`/api/admin/releases/${release.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editTitle, summary: editSummary || null, body: bodyHtml }),
      });
      if (!res.ok) throw new Error(`Erro ${res.status}`);
      setEditingContent(false);
      setOk("Conteúdo salvo!");
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao salvar conteúdo");
    } finally {
      setSavingContent(false);
    }
  }

  const statusChanged = newStatus !== release.status;
  const notesChanged = notes !== (release.adminNotes ?? "");
  const urlsChanged = JSON.stringify(vehicleUrls) !== JSON.stringify(release.publishedVehicleUrls ?? {});
  const hasChanges = statusChanged || notesChanged || urlsChanged;

  const allUrlsFilled = release.vehicleNames.length > 0
    && release.vehicleNames.every(v => !!vehicleUrls[v.id]?.trim());

  async function save(notify = false) {
    setSaving(true); setErr(""); setOk("");
    try {
      const res = await fetch(`/api/admin/releases/${release.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          // Ao notificar, sempre envia o status (mesmo sem mudança) para que
          // a API possa disparar o email mesmo que o status já fosse PUBLISHED
          ...((statusChanged || notify) && { status: newStatus }),
          adminNotes: notes || undefined,
          ...(Object.keys(vehicleUrls).length > 0 && { publishedVehicleUrls: vehicleUrls }),
          notifyUser: notify,
        }),
      });
      if (!res.ok) {
        let msg = `Erro ${res.status}`;
        try { const d = await res.json(); msg = d.error ?? msg; } catch {}
        throw new Error(msg);
      }
      setOk(notify ? "Salvo e usuário notificado!" : "Salvo!");
      onSaved();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao salvar");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true); setErr("");
    try {
      const res = await fetch(`/api/admin/releases/${release.id}`, { method: "DELETE" });
      if (!res.ok) {
        let msg = `Erro ${res.status}`;
        try { const d = await res.json(); msg = d.error ?? msg; } catch {}
        throw new Error(msg);
      }
      onDeleted();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao excluir");
      setDeleting(false);
    }
  }

  async function handleUnpublish() {
    setUnpublishing(true); setErr("");
    try {
      const res = await fetch(`/api/admin/releases/${release.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "SCHEDULED" }),
      });
      if (!res.ok) {
        let msg = `Erro ${res.status}`;
        try { const d = await res.json(); msg = d.error ?? msg; } catch {}
        throw new Error(msg);
      }
      setConfirmUnpublish(false);
      onUnpublished();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao despublicar");
    } finally {
      setUnpublishing(false);
    }
  }

  async function handleArchive() {
    setArchiving(true); setErr("");
    try {
      const res = await fetch(`/api/admin/releases/${release.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ archive: !release.archivedAt }),
      });
      if (!res.ok) {
        let msg = `Erro ${res.status}`;
        try { const d = await res.json(); msg = d.error ?? msg; } catch {}
        throw new Error(msg);
      }
      setConfirmArchive(false);
      onArchived();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Erro ao arquivar");
    } finally {
      setArchiving(false);
    }
  }

  function buildReleaseHtmlForCopy() {
    const subtitle = release.summary
      ? `<p style="font-style:italic;font-size:16px;color:#444;margin:0 0 24px;line-height:1.5">${release.summary}</p>`
      : "";
    const bodyHtml = release.body.replace(/<h[23][^>]*>\s*Sobre[^<]*<\/h[23]>[\s\S]*$/i, "").trimEnd();
    return `
      <h1 style="font-size:32px;font-weight:700;margin:0 0 12px;line-height:1.2;color:#1a1a1a">${release.title}</h1>
      ${subtitle}
      <div style="font-size:16px;color:#1a1a1a;line-height:1.7;margin-top:24px">${bodyHtml}</div>`;
  }

  async function handleCopyContent() {
    const richHtml = buildReleaseHtmlForCopy();
    const plainText = `${release.title}\n\n${release.summary ? release.summary + "\n\n" : ""}${htmlToText(release.body)}`;
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": new Blob([richHtml], { type: "text/html" }),
          "text/plain": new Blob([plainText], { type: "text/plain" }),
        }),
      ]);
    } catch {
      await navigator.clipboard.writeText(plainText);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleExportDocx() {
    exportDocx({
      title: release.title,
      summary: release.summary,
      body: release.body,
      shortId: release.shortId,
      brandName: release.brand?.name,
      vehicleNames: release.vehicleNames,
      publishedVehicleUrls: release.publishedVehicleUrls,
    });
  }

  function handleExportPdf() {
    exportPdf({
      title: release.title,
      summary: release.summary,
      body: release.body,
      shortId: release.shortId,
      brandName: release.brand?.name,
      vehicleNames: release.vehicleNames,
      publishedVehicleUrls: release.publishedVehicleUrls,
    });
  }

  const isNeedsRevision = newStatus === "NEEDS_REVISION";
  const needsNotes = isNeedsRevision;
  const images = extractImages(release.body);
  const isPublished = release.status === "PUBLISHED";

  return (
    <div style={{ borderTop: "1px solid #f0f0f0", padding: "20px 20px", background: "#fafafa" }}>

      {/* Conteúdo da release */}
      <div style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: "#888", textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Conteúdo da release
          </label>
          <div style={{ display: "flex", gap: 8 }}>
            {!editingContent && (
              <button
                onClick={openContentEdit}
                className="btn btn-ghost btn-sm"
                style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 5, color: "#555" }}
              >
                <Pencil size={13} /> Editar texto
              </button>
            )}
            <button
              onClick={handleCopyContent}
              className="btn btn-ghost btn-sm"
              style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 5, color: copied ? "#16A34A" : "#555" }}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? "Copiado!" : "Copiar conteúdo"}
            </button>
            <button
              onClick={handleExportDocx}
              className="btn btn-ghost btn-sm"
              style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 5, color: "#555" }}
            >
              <Download size={13} /> Exportar .docx
            </button>
            <button
              onClick={handleExportPdf}
              className="btn btn-ghost btn-sm"
              style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 5, color: "#555" }}
            >
              <Download size={13} /> Exportar PDF
            </button>
          </div>
        </div>

        {editingContent ? (
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {htmlMode ? (
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: "#999", textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 4 }}>HTML bruto</label>
                <textarea
                  value={editBody}
                  onChange={e => setEditBody(e.target.value)}
                  rows={20}
                  spellCheck={false}
                  style={{ width: "100%", boxSizing: "border-box", fontFamily: "monospace", fontSize: 12, lineHeight: 1.6, padding: "12px 14px", border: "1.5px solid #2563EB", borderRadius: 8, resize: "vertical", background: "#f8f9ff", color: "#1a1a1a" }}
                />
              </div>
            ) : (
              <RichEditor
                key={richKey}
                title={editTitle}
                onTitleChange={setEditTitle}
                subtitle={editSummary}
                onSubtitleChange={setEditSummary}
                content={editBody}
                onContentChange={setEditBody}
              />
            )}
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn btn-primary btn-sm" onClick={saveContent} disabled={savingContent}>
                {savingContent ? "Salvando…" : <><Check size={13} /> Salvar conteúdo</>}
              </button>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={toggleHtmlMode}
                title={htmlMode ? "Voltar ao editor visual" : "Ver/editar HTML bruto"}
                style={{ display: "flex", alignItems: "center", gap: 5 }}
              >
                <Code2 size={13} />
                {htmlMode ? "Editor visual" : "Ver HTML"}
              </button>
              <button className="btn btn-ghost btn-sm" onClick={() => setEditingContent(false)}>Cancelar</button>
            </div>
          </div>
        ) : (
          <>
            {release.summary && (
              <div style={{ background: "#f8f8f8", border: "1.5px solid #e8e8e8", borderRadius: 8, padding: "10px 16px", fontSize: 13, lineHeight: 1.6, color: "#555", fontStyle: "italic", marginBottom: 8 }}>
                <span style={{ fontWeight: 600, fontStyle: "normal", color: "#999", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 4 }}>Subtítulo</span>
                {release.summary}
              </div>
            )}
            {(() => {
              const slug = release.title.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9\s-]/g, "").trim().replace(/\s+/g, "-");
              return (
                <div style={{ background: "#f8f8f8", border: "1.5px solid #e8e8e8", borderRadius: 8, padding: "10px 16px", fontSize: 13, marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontWeight: 600, color: "#999", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", whiteSpace: "nowrap" }}>Slug</span>
                  <span style={{ color: "#555", fontFamily: "monospace", wordBreak: "break-all", flex: 1 }}>{slug}</span>
                  <button
                    onClick={() => { navigator.clipboard.writeText(slug); setSlugCopied(true); setTimeout(() => setSlugCopied(false), 2000); }}
                    style={{ background: "none", border: "none", cursor: "pointer", padding: "2px 6px", borderRadius: 4, color: slugCopied ? "#16A34A" : "#888", display: "flex", alignItems: "center", gap: 4, fontSize: 12, flexShrink: 0 }}
                    title="Copiar slug"
                  >
                    {slugCopied ? <Check size={13} /> : <Copy size={13} />}
                    {slugCopied ? "Copiado!" : "Copiar"}
                  </button>
                </div>
              );
            })()}
            {/* Substituição de capa */}
            <div style={{ background: "#f8f8f8", border: "1.5px solid #e8e8e8", borderRadius: 8, padding: "10px 16px", marginBottom: 8 }}>
              <span style={{ fontWeight: 600, color: "#999", fontSize: 11, textTransform: "uppercase", letterSpacing: "0.05em", display: "block", marginBottom: 8 }}>Imagem de capa</span>
              <div style={{ display: "flex", gap: 10, alignItems: "flex-start" }}>
                {coverUrl && (
                  <div style={{ position: "relative", width: 80, height: 56, borderRadius: 6, border: "1px solid #e8e8e8", overflow: "hidden", flexShrink: 0 }}>
                    <Image src={coverUrl} alt="Capa" fill style={{ objectFit: "cover" }} sizes="80px" />
                  </div>
                )}
                <div style={{ flex: 1, display: "flex", gap: 6 }}>
                  <input
                    type="url"
                    value={coverUrl}
                    onChange={e => setCoverUrl(e.target.value)}
                    placeholder="URL da imagem de capa (deixe vazio para usar a 1ª imagem do corpo)"
                    className="input"
                    style={{ flex: 1, fontSize: 12 }}
                  />
                  <button
                    onClick={saveCover}
                    disabled={savingCover}
                    className="btn btn-sm"
                    style={{ background: coverOk ? "#16A34A" : "#2563EB", color: "#fff", border: "none", display: "flex", alignItems: "center", gap: 4, flexShrink: 0 }}
                  >
                    {coverOk ? <><Check size={13} /> Salvo!</> : savingCover ? "Salvando…" : <><ImageIcon size={13} /> Salvar capa</>}
                  </button>
                </div>
              </div>
            </div>

            <div
              style={{
                background: "#fff", border: "1.5px solid #e8e8e8", borderRadius: 8,
                padding: "16px 20px", fontSize: 14, lineHeight: 1.7, color: "#1a1a1a",
                maxHeight: 400, overflowY: "auto",
              }}
              dangerouslySetInnerHTML={{ __html: release.body }}
            />
            {images.length > 0 && (
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
                {images.map((src, i) => (
                  <div key={i} style={{ position: "relative", height: 72, width: 120, borderRadius: 6, border: "1px solid #eee", overflow: "hidden", flexShrink: 0 }}><Image src={src} alt="" fill style={{ objectFit: "cover" }} sizes="120px" /></div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px 24px", marginBottom: 20 }}>

        {/* Status */}
        <div style={{ gridColumn: "1 / -1" }}>
          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#888", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em" }}>Status</label>
          <select
            value={newStatus}
            onChange={e => setNewStatus(e.target.value)}
            className="input"
            style={{ width: "auto", minWidth: 200, fontSize: 14 }}
          >
            {ALL_STATUSES.map(s => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
          </select>
        </div>

        {/* Notas do admin */}
        <div style={{ gridColumn: "1 / -1" }}>
          <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#888", marginBottom: 6, textTransform: "uppercase", letterSpacing: "0.08em" }}>
            Notas do admin {needsNotes && <span style={{ color: "#D97706" }}>*</span>}
          </label>
          <textarea
            value={notes}
            onChange={e => setNotes(e.target.value)}
            rows={3}
            placeholder={needsNotes ? "Obrigatório: descreva o motivo ou as correções necessárias…" : "Observações internas (opcional)…"}
            style={{ width: "100%", padding: "10px 12px", borderRadius: 8, border: "1.5px solid #e0e0e0", fontSize: 13.5, resize: "vertical", boxSizing: "border-box", background: "#fff" }}
          />
        </div>

        {/* Links de publicação por veículo */}
        {release.vehicleNames.length > 0 && newStatus === "PUBLISHED" && (
          <div style={{ gridColumn: "1 / -1" }}>
            <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#888", marginBottom: 8, textTransform: "uppercase", letterSpacing: "0.08em" }}>
              Links de publicação por veículo
            </label>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {release.vehicleNames.map(v => (
                <div key={v.id} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                  <span style={{ fontSize: 13, color: "#444", minWidth: 160, flexShrink: 0, fontWeight: 500 }}>{v.name}</span>
                  <input
                    type="url"
                    value={vehicleUrls[v.id] ?? ""}
                    onChange={e => setVehicleUrls(prev => ({ ...prev, [v.id]: e.target.value }))}
                    placeholder="https://…"
                    style={{ flex: 1, padding: "8px 10px", borderRadius: 7, border: "1.5px solid #e0e0e0", fontSize: 13, boxSizing: "border-box" }}
                  />
                  {vehicleUrls[v.id] && (
                    <a href={/^https?:\/\//i.test(vehicleUrls[v.id]) ? vehicleUrls[v.id] : `https://${vehicleUrls[v.id]}`} target="_blank" rel="noreferrer" style={{ color: "#2563EB", flexShrink: 0 }}>
                      <ExternalLink size={14} />
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Metadados */}
        <div>
          <div style={{ fontSize: 11, color: "#aaa", marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.08em" }}>Criado em</div>
          <div style={{ fontSize: 13 }}>{fmtDate(release.createdAt)}</div>
        </div>
        {release.scheduledAt && (
          <div>
            <div style={{ fontSize: 11, color: "#aaa", marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.08em" }}>Agendado para</div>
            <div style={{ fontSize: 13 }}>{fmtDate(release.scheduledAt)}</div>
          </div>
        )}
        <div>
          <div style={{ fontSize: 11, color: "#aaa", marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.08em" }}>Créditos</div>
          <div style={{ fontSize: 13 }}>{release.creditsUsed}</div>
        </div>
        <div>
          <div style={{ fontSize: 11, color: "#aaa", marginBottom: 3, textTransform: "uppercase", letterSpacing: "0.08em" }}>ID</div>
          <div style={{ fontSize: 13, fontFamily: "var(--mono)", color: "#666", fontWeight: 600 }}>{release.shortId}</div>
        </div>
      </div>

      {err && <p style={{ fontSize: 13, color: "#D94F4F", marginBottom: 12 }}>{err}</p>}
      {ok && <p style={{ fontSize: 13, color: "#16A34A", marginBottom: 12 }}>{ok}</p>}

      {/* Botões */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
        {isNeedsRevision ? (
          <>
            <button
              onClick={() => save(true)}
              disabled={saving || !notes.trim()}
              className="btn btn-sm"
              style={{
                background: notes.trim() ? "#D97706" : "#e0e0e0",
                color: notes.trim() ? "#fff" : "#999",
                border: "none", display: "flex", alignItems: "center", gap: 6,
                cursor: notes.trim() ? "pointer" : "not-allowed",
                opacity: saving ? 0.6 : 1,
              }}
            >
              <Send size={13} /> {saving ? "Salvando…" : "Solicitar revisão ao usuário"}
            </button>
            <button
              onClick={() => { setNewStatus(release.status); setNotes(release.adminNotes ?? ""); }}
              className="btn btn-ghost btn-sm"
              disabled={saving}
            >
              Cancelar
            </button>
          </>
        ) : (
          <>
            <button
              onClick={() => save(false)}
              disabled={saving || !hasChanges || (needsNotes && !notes.trim())}
              className="btn btn-sm"
              style={{ background: "#1a1a1a", color: "#fff", border: "none", opacity: (!hasChanges || (needsNotes && !notes.trim())) ? 0.4 : 1 }}
            >
              {saving ? "Salvando…" : "Salvar alterações"}
            </button>
            {release.vehicleNames.length > 0 && (
              <button
                onClick={() => save(true)}
                disabled={saving || !allUrlsFilled}
                className="btn btn-sm"
                style={{
                  background: allUrlsFilled ? "#059669" : "#e0e0e0",
                  color: allUrlsFilled ? "#fff" : "#999",
                  border: "none",
                  display: "flex", alignItems: "center", gap: 6,
                  cursor: allUrlsFilled ? "pointer" : "not-allowed",
                }}
              >
                <Send size={13} /> Publicar e notificar o usuário
              </button>
            )}
            <button
              onClick={() => { setNewStatus(release.status); setNotes(release.adminNotes ?? ""); }}
              className="btn btn-ghost btn-sm"
              disabled={saving}
            >
              Cancelar
            </button>
          </>
        )}

        {/* Despublicar release — só para publicados */}
        {isPublished && !confirmUnpublish && !confirmArchive && !confirmDelete && (
          <button
            onClick={() => setConfirmUnpublish(true)}
            className="btn btn-ghost btn-sm"
            style={{ color: "#D97706", display: "flex", alignItems: "center", gap: 6 }}
          >
            <X size={14} /> Despublicar
          </button>
        )}
        {isPublished && confirmUnpublish && (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#92400E", fontWeight: 600 }}>Tirar do ar e voltar para fila?</span>
            <button onClick={() => setConfirmUnpublish(false)} className="btn btn-ghost btn-sm">Cancelar</button>
            <button
              onClick={handleUnpublish}
              disabled={unpublishing}
              className="btn btn-sm"
              style={{ background: "#D97706", color: "#fff", border: "none", display: "flex", alignItems: "center", gap: 6 }}
            >
              <X size={13} /> {unpublishing ? "Aguarde…" : "Despublicar"}
            </button>
          </div>
        )}

        {/* Arquivar release — só para publicados */}
        {isPublished && !confirmUnpublish && !confirmArchive && !confirmDelete && (
          <button
            onClick={() => setConfirmArchive(true)}
            className="btn btn-ghost btn-sm"
            style={{ color: "#6B7280", display: "flex", alignItems: "center", gap: 6 }}
          >
            <Archive size={14} /> {release.archivedAt ? "Desarquivar release" : "Arquivar release"}
          </button>
        )}
        {isPublished && !confirmUnpublish && confirmArchive && (
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#374151", fontWeight: 600 }}>
              {release.archivedAt ? "Desarquivar este release?" : "Arquivar este release?"}
            </span>
            <button onClick={() => setConfirmArchive(false)} className="btn btn-ghost btn-sm">Cancelar</button>
            <button
              onClick={handleArchive}
              disabled={archiving}
              className="btn btn-sm"
              style={{ background: "#6B7280", color: "#fff", border: "none", display: "flex", alignItems: "center", gap: 6 }}
            >
              <Archive size={13} /> {archiving ? "Aguarde…" : (release.archivedAt ? "Desarquivar" : "Arquivar")}
            </button>
          </div>
        )}

        {!confirmDelete && !confirmArchive ? (
          <button onClick={() => setConfirmDelete(true)} className="btn btn-ghost btn-sm" style={{ color: "#D94F4F", marginLeft: "auto", display: "flex", alignItems: "center", gap: 6 }}>
            <Trash2 size={14} /> Excluir release
          </button>
        ) : confirmDelete ? (
          <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
            <span style={{ fontSize: 12, color: "#D94F4F", fontWeight: 600 }}>Confirma exclusão?</span>
            <button onClick={() => setConfirmDelete(false)} className="btn btn-ghost btn-sm">Cancelar</button>
            <button onClick={handleDelete} disabled={deleting} className="btn btn-sm" style={{ background: "#D94F4F", color: "#fff", border: "none" }}>
              {deleting ? "Excluindo…" : "Excluir"}
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

// ── Release Card ──────────────────────────────────────────────────────────────
function ReleaseCard({ r, expanded, setExpanded, selected, toggleSelect, onSaved, onDeleted, onArchived, onUnpublished }: {
  r: ReleaseRow;
  expanded: string | null;
  setExpanded: (id: string | null) => void;
  selected: Set<string>;
  toggleSelect: (id: string, e: { stopPropagation: () => void }) => void;
  onSaved: () => void;
  onDeleted: () => void;
  onArchived: () => void;
  onUnpublished: () => void;
}) {
  const isExpanded = expanded === r.id;
  return (
    <div className="card" style={{ padding: 0, overflow: "hidden" }}>
      <div
        style={{ display: "flex", alignItems: "center", gap: 14, padding: "14px 20px", cursor: "pointer" }}
        onClick={() => setExpanded(isExpanded ? null : r.id)}
      >
        <input
          type="checkbox"
          checked={selected.has(r.id)}
          onClick={e => toggleSelect(r.id, e)}
          onChange={() => {}}
          style={{ width: 15, height: 15, flexShrink: 0, cursor: "pointer" }}
        />
        {r.imageUrl && (
          <div style={{ position: "relative", width: 44, height: 44, borderRadius: 6, flexShrink: 0, border: "1px solid #eee", overflow: "hidden" }}><Image src={r.imageUrl} alt="" fill style={{ objectFit: "cover" }} sizes="44px" /></div>
        )}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 4 }}>
            <span style={{ fontWeight: 700, fontSize: 14, color: "#1a1a1a" }}>{r.title}</span>
            <StatusBadge status={r.status} />
            {r.archivedAt && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11, fontWeight: 600, color: "#6B7280", background: "#F3F4F6", borderRadius: 99, padding: "2px 8px" }}>
                <Archive size={10} /> Arquivado
              </span>
            )}
            {r.brand && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "#555", background: "#f5f5f3", borderRadius: 99, padding: "2px 9px" }}>
                {r.brand.color && <span style={{ width: 8, height: 8, borderRadius: "50%", background: r.brand.color, flexShrink: 0 }} />}
                {r.brand.name}
              </span>
            )}
          </div>
          <div style={{ fontSize: 12, color: "#999", display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center" }}>
            <span style={{ fontWeight: 500, color: "#555" }}>{r.author.name}</span>
            <span>{r.author.email}</span>
            <span style={{ display: "flex", alignItems: "center", gap: 4 }}>
              <Clock size={11} /> {new Date(r.updatedAt).getTime() - new Date(r.createdAt).getTime() > 60000 ? `Editado ${fmtDate(r.updatedAt)}` : `Criado ${fmtDate(r.createdAt)}`}
            </span>
            <span>{r.vehicleNames.length} veículo{r.vehicleNames.length !== 1 ? "s" : ""}</span>
            <span style={{ fontFamily: "var(--mono)", fontSize: 11, color: "#bbb" }}>{r.shortId}</span>
          </div>
        </div>
        <ChevronDown size={16} style={{ color: "#bbb", flexShrink: 0, transform: isExpanded ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
      </div>
      {isExpanded && (
        <ReleaseActions release={r} onSaved={onSaved} onDeleted={onDeleted} onArchived={onArchived} onUnpublished={onUnpublished} />
      )}
    </div>
  );
}

// ── Página principal ──────────────────────────────────────────────────────────
export default function AdminReleasesPage() {
  const { user, isLoaded } = useUser();
  const isAdmin = isAnyAdmin(user?.publicMetadata as Record<string, unknown>);

  const [releases, setReleases] = useState<ReleaseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [counts, setCounts] = useState({ queue: 0, published: 0, archived: 0 });
  const [needsAction, setNeedsAction] = useState(0);
  const [tab, setTab] = useState<"queue" | "published" | "archived">("queue");
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [vehicleFilter, setVehicleFilter] = useState<Set<string>>(new Set());
  const [vehicleDropOpen, setVehicleDropOpen] = useState(false);
  const vehicleDropRef = useRef<HTMLDivElement>(null);
  const closeVehicleDrop = useCallback((e: MouseEvent) => {
    if (vehicleDropRef.current && !vehicleDropRef.current.contains(e.target as Node)) setVehicleDropOpen(false);
  }, []);
  useEffect(() => {
    if (vehicleDropOpen) document.addEventListener("mousedown", closeVehicleDrop);
    return () => document.removeEventListener("mousedown", closeVehicleDrop);
  }, [vehicleDropOpen, closeVehicleDrop]);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [bulkConfirm, setBulkConfirm] = useState(false);

  function buildUrl(p: number) {
    const params = new URLSearchParams({ tab, page: String(p) });
    if (q.trim()) params.set("search", q.trim());
    if (dateFilter) params.set("date", dateFilter);
    if (vehicleFilter.size > 0) params.set("vehicles", [...vehicleFilter].join(","));
    return `/api/admin/releases?${params}`;
  }

  const load = useCallback(() => {
    setLoading(true);
    setPage(1);
    fetch(buildUrl(1))
      .then(r => { if (!r.ok) throw new Error(`Erro ${r.status}`); return r.json(); })
      .then(data => {
        setReleases(data.releases ?? []);
        setCounts(data.counts ?? { queue: 0, published: 0, archived: 0 });
        setNeedsAction(data.needsAction ?? 0);
        setHasMore(data.hasMore ?? false);
        setPage(1);
      })
      .catch(e => { console.error("Erro ao carregar releases:", e); setReleases([]); })
      .finally(() => setLoading(false));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, q, dateFilter, vehicleFilter]);

  async function loadMore() {
    const nextPage = page + 1;
    setLoadingMore(true);
    try {
      const r = await fetch(buildUrl(nextPage));
      if (!r.ok) throw new Error(`Erro ${r.status}`);
      const data = await r.json();
      setReleases(prev => [...prev, ...(data.releases ?? [])]);
      setHasMore(data.hasMore);
      setPage(nextPage);
    } catch (e) {
      console.error("Erro ao carregar mais releases:", e);
    } finally {
      setLoadingMore(false);
    }
  }

  // Debounce search input: só dispara load após 400ms sem digitar
  useEffect(() => {
    const t = setTimeout(() => setQ(qInput), 400);
    return () => clearTimeout(t);
  }, [qInput]);

  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

  async function handleBulkDelete() {
    if (selected.size === 0) return;
    setBulkDeleting(true);
    try {
      await Promise.all(Array.from(selected).map(id =>
        fetch(`/api/admin/releases/${id}`, { method: "DELETE" })
      ));
      setSelected(new Set());
      setBulkConfirm(false);
      load();
    } finally {
      setBulkDeleting(false);
    }
  }

  function toggleSelect(id: string, e: { stopPropagation: () => void }) {
    e.stopPropagation();
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) { next.delete(id); } else { next.add(id); }
      return next;
    });
  }

  if (!isLoaded) return null;
  if (!isAdmin) return (
    <div className="content" style={{ display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", gap: 12 }}>
      <Crown size={32} style={{ color: "var(--stone)" }} />
      <p style={{ color: "var(--stone)" }}>Acesso restrito.</p>
    </div>
  );

  const MONTHS = ["janeiro","fevereiro","março","abril","maio","junho","julho","agosto","setembro","outubro","novembro","dezembro"];
  const todayStr = new Date().toDateString();

  function dateKey(iso: string | null, fallback: string) {
    const d = new Date(iso ?? fallback);
    return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  }

  function dateLabel(key: string) {
    const [y, m, d] = key.split("-").map(Number);
    const date = new Date(y, m - 1, d);
    const base = `${d} de ${MONTHS[m-1]} de ${y}`;
    return date.toDateString() === todayStr ? `Hoje — ${base}` : base;
  }

  function groupByDate<T>(items: T[], keyFn: (item: T) => string): { key: string; label: string; items: T[] }[] {
    const map = new Map<string, T[]>();
    for (const item of items) {
      const k = keyFn(item);
      if (!map.has(k)) map.set(k, []);
      map.get(k)!.push(item);
    }
    return Array.from(map.entries()).map(([key, items]) => ({ key, label: dateLabel(key), items }));
  }

  const allVehicles = Array.from(
    new Map((releases ?? []).flatMap(r => r.vehicleNames ?? []).map(v => [v.id, v])).values()
  ).sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));

  // Grouping is done client-side on already-filtered server data
  const activeGroups = groupByDate(releases, r =>
    tab === "queue"
      ? dateKey(r.scheduledAt, r.createdAt)
      : tab === "published"
      ? dateKey(r.publishedAt, r.createdAt)
      : dateKey(r.archivedAt ?? r.publishedAt, r.createdAt)
  );
  const activeList = releases;

  return (
    <div className="content scroll">
      <div className="content-inner">
        <div className="page-head">
          <div>
            <p className="eyebrow">Admin · Raio Publicador</p>
            <h2>Gerenciar <em>releases</em></h2>
            <p className="sub">Analise, aprove, publique e gerencie todas as releases da plataforma.</p>
          </div>
          <div className="actions" style={{ alignItems: "center", gap: 10 }}>
            {needsAction > 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#FFFBEB", padding: "10px 16px", borderRadius: 10, border: "1.5px solid #FDE68A" }}>
                <AlertTriangle size={16} style={{ color: "#D97706" }} />
                <span style={{ fontSize: 13, fontWeight: 600, color: "#92400E" }}>{needsAction} aguardando ação</span>
              </div>
            )}
            <button onClick={load} className="btn btn-ghost btn-sm" style={{ gap: 6 }}>
              <RefreshCw size={14} /> Atualizar
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: 2, background: "#f0f0ee", borderRadius: 10, padding: 3, alignSelf: "flex-start", marginBottom: 20 }}>
          {([
            ["queue",     "Fila de publicação",     counts.queue],
            ["published", "Publicados",              counts.published],
            ["archived",  "Publicados e arquivados", counts.archived],
          ] as const).map(([t, label, count]) => (
            <button
              key={t}
              onClick={() => { setTab(t); setSelected(new Set()); setDateFilter(""); setVehicleFilter(new Set()); }}
              style={{
                padding: "7px 18px", borderRadius: 8, border: "none", cursor: "pointer", fontSize: 13, fontWeight: 600,
                background: tab === t ? "#fff" : "transparent",
                color: tab === t ? "#1a1a1a" : "#888",
                boxShadow: tab === t ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                transition: "all 0.15s",
                display: "flex", alignItems: "center", gap: 7,
              }}
            >
              {label}
              <span style={{ fontSize: 11, fontWeight: 700, background: tab === t ? "#f0f0ee" : "#e8e8e8", borderRadius: 99, padding: "1px 7px", color: "#555" }}>{count}</span>
            </button>
          ))}
        </div>

        {/* Toolbar */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 24, flexWrap: "wrap" }}>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {activeList.length > 0 && (
              <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13, color: "#555", cursor: "pointer", userSelect: "none" }}>
                <input
                  type="checkbox"
                  checked={activeList.every(r => selected.has(r.id))}
                  ref={el => { if (el) el.indeterminate = selected.size > 0 && !activeList.every(r => selected.has(r.id)); }}
                  onChange={e => {
                    if (e.target.checked) setSelected(new Set(activeList.map(r => r.id)));
                    else setSelected(new Set());
                  }}
                  style={{ width: 15, height: 15 }}
                />
                {selected.size > 0 ? `${selected.size} selecionado${selected.size > 1 ? "s" : ""}` : "Selecionar todos"}
              </label>
            )}
            {selected.size > 0 && !bulkConfirm && (
              <button onClick={() => setBulkConfirm(true)} className="btn btn-sm" style={{ background: "#FEF2F2", color: "#D94F4F", border: "1.5px solid #FECACA", display: "flex", alignItems: "center", gap: 6 }}>
                <Trash2 size={13} /> Excluir {selected.size}
              </button>
            )}
            {bulkConfirm && (
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <span style={{ fontSize: 12, color: "#D94F4F", fontWeight: 600 }}>Confirma exclusão de {selected.size}?</span>
                <button onClick={() => setBulkConfirm(false)} className="btn btn-ghost btn-sm">Cancelar</button>
                <button onClick={handleBulkDelete} disabled={bulkDeleting} className="btn btn-sm" style={{ background: "#D94F4F", color: "#fff", border: "none" }}>
                  {bulkDeleting ? "Excluindo…" : "Confirmar"}
                </button>
              </div>
            )}
          </div>
          <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
            {allVehicles.length > 0 && (
              <div ref={vehicleDropRef} style={{ position: "relative" }}>
                <button
                  type="button"
                  className="input"
                  onClick={() => setVehicleDropOpen(o => !o)}
                  style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: 8, padding: "8px 12px", whiteSpace: "nowrap", background: vehicleFilter.size > 0 ? "#1a1a1a" : "#fff", color: vehicleFilter.size > 0 ? "#fff" : "#888", borderColor: vehicleFilter.size > 0 ? "#1a1a1a" : undefined }}
                >
                  <span style={{ fontSize: 13 }}>
                    {vehicleFilter.size === 0 ? "Veículos" : vehicleFilter.size === 1 ? allVehicles.find(v => vehicleFilter.has(v.id))?.name : `${vehicleFilter.size} veículos`}
                  </span>
                  {vehicleFilter.size > 0 ? (
                    <span onMouseDown={e => { e.stopPropagation(); setVehicleFilter(new Set()); }} style={{ display: "flex", alignItems: "center", opacity: 0.7, cursor: "pointer" }}><X size={12} /></span>
                  ) : (
                    <ChevronDown size={13} style={{ opacity: 0.5 }} />
                  )}
                </button>
                {vehicleDropOpen && (
                  <div style={{ position: "absolute", top: "calc(100% + 6px)", left: 0, zIndex: 999, background: "#fff", border: "1px solid #e8e8e8", borderRadius: 10, boxShadow: "0 8px 24px rgba(0,0,0,0.10)", padding: "6px 0", minWidth: 200, maxHeight: 280, overflowY: "auto" }}>
                    {allVehicles.map(v => {
                      const checked = vehicleFilter.has(v.id);
                      return (
                        <label key={v.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 14px", cursor: "pointer", fontSize: 13, color: "#1a1a1a", background: checked ? "#f5f5f3" : "none" }}
                          onMouseDown={e => { e.preventDefault(); setVehicleFilter(prev => { const next = new Set(prev); if (checked) { next.delete(v.id); } else { next.add(v.id); } return next; }); }}
                        >
                          <input type="checkbox" readOnly checked={checked} style={{ width: 14, height: 14, accentColor: "#1a1a1a", flexShrink: 0 }} />
                          {v.name}
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            <AdminDatePicker value={dateFilter} onChange={setDateFilter} />
            <input
              className="input"
              placeholder="Buscar…"
              value={qInput}
              onChange={e => setQInput(e.target.value)}
              style={{ width: 200, padding: "8px 14px", fontSize: 13 }}
            />
          </div>
        </div>

        {loading ? (
          <div className="card empty"><div className="muted">Carregando releases…</div></div>
        ) : activeGroups.length === 0 ? (
          <div className="card empty">
            <FileText size={34} />
            <div className="t">
              {tab === "queue" ? "Nenhuma release na fila" : tab === "published" ? "Nenhuma release publicado" : "Nenhuma release arquivado"}
            </div>
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 40, paddingBottom: 64 }}>
            {activeGroups.map(group => (
              <div key={group.key}>
                <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
                  <span style={{ fontSize: 14, fontWeight: 700, color: "#1a1a1a", whiteSpace: "nowrap" }}>{group.label}</span>
                  <span style={{ fontSize: 12, color: "#bbb", whiteSpace: "nowrap" }}>{group.items.length} release{group.items.length !== 1 ? "s" : ""}</span>
                  <div style={{ flex: 1, height: 1, background: "#e8e8e8" }} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {group.items.map(r => (
                    <ReleaseCard
                      key={r.id}
                      r={r}
                      expanded={expanded}
                      setExpanded={setExpanded}
                      selected={selected}
                      toggleSelect={toggleSelect}
                      onSaved={load}
                      onDeleted={() => { setExpanded(null); load(); }}
                      onArchived={() => { setExpanded(null); load(); }}
                      onUnpublished={() => { setExpanded(null); load(); }}
                    />
                  ))}
                </div>
              </div>
            ))}
            {hasMore && (
              <div style={{ display: "flex", justifyContent: "center", paddingBottom: 16 }}>
                <button
                  onClick={loadMore}
                  disabled={loadingMore}
                  className="btn btn-ghost"
                  style={{ gap: 8, minWidth: 160 }}
                >
                  {loadingMore
                    ? <><RefreshCw size={14} style={{ animation: "spin 1s linear infinite" }} /> Carregando…</>
                    : "Carregar mais"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
