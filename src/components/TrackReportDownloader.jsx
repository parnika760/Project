import React from 'react';
import { motion } from 'framer-motion';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';

export default function TrackReportDownloader({ session }) {
  if (!session) return null;

  const generatePDF = async () => {
    try {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      let yPosition = 10;

      // Header
      pdf.setFontSize(20);
      pdf.setTextColor(30, 41, 59); // slate-800
      pdf.text('FruitGuard AI - Treatment Progress Report', pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 10;

      // Report Info
      pdf.setFontSize(10);
      pdf.setTextColor(100, 100, 100);
      pdf.text(`Generated: ${new Date().toLocaleDateString()} at ${new Date().toLocaleTimeString()}`, 
               pageWidth / 2, yPosition, { align: 'center' });
      yPosition += 8;

      // Divider
      pdf.setDrawColor(200, 200, 200);
      pdf.line(10, yPosition, pageWidth - 10, yPosition);
      yPosition += 8;

      // Section 1: Treatment Overview
      pdf.setFontSize(14);
      pdf.setTextColor(30, 41, 59);
      pdf.text('Treatment Overview', 10, yPosition);
      yPosition += 8;

      pdf.setFontSize(10);
      pdf.setTextColor(80, 80, 80);
      
      const overviewData = [
        [`Fruit: ${session.fruit}`, `Disease: ${session.disease}`],
        [`Start Date: ${new Date(session.startDate).toLocaleDateString()}`, `Status: ${session.status}`],
        [`Confidence: ${Math.round(session.confidence * 100)}%`, `Recovery: ${session.overall_recovery}%`]
      ];

      overviewData.forEach(row => {
        pdf.text(row[0], 10, yPosition);
        pdf.text(row[1], pageWidth / 2, yPosition);
        yPosition += 6;
      });

      yPosition += 6;

      // Section 2: Stage-by-Stage Analysis
      pdf.setFontSize(14);
      pdf.setTextColor(30, 41, 59);
      pdf.text('Stage-by-Stage Analysis', 10, yPosition);
      yPosition += 8;

      session.stages.forEach((stage, idx) => {
        if (stage.image_base64 || stage.heatmap_stage1_base64) {
          pdf.setFontSize(11);
          pdf.setTextColor(50, 50, 50);
          pdf.text(`Stage ${stage.stage}: ${stage.date || 'No date'}`, 10, yPosition);
          yPosition += 4;

          if (stage.improvement_score !== null) {
            pdf.setFontSize(9);
            pdf.text(`Improvement: +${Math.round(stage.improvement_score)}%`, 10, yPosition);
            yPosition += 4;
            pdf.text(`Verdict: ${stage.verdict || 'Pending'}`, 10, yPosition);
            yPosition += 4;
          }

          if (stage.red_area_percentage !== null) {
            pdf.text(`Affected Area: ${Math.round(stage.red_area_percentage)}%`, 10, yPosition);
            yPosition += 4;
          }

          yPosition += 4;
        }

        if (yPosition > pageHeight - 20) {
          pdf.addPage();
          yPosition = 10;
        }
      });

      // Section 3: Final Verdict
      pdf.setFontSize(14);
      pdf.setTextColor(30, 41, 59);
      pdf.text('Final Verdict', 10, yPosition);
      yPosition += 8;

      pdf.setFontSize(12);
      pdf.setTextColor(30, 41, 59);
      pdf.text(session.final_verdict, 10, yPosition);
      yPosition += 8;

      // Recommendation
      pdf.setFontSize(10);
      pdf.setTextColor(80, 80, 80);
      let recommendation = '';
      if (session.final_verdict.includes('Successful')) {
        recommendation = 'Treatment has been successful! Continue monitoring for any signs of relapse over the next 2 weeks.';
      } else if (session.final_verdict.includes('Partial')) {
        recommendation = 'Continue current treatment for 7 more days before reassessing. Monitor closely for any deterioration.';
      } else if (session.final_verdict.includes('Ineffective') || session.final_verdict.includes('Failed')) {
        recommendation = 'Consider switching to an alternative treatment. Consult with an agricultural specialist for recommendations.';
      }

      const splitText = pdf.splitTextToSize(recommendation, pageWidth - 20);
      pdf.text(splitText, 10, yPosition);

      // Footer
      yPosition = pageHeight - 10;
      pdf.setFontSize(8);
      pdf.setTextColor(150, 150, 150);
      pdf.text(`FruitGuard AI © 2026 | Session ID: ${session.id}`, 10, yPosition);
      pdf.text(`Page ${pdf.internal.getNumberOfPages()}`, pageWidth - 20, yPosition, { align: 'right' });

      // Save PDF
      pdf.save(`FruitGuard_Treatment_Report_${session.id}.pdf`);
    } catch (error) {
      console.error('PDF generation error:', error);
      alert('Failed to generate PDF report');
    }
  };

  return (
    <motion.button
      onClick={generatePDF}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.95 }}
      className="bg-gradient-to-r from-slate-800 to-slate-700 hover:from-slate-700 hover:to-slate-600 text-white font-semibold py-3 px-6 rounded-lg transition flex items-center justify-center gap-2 w-full"
    >
      <span>📄</span> Download Track Report
    </motion.button>
  );
}
