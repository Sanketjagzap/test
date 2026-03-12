/**
 * Report Generator Service
 * Generates PDF and Excel reports for payroll, attendance, leave, and analytics
 */

const PDFDocument = require('pdfkit');
const Excel = require('exceljs');
const fs = require('fs');
const path = require('path');

class ReportGeneratorService {
  constructor() {
    this.reportsDir = path.join(__dirname, '../reports');
    this.ensureReportsDirectory();
  }

  ensureReportsDirectory() {
    if (!fs.existsSync(this.reportsDir)) {
      fs.mkdirSync(this.reportsDir, { recursive: true });
    }
  }

  /**
   * Generate Payroll PDF Report
   */
  async generatePayrollPDF(payrollData, employee) {
    return new Promise((resolve, reject) => {
      try {
        const fileName = `payroll-${employee._id}-${Date.now()}.pdf`;
        const filePath = path.join(this.reportsDir, fileName);
        const doc = new PDFDocument({ size: 'A4', margin: 50 });

        // Pipe to file
        doc.pipe(fs.createWriteStream(filePath));

        // Header
        doc.fontSize(20).font('Helvetica-Bold').text('PAYROLL REPORT', { align: 'center' });
        doc.fontSize(10).font('Helvetica').text(`Generated: ${new Date().toDateString()}`, { align: 'center' });
        doc.moveDown();

        // Employee Info
        doc.fontSize(12).font('Helvetica-Bold').text('Employee Information');
        doc.fontSize(10).font('Helvetica');
        doc.text(`Name: ${employee.firstName} ${employee.lastName}`);
        doc.text(`Employee ID: ${employee.employeeId}`);
        doc.text(`Department: ${payrollData.department}`);
        doc.text(`Designation: ${payrollData.designation}`);
        doc.moveDown();

        // Salary Breakdown
        doc.fontSize(12).font('Helvetica-Bold').text('Salary Breakdown');
        doc.fontSize(9).font('Helvetica');

        const earnings = [
          ['Basic Salary', `₹${payrollData.basicSalary}`],
          ['HRA', `₹${payrollData.hra}`],
          ['Special Allowance', `₹${payrollData.specialAllowance}`],
          ['Performance Bonus', `₹${payrollData.performanceBonus || 0}`],
          ['Other Earnings', `₹${payrollData.otherEarnings || 0}`],
        ];

        doc.table(
          {
            headers: ['Earnings', 'Amount'],
            rows: earnings,
          },
          {
            columnSpacing: 50,
            rowSpacing: 5,
            width: 500,
          }
        );

        doc.moveDown();

        // Deductions
        doc.fontSize(12).font('Helvetica-Bold').text('Deductions');
        doc.fontSize(9).font('Helvetica');

        const deductions = [
          ['PF (Provident Fund)', `₹${payrollData.pfDeduction}`],
          ['ESI', `₹${payrollData.esiDeduction}`],
          ['Income Tax', `₹${payrollData.incomeTax}`],
          ['Professional Tax', `₹${payrollData.professionalTax}`],
          ['Other Deductions', `₹${payrollData.otherDeductions || 0}`],
        ];

        doc.table(
          {
            headers: ['Deductions', 'Amount'],
            rows: deductions,
          },
          {
            columnSpacing: 50,
            rowSpacing: 5,
            width: 500,
          }
        );

        doc.moveDown();

        // Summary
        doc.fontSize(12).font('Helvetica-Bold').text('Salary Summary');
        doc.fontSize(10).font('Helvetica');
        doc.text(`Gross Salary: ₹${payrollData.grossSalary}`);
        doc.text(`Total Deductions: ₹${payrollData.totalDeductions}`);
        doc.text(`Net Salary: ₹${payrollData.netSalary}`).font('Helvetica-Bold');

        doc.moveDown();
        doc.fontSize(8).text('This is a system-generated document and is valid without signature.', { align: 'center' });

        // Finalize PDF
        doc.end();

        doc.on('finish', () => {
          resolve({ fileName, filePath, fileSize: fs.statSync(filePath).size });
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  /**
   * Generate Attendance Report (Excel)
   */
  async generateAttendanceExcel(attendanceData, month, year) {
    try {
      const fileName = `attendance-${month}-${year}-${Date.now()}.xlsx`;
      const filePath = path.join(this.reportsDir, fileName);
      const workbook = new Excel.Workbook();
      const worksheet = workbook.addWorksheet('Attendance');

      // Headers
      worksheet.columns = [
        { header: 'Employee ID', key: 'employeeId', width: 15 },
        { header: 'Name', key: 'name', width: 20 },
        { header: 'Department', key: 'department', width: 15 },
        { header: 'Total Days', key: 'totalDays', width: 12 },
        { header: 'Present', key: 'present', width: 10 },
        { header: 'Absent', key: 'absent', width: 10 },
        { header: 'Leave', key: 'leaves', width: 10 },
        { header: 'WFH', key: 'wfh', width: 10 },
        { header: 'Attendance %', key: 'percentage', width: 15 },
      ];

      // Style header
      worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF000000' } };

      // Add data rows
      attendanceData.forEach((record, index) => {
        const percentage = ((record.present + record.wfh) / record.totalDays * 100).toFixed(2);
        worksheet.addRow({
          employeeId: record.employeeId,
          name: record.name,
          department: record.department,
          totalDays: record.totalDays,
          present: record.present,
          absent: record.absent,
          leaves: record.leaves,
          wfh: record.wfh,
          percentage: `${percentage}%`,
        });

        // Color code rows based on attendance
        const rowNum = index + 2;
        if (percentage < 80) {
          worksheet.getRow(rowNum).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFF0000' } };
        } else if (percentage < 90) {
          worksheet.getRow(rowNum).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF00' } };
        }
      });

      await workbook.xlsx.writeFile(filePath);
      return { fileName, filePath, fileSize: fs.statSync(filePath).size };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Generate Leave Report (Excel)
   */
  async generateLeaveExcel(leaveData) {
    try {
      const fileName = `leave-report-${Date.now()}.xlsx`;
      const filePath = path.join(this.reportsDir, fileName);
      const workbook = new Excel.Workbook();
      const worksheet = workbook.addWorksheet('Leave');

      worksheet.columns = [
        { header: 'Employee ID', key: 'employeeId', width: 15 },
        { header: 'Name', key: 'name', width: 20 },
        { header: 'Leave Type', key: 'leaveType', width: 15 },
        { header: 'From Date', key: 'fromDate', width: 12 },
        { header: 'To Date', key: 'toDate', width: 12 },
        { header: 'Days', key: 'days', width: 10 },
        { header: 'Status', key: 'status', width: 12 },
        { header: 'Reason', key: 'reason', width: 30 },
      ];

      worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF000000' } };

      leaveData.forEach((leave, index) => {
        worksheet.addRow({
          employeeId: leave.employeeId,
          name: leave.employeeName,
          leaveType: leave.leaveType,
          fromDate: leave.fromDate.toDateString(),
          toDate: leave.toDate.toDateString(),
          days: leave.numberOfDays,
          status: leave.status,
          reason: leave.reason,
        });

        const rowNum = index + 2;
        let color = 'FF00AA00'; // Green for approved
        if (leave.status === 'REJECTED') color = 'FFFF0000'; // Red
        if (leave.status === 'PENDING') color = 'FFFFFF00'; // Yellow

        worksheet.getRow(rowNum).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
      });

      await workbook.xlsx.writeFile(filePath);
      return { fileName, filePath, fileSize: fs.statSync(filePath).size };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Generate Payroll Summary Excel (Multiple Employees)
   */
  async generatePayrollSummaryExcel(payrollSummary, month, year) {
    try {
      const fileName = `payroll-summary-${month}-${year}-${Date.now()}.xlsx`;
      const filePath = path.join(this.reportsDir, fileName);
      const workbook = new Excel.Workbook();
      const worksheet = workbook.addWorksheet('Payroll Summary');

      worksheet.columns = [
        { header: 'Employee ID', key: 'employeeId', width: 15 },
        { header: 'Name', key: 'name', width: 20 },
        { header: 'Department', key: 'department', width: 15 },
        { header: 'Gross Salary', key: 'gross', width: 15 },
        { header: 'PF', key: 'pf', width: 12 },
        { header: 'ESI', key: 'esi', width: 12 },
        { header: 'Income Tax', key: 'tax', width: 12 },
        { header: 'Other Deductions', key: 'other', width: 15 },
        { header: 'Net Salary', key: 'net', width: 15 },
      ];

      worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF000000' } };

      payrollSummary.forEach((record) => {
        worksheet.addRow({
          employeeId: record.employeeId,
          name: record.employeeName,
          department: record.department,
          gross: record.grossSalary,
          pf: record.pfDeduction,
          esi: record.esiDeduction,
          tax: record.incomeTax,
          other: record.otherDeductions,
          net: record.netSalary,
        });
      });

      // Add totals row
      const totalRow = payrollSummary.length + 2;
      worksheet.addRow({
        name: 'TOTAL',
        gross: payrollSummary.reduce((sum, r) => sum + r.grossSalary, 0),
        pf: payrollSummary.reduce((sum, r) => sum + r.pfDeduction, 0),
        esi: payrollSummary.reduce((sum, r) => sum + r.esiDeduction, 0),
        tax: payrollSummary.reduce((sum, r) => sum + r.incomeTax, 0),
        other: payrollSummary.reduce((sum, r) => sum + r.otherDeductions, 0),
        net: payrollSummary.reduce((sum, r) => sum + r.netSalary, 0),
      });

      const lastRow = worksheet.getRow(totalRow);
      lastRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
      lastRow.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF000000' } };

      await workbook.xlsx.writeFile(filePath);
      return { fileName, filePath, fileSize: fs.statSync(filePath).size };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Generate Performance Feedback Report
   */
  async generatePerformanceReportExcel(feedbackData) {
    try {
      const fileName = `performance-report-${Date.now()}.xlsx`;
      const filePath = path.join(this.reportsDir, fileName);
      const workbook = new Excel.Workbook();
      const worksheet = workbook.addWorksheet('Performance');

      worksheet.columns = [
        { header: 'Employee ID', key: 'employeeId', width: 15 },
        { header: 'Employee Name', key: 'employeeName', width: 20 },
        { header: 'Reviewer', key: 'reviewer', width: 20 },
        { header: 'Period', key: 'period', width: 15 },
        { header: 'Rating', key: 'rating', width: 10 },
        { header: 'Communication', key: 'communication', width: 12 },
        { header: 'Technical', key: 'technical', width: 12 },
        { header: 'Leadership', key: 'leadership', width: 12 },
        { header: 'Teamwork', key: 'teamwork', width: 12 },
        { header: 'Comments', key: 'comments', width: 40 },
      ];

      worksheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
      worksheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF000000' } };

      feedbackData.forEach((feedback) => {
        worksheet.addRow({
          employeeId: feedback.employeeId,
          employeeName: feedback.employeeName,
          reviewer: feedback.reviewerName,
          period: feedback.period,
          rating: `${feedback.overallRating}/5`,
          communication: feedback.scores.communication,
          technical: feedback.scores.technical,
          leadership: feedback.scores.leadership,
          teamwork: feedback.scores.teamwork,
          comments: feedback.comments,
        });
      });

      await workbook.xlsx.writeFile(filePath);
      return { fileName, filePath, fileSize: fs.statSync(filePath).size };
    } catch (error) {
      throw error;
    }
  }

  /**
   * Clean old reports (older than 30 days)
   */
  cleanOldReports(daysToKeep = 30) {
    try {
      const now = Date.now();
      const thirtyDaysAgo = now - daysToKeep * 24 * 60 * 60 * 1000;

      const files = fs.readdirSync(this.reportsDir);
      files.forEach((file) => {
        const filePath = path.join(this.reportsDir, file);
        const stats = fs.statSync(filePath);

        if (stats.mtimeMs < thirtyDaysAgo) {
          fs.unlinkSync(filePath);
        }
      });
    } catch (error) {
      console.error('Error cleaning old reports:', error);
    }
  }

  /**
   * Get report file download
   */
  getReportFile(fileName) {
    const filePath = path.join(this.reportsDir, fileName);
    if (!fs.existsSync(filePath)) {
      throw new Error('Report file not found');
    }
    return filePath;
  }
}

module.exports = new ReportGeneratorService();
