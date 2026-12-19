import {jsPDF} from 'jspdf';
import type {School, SchoolClass, Student, TermPeriod, Transaction} from '../types';

export function formatFCFA(amount: number): string {
  return `${new Intl.NumberFormat('fr-FR').format(Math.round(amount))} FCFA`;
}

export function formatDateFR(isoDate: string): string {
  if (!isoDate) return '';
  const parts = isoDate.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  return isoDate;
}

export function generateReceiptPDF(
  school: School,
  transaction: Transaction,
  student?: Student,
  studentClass?: SchoolClass
) {
  const doc = new jsPDF({unit: 'mm', format: 'a4'});

  // En-tête Bleu nuit #0A1931
  doc.setFillColor(10, 25, 49);
  doc.rect(0, 0, 210, 42, 'F');

  // Bandeau Or #D4AF37
  doc.setFillColor(212, 175, 55);
  doc.rect(0, 42, 210, 2.5, 'F');

  doc.setTextColor(212, 175, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('UNIVPRO / SCOLAPRO — RÉPUBLIQUE DU CONGO', 15, 13);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(school.name, 15, 23, {maxWidth: 180});

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(210, 220, 235);
  doc.text(`${school.address} · Tél : ${school.phone}`, 15, 36);

  // Titre du reçu
  doc.setTextColor(10, 25, 49);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(
    transaction.type === 'recette'
      ? 'REÇU OFFICIEL DE PAIEMENT'
      : 'PIÈCE JUSTIFICATIVE DE DÉPENSE',
    15,
    60
  );

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(80, 90, 105);
  doc.text(`N° Pièce : ${transaction.receiptNumber}`, 15, 68);
  doc.text(`Date d'émission : ${formatDateFR(transaction.date)}`, 140, 68);

  // Encadré principal
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(0.6);
  doc.roundedRect(15, 75, 180, 74, 3, 3);

  let y = 86;
  const line = (label: string, value: string, boldValue = false) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 110, 125);
    doc.text(label, 22, y);
    doc.setFont('helvetica', boldValue ? 'bold' : 'normal');
    doc.setTextColor(10, 25, 49);
    doc.text(value, 80, y, {maxWidth: 108});
    y += 10;
  };

  line('Établissement :', `${school.shortName} (${school.city})`);
  line('Catégorie :', transaction.category);
  line('Libellé :', transaction.description);
  if (student) {
    line(
      'Élève / Étudiant :',
      `${student.lastName.toUpperCase()} ${student.firstName} (${student.matricule})`,
      true
    );
    if (studentClass) {
      line('Classe / Filière :', studentClass.name);
    }
  }
  line('Mode de règlement :', transaction.paymentMethod);

  // Bloc Montant mis en valeur
  doc.setFillColor(246, 248, 252);
  doc.rect(15, 156, 180, 24, 'F');
  doc.setDrawColor(10, 25, 49);
  doc.rect(15, 156, 180, 24);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(10, 25, 49);
  doc.text('MONTANT TOTAL :', 22, 170);

  doc.setFontSize(16);
  doc.setTextColor(10, 25, 49);
  doc.text(formatFCFA(transaction.amount), 188, 170, {align: 'right'});

  if (student) {
    const remaining = Math.max(0, student.totalFeeDue - student.totalFeePaid);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(70, 80, 95);
    doc.text(
      `Situation scolarité — Payé : ${formatFCFA(student.totalFeePaid)} / Dû : ${formatFCFA(student.totalFeeDue)} | Reste à payer : ${formatFCFA(remaining)}`,
      15,
      192
    );
  }

  // Signatures
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(10, 25, 49);
  doc.text('Le Comptable / Caissier', 30, 220);
  doc.text('La Direction', 145, 220);

  doc.setDrawColor(180, 190, 205);
  doc.line(25, 242, 85, 242);
  doc.line(130, 242, 190, 242);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(120, 130, 145);
  doc.text(
    `Document généré électroniquement par UnivPro / ScolaPro — ${school.email}`,
    105,
    275,
    {align: 'center'}
  );

  doc.save(`Recu_${transaction.receiptNumber}.pdf`);
}

export function generateRegistrationReceiptPDF(
  school: School,
  transaction: Transaction,
  student: Student,
  studentClass: SchoolClass | undefined,
  feeSummary: {
    due: number;
    paid: number;
    remaining: number;
    isValidated: boolean;
  }
) {
  const doc = new jsPDF({unit: 'mm', format: 'a4'});
  const displaySchoolName = student.establishmentName?.trim() || school.name;

  // En-tête Bleu nuit #0A1931
  doc.setFillColor(10, 25, 49);
  doc.rect(0, 0, 210, 44, 'F');

  // Bandeau Or #D4AF37
  doc.setFillColor(212, 175, 55);
  doc.rect(0, 44, 210, 3, 'F');

  doc.setTextColor(212, 175, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('UNIVPRO / SCOLAPRO — RÉPUBLIQUE DU CONGO', 15, 13);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(15);
  doc.text(displaySchoolName, 15, 24, {maxWidth: 180});

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(210, 220, 235);
  doc.text(`${school.address} · Tél : ${school.phone}`, 15, 37);

  // Titre du reçu spécifique aux Frais d'Inscription
  doc.setTextColor(10, 25, 49);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text("REÇU DE FRAIS D'INSCRIPTION", 15, 62);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(80, 90, 105);
  doc.text(`N° Reçu : ${transaction.receiptNumber}`, 15, 70);
  doc.text(`Date : ${formatDateFR(transaction.date)}`, 145, 70);

  // Encadré principal
  doc.setDrawColor(212, 175, 55);
  doc.setLineWidth(0.7);
  doc.roundedRect(15, 78, 180, 82, 3, 3);

  let y = 90;
  const line = (label: string, value: string, boldValue = false) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10.5);
    doc.setTextColor(95, 105, 120);
    doc.text(label, 22, y);
    doc.setFont('helvetica', boldValue ? 'bold' : 'normal');
    doc.setTextColor(10, 25, 49);
    doc.text(value, 82, y, {maxWidth: 105});
    y += 11;
  };

  line("Nom de l'école :", displaySchoolName, true);
  line('Objet du paiement :', "Frais d'Inscription", true);
  line(
    "Nom de l'élève :",
    `${student.lastName.toUpperCase()} ${student.firstName} (${student.matricule})`,
    true
  );
  line('Classe / Filière :', studentClass?.name ?? 'Non définie', false);
  line('Date du paiement :', formatDateFR(transaction.date), false);
  line('Mode de règlement :', transaction.paymentMethod, false);
  line(
    'Statut inscription :',
    feeSummary.isValidated
      ? 'Inscription Validée (Élève Actif)'
      : 'Paiement partiel — En attente de solde',
    true
  );

  // Bloc Montant payé
  doc.setFillColor(246, 248, 252);
  doc.rect(15, 168, 180, 26, 'F');
  doc.setDrawColor(10, 25, 49);
  doc.rect(15, 168, 180, 26);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(10, 25, 49);
  doc.text("MONTANT PAYÉ (FRAIS D'INSCRIPTION) :", 22, 184);

  doc.setFontSize(16);
  doc.setTextColor(10, 25, 49);
  doc.text(formatFCFA(transaction.amount), 188, 184, {align: 'right'});

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(70, 80, 95);
  doc.text(
    `Fiche d'inscription — Total dû : ${formatFCFA(feeSummary.due)} | Total payé : ${formatFCFA(feeSummary.paid)} | Reste à payer : ${formatFCFA(feeSummary.remaining)}`,
    15,
    206
  );

  // Signatures
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(10, 25, 49);
  doc.text('La Comptabilité / Caisse', 30, 228);
  doc.text('La Direction', 145, 228);

  doc.setDrawColor(180, 190, 205);
  doc.line(25, 250, 85, 250);
  doc.line(130, 250, 190, 250);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(120, 130, 145);
  doc.text(
    `Reçu officiel de Frais d'Inscription — Séparé des frais de scolarité mensuels — ${school.email}`,
    105,
    276,
    {align: 'center'}
  );

  doc.save(`Recu_Inscription_${transaction.receiptNumber}.pdf`);
}

export interface BulletinRow {
  subjectName: string;
  coefficient: number;
  devoir1: number;
  devoir2: number;
  composition: number;
  average: number;
  appreciation: string;
}

export function getAppreciation(avg: number): string {
  if (avg >= 16) return 'Très Bien';
  if (avg >= 14) return 'Bien';
  if (avg >= 12) return 'Assez Bien';
  if (avg >= 10) return 'Passable';
  if (avg >= 8) return 'Insuffisant';
  return 'Faible';
}

export function getLmdMention(avg: number): 'Validé' | 'Rattrapage' | 'Échoué' {
  if (avg >= 10) return 'Validé';
  if (avg >= 7) return 'Rattrapage';
  return 'Échoué';
}

export function generateBulletinPDF(params: {
  school: School;
  student: Student;
  studentClass: SchoolClass;
  term: TermPeriod;
  rows: BulletinRow[];
  overallAverage: number;
  rank: number;
  classSize: number;
  isUniversity?: boolean;
  semester1Average?: number | null;
  semester2Average?: number | null;
  lmdMention?: 'Validé' | 'Rattrapage' | 'Échoué';
}) {
  const {
    school,
    student,
    studentClass,
    term,
    rows,
    overallAverage,
    rank,
    classSize,
    isUniversity = false,
    semester1Average = null,
    semester2Average = null,
    lmdMention,
  } = params;

  const doc = new jsPDF({unit: 'mm', format: 'a4'});

  // Header
  doc.setFillColor(10, 25, 49);
  doc.rect(0, 0, 210, 40, 'F');
  doc.setFillColor(212, 175, 55);
  doc.rect(0, 40, 210, 2.5, 'F');

  doc.setTextColor(212, 175, 55);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('RÉPUBLIQUE DU CONGO — UNIVPRO / SCOLAPRO', 15, 11);

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(14);
  doc.text(school.name, 15, 21, {maxWidth: 180});

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(210, 220, 235);
  doc.text(`${school.address} · ${school.phone}`, 15, 34);

  // Title
  doc.setTextColor(10, 25, 49);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(
    isUniversity
      ? `RELEVÉ DE NOTES LMD — ${term.toUpperCase()}`
      : `BULLETIN DE NOTES — ${term.toUpperCase()}`,
    105,
    54,
    {align: 'center'}
  );

  // Student info box
  doc.setFillColor(246, 248, 252);
  doc.setDrawColor(212, 175, 55);
  doc.roundedRect(15, 60, 180, 26, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(10, 25, 49);
  doc.text(
    `${isUniversity ? 'Étudiant' : 'Élève'} : ${student.lastName.toUpperCase()} ${student.firstName}`,
    20,
    69
  );
  doc.text(`Matricule : ${student.matricule}`, 135, 69);

  doc.setFont('helvetica', 'normal');
  doc.text(`Classe : ${studentClass.name} (${studentClass.level})`, 20, 78);
  doc.text(
    `${isUniversity ? 'Année académique' : 'Année scolaire'} : ${student.academicYear ?? '2026 - 2027'}`,
    135,
    78
  );

  // Table header
  let y = 96;
  doc.setFillColor(10, 25, 49);
  doc.rect(15, y, 180, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('Matière', 18, y + 6);
  doc.text('Coeff', 82, y + 6, {align: 'center'});
  doc.text('Dev. 1', 98, y + 6, {align: 'center'});
  doc.text('Dev. 2', 114, y + 6, {align: 'center'});
  doc.text('Comp.', 130, y + 6, {align: 'center'});
  doc.text('Moy./20', 148, y + 6, {align: 'center'});
  doc.text('Appréciation', 162, y + 6);

  y += 9;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);

  rows.forEach((row, idx) => {
    if (y > 245) {
      doc.addPage();
      y = 20;
    }
    if (idx % 2 === 0) {
      doc.setFillColor(250, 251, 253);
      doc.rect(15, y, 180, 8.5, 'F');
    }
    doc.setDrawColor(225, 230, 238);
    doc.line(15, y + 8.5, 195, y + 8.5);

    doc.setTextColor(10, 25, 49);
    doc.text(row.subjectName, 18, y + 5.8, {maxWidth: 58});
    doc.text(String(row.coefficient), 82, y + 5.8, {align: 'center'});
    doc.text(row.devoir1.toFixed(1), 98, y + 5.8, {align: 'center'});
    doc.text(row.devoir2.toFixed(1), 114, y + 5.8, {align: 'center'});
    doc.text(row.composition.toFixed(1), 130, y + 5.8, {align: 'center'});

    doc.setFont('helvetica', 'bold');
    doc.text(row.average.toFixed(2), 148, y + 5.8, {align: 'center'});
    doc.setFont('helvetica', 'normal');
    doc.text(row.appreciation, 162, y + 5.8);
    y += 8.5;
  });

  // Summary box
  y += 8;
  doc.setFillColor(10, 25, 49);
  doc.roundedRect(15, y, 180, isUniversity ? 30 : 24, 2, 2, 'F');

  if (isUniversity) {
    const mention = lmdMention ?? getLmdMention(overallAverage);
    doc.setTextColor(212, 175, 55);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.text('SEMESTRE 1', 22, y + 9);
    doc.text('SEMESTRE 2', 64, y + 9);
    doc.text('MOYENNE GÉNÉRALE', 106, y + 9);
    doc.text('MENTION LMD', 188, y + 9, {align: 'right'});

    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.text(
      semester1Average !== null ? `${semester1Average.toFixed(2)} / 20` : '— / 20',
      22,
      y + 20
    );
    doc.text(
      semester2Average !== null ? `${semester2Average.toFixed(2)} / 20` : '— / 20',
      64,
      y + 20
    );
    doc.text(`${overallAverage.toFixed(2)} / 20`, 106, y + 20);
    doc.setTextColor(212, 175, 55);
    doc.text(mention.toUpperCase(), 188, y + 20, {align: 'right'});
    y += 6;
  } else {
    doc.setTextColor(212, 175, 55);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('MOYENNE GÉNÉRALE', 22, y + 10);
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(16);
    doc.text(`${overallAverage.toFixed(2)} / 20`, 22, y + 19);

    doc.setFontSize(10);
    doc.setTextColor(212, 175, 55);
    doc.text('RANG', 105, y + 10, {align: 'center'});
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(13);
    doc.text(`${rank}${rank === 1 ? 'er' : 'ème'} / ${classSize}`, 105, y + 19, {
      align: 'center',
    });

    doc.setFontSize(10);
    doc.setTextColor(212, 175, 55);
    doc.text('APPRÉCIATION DU CONSEIL', 188, y + 10, {align: 'right'});
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(12);
    doc.text(
      overallAverage >= 10 ? `Admis(e) — ${getAppreciation(overallAverage)}` : 'Effort requis',
      188,
      y + 19,
      {align: 'right'}
    );
  }

  // Signatures
  y += 38;
  doc.setTextColor(10, 25, 49);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('Visa du Parent / Tuteur', 25, y);
  doc.text(
    isUniversity
      ? `Le Recteur (${school.directorName})`
      : `Le Directeur (${school.directorName})`,
    125,
    y
  );
  doc.setDrawColor(180, 190, 205);
  doc.line(25, y + 18, 80, y + 18);
  doc.line(125, y + 18, 190, y + 18);

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8);
  doc.setTextColor(120, 130, 145);
  doc.text(
    `Bulletin certifié UnivPro / ScolaPro — ${school.shortName}`,
    105,
    284,
    {align: 'center'}
  );

  doc.save(`Bulletin_${student.matricule}_${term.replace(/\s+/g, '_')}.pdf`);
}
