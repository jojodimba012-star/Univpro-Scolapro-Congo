import jsPDF from 'jspdf';
import {formatCDF, formatDateFR, formatUSD, isMobileMoneyMethod} from './currency';
import type {
  RDCClass,
  RDCExamPeriod,
  RDCSchool,
  RDCStudent,
  RDCTransaction,
} from './types';

function pdfSafe(text: string): string {
  return text.replace(/\u202f/g, ' ').replace(/\u00a0/g, ' ');
}

function drawScolaRDCLogoPDF(doc: jsPDF, x: number, y: number, w = 28, h = 28): void {
  // Fond blanc arrondi
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(215, 225, 238);
  doc.roundedRect(x, y, w, h, 2.5, 2.5, 'FD');

  const cx = x + w / 2;
  const s = w / 28; // Facteur d'échelle

  // Chapeau de diplômé bleu & jaune
  doc.setFillColor(11, 94, 215);
  doc.rect(cx - 3.6 * s, y + 6.2 * s, 7.2 * s, 2.4 * s, 'F');
  doc.setFillColor(247, 198, 0);
  doc.rect(cx - 3.6 * s, y + 8.0 * s, 7.2 * s, 0.8 * s, 'F');

  // Losange supérieur du chapeau
  doc.setFillColor(0, 102, 204);
  doc.triangle(cx, y + 2.4 * s, cx + 7.2 * s, y + 5.4 * s, cx - 7.2 * s, y + 5.4 * s, 'F');
  doc.triangle(cx, y + 7.4 * s, cx + 7.2 * s, y + 5.4 * s, cx - 7.2 * s, y + 5.4 * s, 'F');

  // Gland jaune
  doc.setDrawColor(247, 198, 0);
  doc.setLineWidth(0.55 * s);
  doc.line(cx + 5.8 * s, y + 5.5 * s, cx + 5.8 * s, y + 9.2 * s);
  doc.setFillColor(247, 198, 0);
  doc.circle(cx, y + 5.4 * s, 0.65 * s, 'F');

  // Livre ouvert bleu
  doc.setFillColor(8, 66, 152);
  doc.rect(cx - 7.4 * s, y + 10.6 * s, 14.8 * s, 4.4 * s, 'F');
  doc.setFillColor(232, 242, 255);
  doc.rect(cx - 6.7 * s, y + 11.1 * s, 6.2 * s, 3.2 * s, 'F');
  doc.setFillColor(255, 255, 255);
  doc.rect(cx + 0.5 * s, y + 11.1 * s, 6.2 * s, 3.2 * s, 'F');

  // Texte "ScolaRDC" en bleu
  doc.setTextColor(0, 82, 180);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(5.8 * s);
  doc.text('ScolaRDC', cx, y + 19.6 * s, {align: 'center'});

  // Texte "GESTION SCOLAIRE" en rouge
  doc.setTextColor(211, 18, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(2.05 * s);
  doc.text('GESTION SCOLAIRE', cx, y + 22.1 * s, {align: 'center'});

  // Étoile jaune en dessous
  doc.setFillColor(247, 198, 0);
  doc.triangle(cx, y + 23.0 * s, cx + 1.3 * s, y + 25.8 * s, cx - 1.3 * s, y + 25.8 * s, 'F');
  doc.triangle(cx, y + 26.4 * s, cx + 1.8 * s, y + 24.3 * s, cx - 1.8 * s, y + 24.3 * s, 'F');
}

export function generateRDCReceiptPDF(
  school: RDCSchool,
  tx: RDCTransaction,
  student?: RDCStudent,
  cls?: RDCClass
): void {
  const doc = new jsPDF({unit: 'mm', format: 'a4'});

  // Bandeau ScolaRDC (Vert émeraude foncé #0B6B4A + Jaune doré #F2B705)
  doc.setFillColor(11, 107, 74);
  doc.rect(0, 0, 210, 42, 'F');
  doc.setFillColor(242, 183, 5);
  doc.rect(0, 42, 210, 3.5, 'F');

  drawScolaRDCLogoPDF(doc, 16, 7, 28, 28);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('ScolaRDC', 49, 16);

  doc.setTextColor(242, 183, 5);
  doc.setFontSize(13);
  doc.text(pdfSafe(school.name), 49, 24);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(225, 245, 236);
  doc.text(pdfSafe(`${school.address} · Tel : ${school.phone}`), 49, 31);
  doc.text(pdfSafe('République Démocratique du Congo — Reçu Officiel de Paiement'), 49, 37);

  doc.setTextColor(11, 107, 74);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text('REÇU DE PAIEMENT', 16, 58);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(pdfSafe(`N° Reçu : ${tx.receiptNumber}`), 16, 66);
  doc.text(pdfSafe(`Date : ${formatDateFR(tx.date)}`), 140, 66);

  // Encadré élève / objet
  doc.setFillColor(244, 247, 251);
  doc.setDrawColor(215, 225, 238);
  doc.roundedRect(16, 72, 178, student ? 38 : 26, 3, 3, 'FD');

  let y = 80;
  if (student) {
    doc.setFont('helvetica', 'bold');
    doc.text(
      pdfSafe(`Élève / Étudiant : ${student.lastName.toUpperCase()} ${student.firstName}`),
      22,
      y
    );
    y += 7;
    doc.setFont('helvetica', 'normal');
    doc.text(pdfSafe(`Matricule : ${student.matricule}`), 22, y);
    doc.text(pdfSafe(`Classe / Filière : ${cls?.name ?? '—'}`), 100, y);
    y += 7;
  }
  doc.setFont('helvetica', 'normal');
  doc.text(pdfSafe(`Catégorie : ${tx.category}${tx.trimester ? ` (${tx.trimester})` : ''}`), 22, y);
  y += 7;
  doc.text(pdfSafe(`Motif : ${tx.description}`), 22, y);

  // Encadré montants double devise USD / CDF
  const boxY = student ? 118 : 106;
  doc.setFillColor(11, 107, 74);
  doc.roundedRect(16, boxY, 178, 30, 3, 3, 'F');
  doc.setTextColor(242, 183, 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('MONTANT PAYÉ (DOUBLE DEVISE)', 22, boxY + 9);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(16);
  doc.text(
    pdfSafe(`${formatUSD(tx.amountUSD)}   /   ${formatCDF(tx.amountCDF)}`),
    22,
    boxY + 19
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(225, 245, 236);
  doc.text(
    pdfSafe(
      `Payé en ${tx.paidCurrency} · Taux appliqué : 1 USD = ${Math.round(tx.exchangeRate).toLocaleString('fr-FR')} CDF`
    ),
    22,
    boxY + 26
  );

  // Mode de paiement & Mobile Money
  const payY = boxY + 40;
  doc.setTextColor(11, 107, 74);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Détails du règlement', 16, payY);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(pdfSafe(`Mode de paiement : ${tx.paymentMethod}`), 16, payY + 8);
  if (isMobileMoneyMethod(tx.paymentMethod)) {
    doc.text(pdfSafe(`Téléphone du payeur : ${tx.payerPhone || 'Non renseigné'}`), 16, payY + 15);
    doc.setFont('helvetica', 'bold');
    doc.text(
      pdfSafe(`Code de transaction : ${tx.transactionCode || 'Non renseigné'}`),
      16,
      payY + 22
    );
    doc.setFont('helvetica', 'normal');
  } else if (tx.payerPhone) {
    doc.text(pdfSafe(`Téléphone / Référence : ${tx.payerPhone}`), 16, payY + 15);
  }

  // Pied de page
  doc.setDrawColor(210, 220, 232);
  doc.line(16, 265, 194, 265);
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    pdfSafe(`ScolaRDC · ${school.shortName} (${school.city}, RDC) · Ce reçu fait foi de paiement.`),
    16,
    272
  );
  doc.text('Signature de la Comptabilité : ________________________', 112, 245);

  doc.save(`Recu-${tx.receiptNumber}.pdf`);
}

export interface RDCBulletinRow {
  subjectName: string;
  coefficient: number;
  devoir1: number;
  devoir2: number;
  examen: number;
  average: number;
}

export function generateRDCBulletinPDF(params: {
  school: RDCSchool;
  student: RDCStudent;
  cls: RDCClass;
  period: RDCExamPeriod;
  rows: RDCBulletinRow[];
  overallAverage: number;
}): void {
  const {school, student, cls, period, rows, overallAverage} = params;
  const doc = new jsPDF({unit: 'mm', format: 'a4'});

  doc.setFillColor(11, 107, 74);
  doc.rect(0, 0, 210, 38, 'F');
  doc.setFillColor(242, 183, 5);
  doc.rect(0, 38, 210, 3.5, 'F');

  drawScolaRDCLogoPDF(doc, 16, 6, 26, 26);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(pdfSafe(school.name), 47, 15);
  doc.setTextColor(225, 245, 236);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(pdfSafe(`${school.city} (${school.commune}), RDC · ${school.phone}`), 47, 22.5);
  doc.setTextColor(242, 183, 5);
  doc.setFont('helvetica', 'bold');
  doc.text(pdfSafe(`BULLETIN / RELEVÉ DE NOTES — ${period.toUpperCase()}`), 47, 30);

  doc.setTextColor(11, 107, 74);
  doc.setFontSize(11);
  doc.text(
    pdfSafe(`Élève / Étudiant : ${student.lastName.toUpperCase()} ${student.firstName}`),
    16,
    54
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(pdfSafe(`Matricule : ${student.matricule}`), 16, 61);
  doc.text(pdfSafe(`Classe / Filière : ${cls.name}`), 95, 61);
  doc.text(pdfSafe(`Année scolaire / académique : ${student.academicYear}`), 16, 68);

  let y = 80;
  doc.setFillColor(11, 107, 74);
  doc.rect(16, y, 178, 9, 'F');
  doc.setTextColor(242, 183, 5);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Matière / Cours', 20, y + 6);
  doc.text('Coeff', 100, y + 6);
  doc.text('Dev 1', 118, y + 6);
  doc.text('Dev 2', 136, y + 6);
  doc.text('Examen', 154, y + 6);
  doc.text('Moy /20', 175, y + 6);

  y += 12;
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'normal');
  rows.forEach((row) => {
    doc.text(pdfSafe(row.subjectName.slice(0, 34)), 20, y + 4);
    doc.text(String(row.coefficient), 102, y + 4);
    doc.text(row.devoir1.toFixed(1), 119, y + 4);
    doc.text(row.devoir2.toFixed(1), 137, y + 4);
    doc.text(row.examen.toFixed(1), 156, y + 4);
    doc.setFont('helvetica', 'bold');
    doc.text(row.average.toFixed(2), 176, y + 4);
    doc.setFont('helvetica', 'normal');
    doc.setDrawColor(226, 232, 240);
    doc.line(16, y + 7, 194, y + 7);
    y += 10;
  });

  const mention =
    overallAverage >= 16
      ? 'Grande Distinction'
      : overallAverage >= 14
      ? 'Distinction'
      : overallAverage >= 10
      ? 'Satisfaction / Validé'
      : 'Rattrapage / Insuffisant';

  doc.setFillColor(243, 245, 244);
  doc.roundedRect(16, y + 6, 178, 22, 3, 3, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(11, 107, 74);
  doc.text(pdfSafe(`Moyenne Générale : ${overallAverage.toFixed(2)} / 20`), 22, y + 16);
  doc.setTextColor(11, 107, 74);
  doc.text(pdfSafe(`Mention : ${mention}`), 118, y + 16);

  doc.save(`Bulletin-${student.matricule}-${period.replace(/\s+/g, '_')}.pdf`);
}
