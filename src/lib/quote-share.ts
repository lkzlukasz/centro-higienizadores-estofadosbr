"use client";
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { dateBR, money } from "./format";
import { MODE_LABEL, type PricingMode } from "./quote-calc";

export interface QuoteForShare {
  number: number; quote_date: string; valid_until: string | null; client_name: string; client_phone: string | null;
  client_address: string | null; subtotal: number; discount_amount: number; travel_fee: number; total: number; notes: string | null;
  items: { description: string; pricing_mode: PricingMode; quantity: number; seats: number | null; width_m: number | null;
    length_m: number | null; cushions: number; size_label: string | null; line_total: number }[];
}
export interface Business { name: string; phone?: string | null; document?: string | null; footer?: string | null }

function itemDetail(i: QuoteForShare["items"][number]) {
  const parts: string[] = [];
  if (i.size_label) parts.push(i.size_label);
  if (i.pricing_mode === "seat" && i.seats) parts.push(`${i.seats} lugares`);
  if (i.pricing_mode === "m2" && i.width_m && i.length_m) parts.push(`${i.width_m} × ${i.length_m} m`);
  if (i.cushions) parts.push(`${i.cushions} almofadas`);
  return parts.join(" · ");
}

export function buildQuotePdf(q: QuoteForShare, biz: Business) {
  const doc = new jsPDF({ unit: "mm", format: "a4" });
  const W = doc.internal.pageSize.getWidth();
  doc.setFillColor(10, 26, 51); doc.rect(0, 0, W, 34, "F");
  doc.setFillColor(244, 115, 22); doc.rect(0, 34, W, 1.5, "F");
  doc.setTextColor(255, 255, 255); doc.setFont("helvetica", "bold"); doc.setFontSize(16);
  doc.text(biz.name || "Orçamento", 14, 15);
  doc.setFont("helvetica", "normal"); doc.setFontSize(9);
  doc.text([biz.phone ? `WhatsApp: ${biz.phone}` : "", biz.document ? `CNPJ/CPF: ${biz.document}` : ""].filter(Boolean).join("   "), 14, 22);
  doc.setFont("helvetica", "bold"); doc.setFontSize(13);
  doc.text(`ORÇAMENTO Nº ${q.number}`, W - 14, 15, { align: "right" });
  doc.setFont("helvetica", "normal"); doc.setFontSize(9);
  doc.text(`Data: ${dateBR(q.quote_date)}${q.valid_until ? `   Válido até: ${dateBR(q.valid_until)}` : ""}`, W - 14, 22, { align: "right" });

  doc.setTextColor(15, 37, 71); doc.setFont("helvetica", "bold"); doc.setFontSize(10);
  doc.text("Cliente", 14, 46);
  doc.setFont("helvetica", "normal"); doc.setTextColor(51, 65, 85);
  const clientLines = [q.client_name, q.client_phone, q.client_address].filter(Boolean) as string[];
  doc.text(clientLines, 14, 52);

  autoTable(doc, {
    startY: 52 + clientLines.length * 5 + 4,
    head: [["Item", "Detalhes", "Qtd.", "Valor"]],
    body: q.items.map((i) => [i.description, itemDetail(i) || MODE_LABEL[i.pricing_mode], String(i.quantity), money(i.line_total)]),
    styles: { fontSize: 9, cellPadding: 2.5 },
    headStyles: { fillColor: [15, 37, 71], textColor: 255 },
    columnStyles: { 2: { halign: "center", cellWidth: 16 }, 3: { halign: "right", cellWidth: 32 } },
    alternateRowStyles: { fillColor: [242, 245, 250] },
    didParseCell: (d) => { if (d.section === "head" && d.column.index >= 2) d.cell.styles.halign = d.column.index === 2 ? "center" : "right"; },
  });
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let y = (doc as any).lastAutoTable.finalY + 8;
  const row = (label: string, value: string, bold = false) => {
    doc.setFont("helvetica", bold ? "bold" : "normal"); doc.setFontSize(bold ? 12 : 10);
    doc.text(label, W - 60, y); doc.text(value, W - 14, y, { align: "right" }); y += bold ? 8 : 6;
  };
  doc.setTextColor(51, 65, 85);
  row("Subtotal", money(q.subtotal));
  if (Number(q.discount_amount) > 0) row("Desconto", `- ${money(q.discount_amount)}`);
  if (Number(q.travel_fee) > 0) row("Deslocamento", money(q.travel_fee));
  doc.setDrawColor(226, 232, 240); doc.line(W - 60, y - 3, W - 14, y - 3); y += 2;
  doc.setTextColor(224, 97, 14); row("TOTAL", money(q.total), true);

  if (q.notes) {
    doc.setTextColor(15, 37, 71); doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.text("Observações", 14, y + 4);
    doc.setFont("helvetica", "normal"); doc.setTextColor(51, 65, 85); doc.setFontSize(9);
    doc.text(doc.splitTextToSize(q.notes, W - 28), 14, y + 10);
  }
  if (biz.footer) {
    doc.setFontSize(8); doc.setTextColor(100, 116, 139);
    doc.text(doc.splitTextToSize(biz.footer, W - 28), 14, doc.internal.pageSize.getHeight() - 14);
  }
  return doc;
}

export function whatsappText(q: QuoteForShare, biz: Business) {
  const lines = [
    `*Orçamento nº ${q.number}${biz.name ? ` · ${biz.name}` : ""}*`,
    `Cliente: ${q.client_name}`, "",
    ...q.items.map((i) => `• ${i.quantity}× ${i.description}${itemDetail(i) ? ` (${itemDetail(i)})` : ""}: ${money(i.line_total)}`),
    "", `Subtotal: ${money(q.subtotal)}`,
    ...(Number(q.discount_amount) > 0 ? [`Desconto: -${money(q.discount_amount)}`] : []),
    ...(Number(q.travel_fee) > 0 ? [`Deslocamento: ${money(q.travel_fee)}`] : []),
    `*Total: ${money(q.total)}*`,
    ...(q.valid_until ? [`Válido até ${dateBR(q.valid_until)}`] : []),
    ...(q.notes ? ["", q.notes] : []),
  ];
  return lines.join("\n");
}

export function whatsappLink(phone: string | null | undefined, text: string) {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (digits && digits.length <= 11) digits = "55" + digits;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
