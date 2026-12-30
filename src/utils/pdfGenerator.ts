import { jsPDF } from 'jspdf';
import type {
  AttendanceRecord,
  BehaviorNote,
  GradeEntry,
  PaymentRecord,
  School,
  Student,
  Teacher,
} from '../types';
import { computeClassRanking, computeStudentAverage, formatFCFA } from './storage';

const BLUE: [number, number, number] = [15, 61, 138];
const ORANGE: [number, number, number] = [249, 115, 22];
const DARK: [number, number, number] = [15, 23, 42];
const MUTED: [number, number, number] = [100, 116, 139];
const GREEN: [number, number, number] = [22, 163, 74];
const RED: [number, number, number] = [220, 38, 38];

function drawCongoFlag(doc: jsPDF, x: number, y: number, w = 18, h = 11) {
  doc.setFillColor(0, 149, 67);
  doc.rect(x, y, w, h, 'F');
  doc.setFillColor(251, 222, 74);
  doc.triangle(x + w * 0.65, y, x + w, y, x + w * 0.35, y + h, 'F');
  doc.triangle(x + w, y, x + w, y + h * 0.05, x + w * 0.35, y + h, 'F');
  doc.setFillColor(220, 36, 31);
  doc.triangle(x + w, y, x + w, y + h, x + w * 0.35, y + h, 'F');
}

function drawSchoolHeader(doc: jsPDF, school: School, title: string, subtitle?: string) {
  const pw = doc.internal.pageSize.getWidth();
  // Bandeau bleu nuit
  doc.setFillColor(...BLUE);
  doc.rect(0, 0, pw, 36, 'F');
  // Ligne orange
  doc.setFillColor(...ORANGE);
  doc.rect(0, 36, pw, 2.5, 'F');

  drawCongoFlag(doc, pw - 32, 9, 18, 11);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.text(school.name.toUpperCase(), 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.text(`${school.address} — ${school.city}, République du Congo`, 14, 22);
  doc.text(`Tél : ${school.directorPhone}  |  ScolaPro Gestion Scolaire`, 14, 28);

  // Titre du document
  doc.setTextColor(...BLUE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(title, pw / 2, 50, { align: 'center' });

  if (subtitle) {
    doc.setTextColor(...MUTED);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.text(subtitle, pw / 2, 56, { align: 'center' });
  }
}

function drawOfficialStamp(doc: jsPDF, x: number, y: number, school: School) {
  doc.setDrawColor(...BLUE);
  doc.setLineWidth(0.7);
  doc.circle(x, y, 16, 'S');
  doc.setLineWidth(0.3);
  doc.circle(x, y, 13.5, 'S');
  doc.setTextColor(...BLUE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6);
  doc.text(school.name.toUpperCase().slice(0, 18), x, y - 4, { align: 'center' });
  doc.setTextColor(...ORANGE);
  doc.setFontSize(7.5);
  doc.text('OFFICIEL', x, y + 1, { align: 'center' });
  doc.setTextColor(...BLUE);
  doc.setFontSize(5.5);
  doc.text(school.city.toUpperCase(), x, y + 6, { align: 'center' });
}

function drawFooter(doc: jsPDF) {
  const pw = doc.internal.pageSize.getWidth();
  const ph = doc.internal.pageSize.getHeight();
  doc.setDrawColor(226, 232, 240);
  doc.line(14, ph - 16, pw - 14, ph - 16);
  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.text(
    `Généré par ScolaPro Congo le ${new Date().toLocaleDateString('fr-FR')} — Document authentifié numériquement`,
    pw / 2,
    ph - 10,
    { align: 'center' }
  );
}

/** 1. Bulletin de notes PDF avec classement */
export function generateBulletinPDF(
  school: School,
  student: Student,
  allStudents: Student[],
  grades: GradeEntry[],
  attendance: AttendanceRecord[]
) {
  const doc = new jsPDF();
  const pw = doc.internal.pageSize.getWidth();
  drawSchoolHeader(
    doc,
    school,
    'BULLETIN DE NOTES TRIMESTRIEL',
    `Année scolaire 2025-2026  •  Classe : ${student.className}  •  Matricule : ${student.matricule}`
  );

  const avg = computeStudentAverage(student.id, grades);
  const ranking = computeClassRanking(student.classId, allStudents, grades);
  const myRank = ranking.find((r) => r.student.id === student.id);
  const absCount = attendance.filter((a) => a.studentId === student.id && a.type === 'absent').length;
  const lateCount = attendance.filter((a) => a.studentId === student.id && a.type === 'retard').length;

  // Fiche élève
  doc.setFillColor(244, 247, 251);
  doc.roundedRect(14, 63, pw - 28, 22, 3, 3, 'F');
  doc.setTextColor(...DARK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`Élève : ${student.firstName} ${student.lastName}`, 20, 72);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Parent : ${student.parentName} (${student.parentPhone})`, 20, 79);
  doc.text(`Né(e) le : ${student.birthDate} à ${student.birthPlace}`, pw - 20, 72, { align: 'right' });
  doc.text(`Absences : ${absCount}  |  Retards : ${lateCount}`, pw - 20, 79, { align: 'right' });

  // Tableau des notes
  let y = 95;
  doc.setFillColor(...BLUE);
  doc.rect(14, y, pw - 28, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text('MATIÈRE', 18, y + 6);
  doc.text('TYPE', 72, y + 6);
  doc.text('NOTE / 20', 105, y + 6, { align: 'center' });
  doc.text('COEF', 128, y + 6, { align: 'center' });
  doc.text('TOTAL PTS', 152, y + 6, { align: 'center' });
  doc.text('APPRÉCIATION', 172, y + 6);

  y += 9;
  const studentGrades = grades.filter((g) => g.studentId === student.id);
  studentGrades.forEach((g, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, pw - 28, 9, 'F');
    }
    doc.setTextColor(...DARK);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.text(g.subject, 18, y + 6);
    doc.text(g.type, 72, y + 6);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(...(g.score >= 10 ? BLUE : RED));
    doc.text(g.score.toFixed(1), 105, y + 6, { align: 'center' });
    doc.setTextColor(...DARK);
    doc.setFont('helvetica', 'normal');
    doc.text(String(g.coef), 128, y + 6, { align: 'center' });
    doc.text((g.score * g.coef).toFixed(1), 152, y + 6, { align: 'center' });
    const app = g.score >= 16 ? 'Excellent' : g.score >= 14 ? 'Très bien' : g.score >= 12 ? 'Bien' : g.score >= 10 ? 'Passable' : 'À renforcer';
    doc.text(app, 172, y + 6);
    y += 9;
  });

  // Résumé moyenne & rang
  y += 8;
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(...BLUE);
  doc.roundedRect(14, y, pw - 28, 24, 3, 3, 'FD');
  doc.setTextColor(...BLUE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`MOYENNE GÉNÉRALE : ${avg.toFixed(2)} / 20`, 22, y + 10);
  doc.setTextColor(...ORANGE);
  doc.text(`CLASSEMENT : ${myRank ? myRank.rankLabel : '1er'} / ${ranking.length}`, pw - 22, y + 10, { align: 'right' });
  doc.setTextColor(...DARK);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const decision = avg >= 15 ? 'Tableau d’Honneur avec félicitations' : avg >= 12 ? 'Bon travail, continuez ainsi' : avg >= 10 ? 'Résultats encourageants' : 'Doit redoubler d’efforts';
  doc.text(`Appréciation du conseil de classe : ${decision}`, 22, y + 18);

  // Signature + tampon
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('Le Directeur', pw - 42, y + 42, { align: 'center' });
  doc.text(school.directorName, pw - 42, y + 68, { align: 'center' });
  drawOfficialStamp(doc, pw - 42, y + 54, school);

  doc.text('Visa des Parents', 42, y + 42, { align: 'center' });
  doc.setDrawColor(148, 163, 184);
  doc.rect(20, y + 46, 44, 18);

  drawFooter(doc);
  doc.save(`Bulletin_${student.firstName}_${student.lastName}_${student.className.replace(/\s+/g, '')}.pdf`);
}

/** 2. Reçu de paiement / Mobile Money PDF */
export function generateReceiptPDF(school: School, student: Student, payment: PaymentRecord) {
  const doc = new jsPDF({ format: 'a5', orientation: 'landscape' });
  const pw = doc.internal.pageSize.getWidth();
  drawSchoolHeader(doc, school, 'REÇU DE PAIEMENT OFFICIEL', `N° ${payment.receiptNo}  •  Statut : ${payment.status === 'paye' ? 'PAYÉ' : payment.status === 'partiel' ? 'PARTIEL' : 'EN ATTENTE'}`);

  doc.setFillColor(244, 247, 251);
  doc.roundedRect(14, 61, pw - 28, 46, 3, 3, 'F');

  doc.setTextColor(...DARK);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Élève :`, 20, 71);
  doc.setFont('helvetica', 'normal');
  doc.text(`${student.firstName} ${student.lastName} (${student.className} — ${student.matricule})`, 52, 71);

  doc.setFont('helvetica', 'bold');
  doc.text(`Objet :`, 20, 79);
  doc.setFont('helvetica', 'normal');
  doc.text(`${payment.monthLabel} (${payment.category.toUpperCase()})`, 52, 79);

  doc.setFont('helvetica', 'bold');
  doc.text(`Mode :`, 20, 87);
  doc.setFont('helvetica', 'normal');
  doc.text(`${payment.method}${payment.reference ? ` — Réf. ${payment.reference}` : ''}`, 52, 87);

  doc.setFont('helvetica', 'bold');
  doc.text(`Montant net :`, 20, 96);
  doc.setTextColor(...(payment.status === 'paye' ? GREEN : ORANGE));
  doc.setFontSize(12);
  doc.text(formatFCFA(payment.paidAmount || payment.amount), 52, 96);

  if (payment.discountPercent > 0) {
    doc.setFontSize(8.5);
    doc.setTextColor(...ORANGE);
    doc.text(`Réduction appliquée : -${payment.discountPercent}% (${payment.discountReason || 'Remise'})`, 20, 103);
  }

  drawOfficialStamp(doc, pw - 36, 123, school);
  doc.setTextColor(...DARK);
  doc.setFontSize(8.5);
  doc.text(`Date : ${payment.paidAt || new Date().toLocaleDateString('fr-FR')}`, 20, 120);
  doc.text('La Comptabilité / Le Secrétariat', pw - 36, 143, { align: 'center' });
  doc.save(`Recu_${payment.receiptNo}_${student.firstName}.pdf`);
}

/** 3. Carte d'élève PDF prête à imprimer et plastifier */
export function generateStudentCardPDF(school: School, student: Student) {
  const doc = new jsPDF({ format: [95, 62], orientation: 'landscape' });
  doc.setFillColor(...BLUE);
  doc.rect(0, 0, 95, 16, 'F');
  doc.setFillColor(...ORANGE);
  doc.rect(0, 16, 95, 1.8, 'F');
  drawCongoFlag(doc, 77, 3.5, 13, 8);

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text(school.name.toUpperCase(), 5, 7);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.2);
  doc.text(`CARTE D'ÉLÈVE • ANNÉE 2025-2026`, 5, 12);

  // Zone photo
  doc.setFillColor(241, 245, 249);
  doc.setDrawColor(...BLUE);
  doc.roundedRect(5, 21, 20, 25, 2, 2, 'FD');
  doc.setTextColor(...BLUE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`${student.firstName[0]}${student.lastName[0]}`, 15, 35, { align: 'center' });

  // Détails
  doc.setTextColor(...DARK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text(`${student.firstName} ${student.lastName}`, 29, 25);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  doc.text(`Classe : ${student.className}`, 29, 31);
  doc.text(`Matricule : ${student.matricule}`, 29, 36);
  doc.text(`Né(e) le : ${student.birthDate}`, 29, 41);
  doc.text(`Urgence : ${student.medical.emergencyPhone}`, 29, 46);
  doc.setTextColor(...RED);
  doc.setFont('helvetica', 'bold');
  doc.text(`Groupe sanguin : ${student.medical.bloodGroup}`, 5, 52);

  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(5.5);
  doc.text(`${school.city}, République du Congo — Carte scolaire officielle`, 5, 58);

  doc.save(`Carte_Eleve_${student.firstName}_${student.lastName}.pdf`);
}

/** 4. Certificat de scolarité officiel PDF */
export function generateSchoolCertificatePDF(school: School, student: Student) {
  const doc = new jsPDF();
  const pw = doc.internal.pageSize.getWidth();
  drawSchoolHeader(doc, school, 'CERTIFICAT DE SCOLARITÉ', `Réf. ${student.matricule}/SCOL/2026`);

  doc.setDrawColor(...BLUE);
  doc.setLineWidth(0.5);
  doc.roundedRect(14, 66, pw - 28, 128, 4, 4, 'S');

  doc.setTextColor(...DARK);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  const textLines = [
    `Je soussigné(e), ${school.directorName}, Directeur(trice) de`,
    `${school.name} (${school.city}, République du Congo), certifie par la présente que :`,
    '',
    `L’élève :  ${student.firstName.toUpperCase()} ${student.lastName.toUpperCase()}`,
    `Né(e) le : ${student.birthDate} à ${student.birthPlace}`,
    `Matricule : ${student.matricule}`,
    `Parent / Tuteur : ${student.parentName} (${student.parentPhone})`,
    '',
    `est régulièrement inscrit(e) dans notre établissement au titre de l’année`,
    `scolaire 2025-2026 en classe de : ${student.className}.`,
    '',
    `Le présent certificat lui est délivré pour servir et valoir ce que de droit.`,
  ];

  let y = 84;
  textLines.forEach((line, i) => {
    if (i === 3 || i === 9) {
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(...BLUE);
    } else {
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(...DARK);
    }
    doc.text(line, 24, y);
    y += 9;
  });

  doc.setTextColor(...DARK);
  doc.setFontSize(10.5);
  doc.text(`Fait à ${school.city}, le ${new Date().toLocaleDateString('fr-FR')}`, pw - 24, 212, { align: 'right' });
  doc.setFont('helvetica', 'bold');
  doc.text('Le Directeur', pw - 46, 224, { align: 'center' });
  drawOfficialStamp(doc, pw - 46, 242, school);
  doc.text(school.directorName, pw - 46, 263, { align: 'center' });

  drawFooter(doc);
  doc.save(`Certificat_Scolarite_${student.firstName}_${student.lastName}.pdf`);
}

/** 5. Certificat de bonne conduite PDF */
export function generateGoodConductPDF(
  school: School,
  student: Student,
  behaviorNotes: BehaviorNote[]
) {
  const doc = new jsPDF();
  const pw = doc.internal.pageSize.getWidth();
  drawSchoolHeader(doc, school, 'CERTIFICAT DE BONNE CONDUITE', 'Discipline & Vie Scolaire');

  const notes = behaviorNotes.filter((b) => b.studentId === student.id);
  const negatives = notes.filter((b) => b.type !== 'positif').length;
  const mention = negatives === 0 ? 'EXEMPLAIRE' : negatives <= 1 ? 'SATISFAISANTE' : 'À SURVEILLER';

  doc.setFillColor(239, 246, 255);
  doc.roundedRect(14, 68, pw - 28, 86, 4, 4, 'F');
  doc.setTextColor(...DARK);
  doc.setFontSize(11.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`La Direction de ${school.name} atteste que l’élève`, 24, 86);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(...BLUE);
  doc.setFontSize(15);
  doc.text(`${student.firstName} ${student.lastName} — Classe de ${student.className}`, 24, 98);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(...DARK);
  doc.setFontSize(11.5);
  doc.text(`a fait preuve d’une conduite et d’un respect du règlement intérieur jugés :`, 24, 112);

  doc.setFillColor(...(negatives === 0 ? GREEN : ORANGE));
  doc.roundedRect(24, 120, 74, 14, 3, 3, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(mention, 61, 129, { align: 'center' });

  doc.setTextColor(...MUTED);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Observations enregistrées : ${notes.length} note(s) de comportement (${negatives} avertissement(s)).`, 24, 145);

  drawOfficialStamp(doc, pw - 46, 185, school);
  doc.setTextColor(...DARK);
  doc.setFont('helvetica', 'bold');
  doc.text('La Direction & Vie Scolaire', pw - 46, 208, { align: 'center' });

  drawFooter(doc);
  doc.save(`Bonne_Conduite_${student.firstName}_${student.lastName}.pdf`);
}

/** 6. Fiche de paie enseignant PDF */
export function generatePayslipPDF(school: School, teacher: Teacher, monthLabel: string) {
  const doc = new jsPDF();
  const pw = doc.internal.pageSize.getWidth();
  drawSchoolHeader(doc, school, 'BULLETIN DE PAIE ENSEIGNANT', `Période : ${monthLabel}`);

  const net = Math.max(0, teacher.baseSalary - teacher.salaryAdvance);

  doc.setFillColor(244, 247, 251);
  doc.roundedRect(14, 65, pw - 28, 28, 3, 3, 'F');
  doc.setTextColor(...DARK);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`${teacher.title} ${teacher.firstName} ${teacher.lastName}`, 20, 75);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Matière : ${teacher.subject}`, 20, 82);
  doc.text(`Contact : ${teacher.phone}  |  ${teacher.email}`, 20, 89);

  let y = 106;
  doc.setFillColor(...BLUE);
  doc.rect(14, y, pw - 28, 10, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('RUBRIQUE', 20, y + 6.5);
  doc.text('MONTANT (FCFA)', pw - 20, y + 6.5, { align: 'right' });

  const rows: Array<[string, string, [number, number, number]]> = [
    ['Salaire mensuel brut de base', formatFCFA(teacher.baseSalary), DARK],
    ['Avance sur salaire déjà versée', `- ${formatFCFA(teacher.salaryAdvance)}`, RED],
    ['Cotisations / retenues diverses', '0 FCFA', MUTED],
  ];
  y += 10;
  rows.forEach(([label, val, color], i) => {
    if (i % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, pw - 28, 11, 'F');
    }
    doc.setTextColor(...DARK);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(label, 20, y + 7.2);
    doc.setTextColor(...color);
    doc.setFont('helvetica', 'bold');
    doc.text(val, pw - 20, y + 7.2, { align: 'right' });
    y += 11;
  });

  y += 4;
  doc.setFillColor(...ORANGE);
  doc.roundedRect(14, y, pw - 28, 14, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('NET À PAYER EN FCFA', 20, y + 9.2);
  doc.text(formatFCFA(net), pw - 20, y + 9.2, { align: 'right' });

  // Signatures
  doc.setTextColor(...DARK);
  doc.setFontSize(9.5);
  doc.text('Signature de l’Enseignant', 46, y + 36, { align: 'center' });
  doc.setDrawColor(148, 163, 184);
  doc.rect(20, y + 40, 52, 22);

  doc.text('Le Directeur / Comptable', pw - 46, y + 36, { align: 'center' });
  drawOfficialStamp(doc, pw - 46, y + 51, school);

  drawFooter(doc);
  doc.save(`Fiche_Paie_${teacher.firstName}_${teacher.lastName}_${monthLabel.replace(/\s+/g, '_')}.pdf`);
}

/** 7. Livret scolaire de fin d'année PDF */
export function generateLivretScolairePDF(
  school: School,
  student: Student,
  grades: GradeEntry[],
  behaviorNotes: BehaviorNote[],
  attendance: AttendanceRecord[]
) {
  const doc = new jsPDF();
  const pw = doc.internal.pageSize.getWidth();
  drawSchoolHeader(
    doc,
    school,
    'LIVRET SCOLAIRE ANNUEL',
    `Parcours académique et bilan complet — ${student.firstName} ${student.lastName}`
  );

  let y = 66;
  doc.setTextColor(...BLUE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. HISTORIQUE DE PROGRESSION (PARCOURS)', 14, y);
  y += 6;

  doc.setFillColor(...BLUE);
  doc.rect(14, y, pw - 28, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8.5);
  doc.text('ANNÉE', 20, y + 5.5);
  doc.text('CLASSE', 52, y + 5.5);
  doc.text('MOYENNE', 98, y + 5.5);
  doc.text('RANG', 132, y + 5.5);
  doc.text('DÉCISION', 158, y + 5.5);
  y += 8;

  student.history.forEach((h, i) => {
    if (i % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, pw - 28, 8, 'F');
    }
    doc.setTextColor(...DARK);
    doc.setFont('helvetica', 'normal');
    doc.text(h.year, 20, y + 5.5);
    doc.text(h.className, 52, y + 5.5);
    doc.text(`${h.average.toFixed(1)} / 20`, 98, y + 5.5);
    doc.text(h.rank, 132, y + 5.5);
    doc.text(h.decision, 158, y + 5.5);
    y += 8;
  });

  y += 10;
  doc.setTextColor(...BLUE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. BILAN DE L’ANNÉE EN COURS', 14, y);
  y += 8;

  const avg = computeStudentAverage(student.id, grades);
  const abs = attendance.filter((a) => a.studentId === student.id && a.type === 'absent').length;
  const ret = attendance.filter((a) => a.studentId === student.id && a.type === 'retard').length;
  const beh = behaviorNotes.filter((b) => b.studentId === student.id);

  doc.setFillColor(244, 247, 251);
  doc.roundedRect(14, y, pw - 28, 26, 3, 3, 'F');
  doc.setTextColor(...DARK);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'bold');
  doc.text(`Moyenne actuelle : ${avg.toFixed(2)} / 20`, 20, y + 10);
  doc.text(`Absences : ${abs}   |   Retards : ${ret}`, 20, y + 19);
  doc.setTextColor(...(avg >= 10 ? GREEN : RED));
  doc.text(avg >= 10 ? 'DÉCISION : ADMIS(E) EN CLASSE SUPÉRIEURE' : 'DÉCISION : À CONSOLIDER', pw - 20, y + 15, { align: 'right' });

  y += 38;
  doc.setTextColor(...BLUE);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. OBSERVATIONS & COMPORTEMENT', 14, y);
  y += 8;
  doc.setTextColor(...DARK);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  if (beh.length === 0) {
    doc.text('Aucune observation particulière — bon comportement général.', 18, y);
  } else {
    beh.forEach((b) => {
      doc.text(`• [${b.date}] ${b.note} (${b.author})`, 18, y);
      y += 7;
    });
  }

  drawOfficialStamp(doc, pw - 46, 240, school);
  doc.setFont('helvetica', 'bold');
  doc.text('Le Directeur', pw - 46, 262, { align: 'center' });
  drawFooter(doc);
  doc.save(`Livret_Scolaire_${student.firstName}_${student.lastName}.pdf`);
}

/** 8. Liste des candidats BEPC / BAC PDF */
export function generateExamListPDF(
  school: School,
  exam: 'BEPC' | 'BAC',
  candidates: Student[]
) {
  const doc = new jsPDF();
  const pw = doc.internal.pageSize.getWidth();
  drawSchoolHeader(
    doc,
    school,
    `LISTE OFFICIELLE DES CANDIDATS AU ${exam}`,
    `Session 2026  •  Effectif total : ${candidates.length} candidat(s)  •  Dossier Inspection`
  );

  let y = 66;
  doc.setFillColor(...BLUE);
  doc.rect(14, y, pw - 28, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.text('N°', 18, y + 6);
  doc.text('MATRICULE', 28, y + 6);
  doc.text('NOM & PRÉNOM', 64, y + 6);
  doc.text('DATE NAISS.', 120, y + 6);
  doc.text('CLASSE', 152, y + 6);
  doc.text('TÉL. PARENT', 174, y + 6);
  y += 9;

  candidates.forEach((c, idx) => {
    if (idx % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(14, y, pw - 28, 8.5, 'F');
    }
    doc.setTextColor(...DARK);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(String(idx + 1), 18, y + 5.8);
    doc.text(c.matricule, 28, y + 5.8);
    doc.setFont('helvetica', 'bold');
    doc.text(`${c.lastName.toUpperCase()} ${c.firstName}`, 64, y + 5.8);
    doc.setFont('helvetica', 'normal');
    doc.text(c.birthDate, 120, y + 5.8);
    doc.text(c.className, 152, y + 5.8);
    doc.text(c.parentPhone.slice(-11), 174, y + 5.8);
    y += 8.5;
  });

  drawOfficialStamp(doc, pw - 46, Math.min(245, y + 36), school);
  doc.setFont('helvetica', 'bold');
  doc.text('Visa de la Direction', pw - 46, Math.min(266, y + 57), { align: 'center' });
  drawFooter(doc);
  doc.save(`Liste_Candidats_${exam}_${school.name.replace(/\s+/g, '_')}.pdf`);
}
