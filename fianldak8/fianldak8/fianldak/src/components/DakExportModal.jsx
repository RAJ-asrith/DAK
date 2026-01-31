import React, { useState } from 'react';
import { Drawer, Button, Space, Radio, message, Typography, Divider, DatePicker } from 'antd';
import { FileExcelOutlined, FilePdfOutlined, DownloadOutlined, ClearOutlined, CalendarOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import dayjs from 'dayjs';

const { Text, Title } = Typography;

function formatOfficer(officer) {
  if (!officer) return 'N/A';
  if (typeof officer === 'string') return officer;
  if (typeof officer === 'object') {
    return `${officer.name || "N/A"}${officer.designation ? ` (${officer.designation})` : ""}`;
  }
  return 'N/A';
}

function joinOtherOfficers(officersList = []) {
  if (!Array.isArray(officersList) || officersList.length === 0) return "N/A";
  return officersList
    .map((o) => formatOfficer(o.officer || o))
    .filter(Boolean)
    .join(", ");
}

export default function DakExportModal({ open, data, closeModal }) {
  const [exportFormat, setExportFormat] = useState('excel');
  const [dateRange, setDateRange] = useState(null);
  const [quickFilter, setQuickFilter] = useState(null);

  const getQuickDateRange = (days) => {
    const endDate = dayjs();
    const startDate = dayjs().subtract(days, 'day');
    return [startDate, endDate];
  };

  const handleQuickFilter = (days) => {
    setDateRange(getQuickDateRange(days));
    setQuickFilter(days);
  };

  // Filter data by dakEntryDate
  const getFilteredData = () => {
    if (!dateRange || !dateRange[0] || !dateRange[1]) return data;
    const startDate = dateRange[0].toDate();
    const endDate = dateRange[1].toDate();
    return data.filter(dak => {
      const dakDate = dak.dakEntryDate ? new Date(dak.dakEntryDate) : null;
      return dakDate && dakDate >= startDate && dakDate <= endDate;
    });
  };

  const filteredData = getFilteredData();

  // These fields are used in both Excel and PDF exports
  const exportFields = [
    { label: 'DAK No', value: (dak) => dak.dakNo || 'N/A' },
    { label: 'Status', value: (dak) => dak.status ? dak.status.charAt(0).toUpperCase() + dak.status.slice(1) : 'Pending' },
    { label: 'Date Of Receipt', value: (dak) => dak.recDate ? new Date(dak.recDate).toLocaleDateString('en-IN') : 'N/A' },
    { label: 'Origin Of Correspondence', value: (dak) => typeof dak.orgOrCorresp === "object" ? dak.orgOrCorresp.name || "N/A" : dak.orgOrCorresp || "N/A" },
    { label: 'Nomenclature', value: (dak) => dak.nomenclature || 'N/A' },
    { label: 'Probable Date Of Completion', value: (dak) => dak.dateOfComp ? new Date(dak.dateOfComp).toLocaleDateString('en-IN') : 'N/A' },
    { label: 'Responsible Officer', value: (dak) => formatOfficer(dak.responsibleOfficer) },
    { label: 'Coordinator', value: (dak) => formatOfficer(dak.coordinator) },
    { label: 'Other Responsible Officers', value: (dak) => joinOtherOfficers(dak.otherResponsibleOfficers) },
    { label: 'Mode Of Reply', value: (dak) => dak.modeOfReply || 'N/A' },
    { label: 'Actual Date Of Completion', value: (dak) => dak.actDateOfComp ? new Date(dak.actDateOfComp).toLocaleDateString('en-IN') : 'N/A' },
    { label: 'ION Letter No', value: (dak) => dak.ionLetterNo || 'N/A' },
    { label: 'ION Letter Date', value: (dak) => dak.ionLetterDate ? new Date(dak.ionLetterDate).toLocaleDateString('en-IN') : 'N/A' },
    { label: 'Remarks', value: (dak) => dak.remarks || 'N/A' },
    { label: 'Director Remarks', value: (dak) => dak.directorRemarks || 'N/A' },
    { label: 'DAK Attachment Name', value: (dak) => dak.originalDakAttachmentName || 'N/A' },
    { label: 'Response Attachment Name', value: (dak) => dak.originalResAttachmentName || 'N/A' }
  ];

  // Export: Excel — all fields
  const exportToExcel = () => {
    try {
      if (filteredData.length === 0) {
        message.warning('No data in selected date range');
        return;
      }
      const exportData = filteredData.map(dak =>
        Object.fromEntries(exportFields.map(f => [f.label, f.value(dak)]))
      );
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'DAKs');
      XLSX.writeFile(wb, `DAK_Export_${new Date().toLocaleDateString('en-IN')}.xlsx`);
      message.success(`Excel file downloaded! (${filteredData.length} records)`);
      closeModal();
    } catch (error) {
      console.error('Export error:', error);
      message.error('Failed to export to Excel');
    }
  };

  // Export: PDF — all fields, neat horizontal layout
  const exportToPDF = () => {
    try {
      if (filteredData.length === 0) {
        message.warning('No data in selected date range');
        return;
      }

      const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 18;
      let yPosition = 60;

      // Title/meta
      pdf.setFontSize(18);
      pdf.setTextColor(0, 51, 102);
      pdf.text('DAK Export Report', pageWidth / 2, 30, { align: 'center' });
      pdf.setFontSize(10);
      pdf.setTextColor(0, 0, 0);
      pdf.text(`Generated: ${new Date().toLocaleDateString('en-IN')}`, margin, 45);
      let dateRangeText = 'All Records';
      if (dateRange && dateRange[0] && dateRange[1]) {
        dateRangeText = `${dateRange[0].format('DD/MM/YYYY')} to ${dateRange[1].format('DD/MM/YYYY')}`;
      }
      pdf.text(`Entry Date Range: ${dateRangeText}`, margin, 55);
      pdf.text(`Total Records: ${filteredData.length}`, pageWidth - margin - 110, 45);

      // Table headers
      const tableHeaders = exportFields.map(f => f.label);
      const colCount = tableHeaders.length;
      const colWidth = (pageWidth - 2 * margin) / colCount;
      const headerHeight = 20;
      const rowHeight = 28; // larger, neater row

      // Render header
      pdf.setFillColor(0, 51, 102);
      pdf.rect(margin, yPosition, pageWidth - 2 * margin, headerHeight, 'F');
      pdf.setTextColor(255, 255, 255);
      pdf.setFontSize(9);
      pdf.setFont(undefined, 'bold');
      let xPos = margin;
      tableHeaders.forEach((header, idx) => {
        pdf.text(header, xPos + 3, yPosition + 15, { maxWidth: colWidth - 5 });
        xPos += colWidth;
      });
      yPosition += headerHeight;

      // Data rows, with wrapping
      pdf.setFontSize(8);
      pdf.setFont(undefined, 'normal');
      pdf.setTextColor(0, 0, 0);

      filteredData.forEach((dak, rowIdx) => {
        if (yPosition + rowHeight > pageHeight - 36) {
          pdf.addPage();
          yPosition = 28;
          // Header
          pdf.setFillColor(0, 51, 102);
          pdf.rect(margin, yPosition, pageWidth - 2 * margin, headerHeight, 'F');
          pdf.setTextColor(255, 255, 255);
          pdf.setFontSize(9);
          pdf.setFont(undefined, 'bold');
          xPos = margin;
          tableHeaders.forEach((header, idx) => {
            pdf.text(header, xPos + 3, yPosition + 15, { maxWidth: colWidth - 5 });
            xPos += colWidth;
          });
          pdf.setFontSize(8);
          pdf.setFont(undefined, 'normal');
          pdf.setTextColor(0, 0, 0);
          yPosition += headerHeight;
        }

        // Alternate row color
        if (rowIdx % 2 === 0) {
          pdf.setFillColor(245, 249, 250);
          pdf.rect(margin, yPosition, pageWidth - 2 * margin, rowHeight, 'F');
        }
        xPos = margin;
        exportFields.forEach((f, colIdx) => {
          let txt = String(f.value(dak)) || "";
          // Provide 2 lines max for neatness, wrap if needed
          const lines = pdf.splitTextToSize(txt, colWidth - 6).slice(0, 2);
          pdf.text(lines.join('\n'), xPos + 3, yPosition + 12, { maxWidth: colWidth - 8 });
          xPos += colWidth;
        });
        yPosition += rowHeight;
      });

      // Page numbers
      const pageCount = pdf.internal.pages.length - 1;
      for (let i = 1; i <= pageCount; i++) {
        pdf.setPage(i);
        pdf.setFontSize(9);
        pdf.setTextColor(150, 150, 150);
        pdf.text(`Page ${i} of ${pageCount}`, pageWidth / 2, pageHeight - 10, { align: 'center' });
      }

      pdf.save(`DAK_Report_${new Date().toLocaleDateString('en-IN')}.pdf`);
      message.success(`PDF file downloaded! (${filteredData.length} records)`);
      closeModal();
    } catch (error) {
      console.error('PDF Export error:', error);
      message.error('Failed to export to PDF: ' + error.message);
    }
  };

  const handleExport = () => {
    if (!filteredData || filteredData.length === 0) {
      message.warning('No data to export');
      return;
    }
    if (exportFormat === 'excel') {
      exportToExcel();
    } else {
      exportToPDF();
    }
  };

  const handleClearDateFilter = () => {
    setDateRange(null);
    setQuickFilter(null);
  };

  return (
    <Drawer
      title="Export DAK Data"
      placement="right"
      onClose={closeModal}
      open={open}
      width={620}
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', height: '100%' }}>
        <div>
          <Title level={5} style={{ color: '#262626', marginBottom: '12px' }}>
            <CalendarOutlined style={{ marginRight: '8px' }} />
            Quick Date Filters
          </Title>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <Button
              size="small"
              type={quickFilter === 7 ? 'primary' : 'default'}
              onClick={() => handleQuickFilter(7)}
              style={quickFilter === 7 ? { backgroundColor: '#003366', borderColor: '#003366' } : {}}
            >Last 7 Days</Button>
            <Button
              size="small"
              type={quickFilter === 15 ? 'primary' : 'default'}
              onClick={() => handleQuickFilter(15)}
              style={quickFilter === 15 ? { backgroundColor: '#003366', borderColor: '#003366' } : {}}
            >Last 15 Days</Button>
            <Button
              size="small"
              type={quickFilter === 30 ? 'primary' : 'default'}
              onClick={() => handleQuickFilter(30)}
              style={quickFilter === 30 ? { backgroundColor: '#003366', borderColor: '#003366' } : {}}
            >Last 30 Days</Button>
          </div>
        </div>
        <div>
          <Title level={5} style={{ color: '#262626', marginBottom: '12px' }}>Custom Date Range</Title>
          <DatePicker.RangePicker
            style={{ width: '100%' }}
            size="large"
            onChange={(range) => {
              setDateRange(range);
              setQuickFilter(null);
            }}
            value={dateRange}
            format="DD/MM/YYYY"
          />
        </div>
        {dateRange && (
          <Button
            type="text"
            danger
            size="small"
            icon={<ClearOutlined />}
            onClick={handleClearDateFilter}
          >Clear All Date Filters</Button>
        )}
        <div style={{
          backgroundColor: '#f0f5ff',
          border: '1px solid #d9e8ff',
          borderRadius: '8px',
          padding: '16px'
        }}>
          <Text strong style={{ color: '#003366' }}>
            Total Records: {filteredData?.length || 0} {dateRange && `(out of ${data.length})`}
          </Text>
          <div style={{ marginTop: '8px', fontSize: '13px', color: '#595959' }}>
            {dateRange
              ? `Filtered from ${dateRange[0].format('DD/MM/YYYY')} to ${dateRange[1].format('DD/MM/YYYY')} by DAK Entry Date`
              : 'Showing all records'
            }
          </div>
        </div>
        <div>
          <Title level={5} style={{ color: '#262626', marginBottom: '12px' }}>Select Format</Title>
          <Radio.Group
            value={exportFormat}
            onChange={(e) => setExportFormat(e.target.value)}
            style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}
          >
            <div
              style={{
                padding: '12px',
                border: '1px solid #d9e8ff',
                borderRadius: '8px',
                backgroundColor: exportFormat === 'excel' ? '#f0f5ff' : '#ffffff',
                cursor: 'pointer'
              }}
            >
              <Radio value="excel">
                <FileExcelOutlined style={{ marginRight: '8px', color: '#52c41a' }} />
                Excel (.xlsx) - Portrait
              </Radio>
            </div>
            <div
              style={{
                padding: '12px',
                border: '1px solid #d9e8ff',
                borderRadius: '8px',
                backgroundColor: exportFormat === 'pdf' ? '#f0f5ff' : '#ffffff',
                cursor: 'pointer'
              }}
            >
              <Radio value="pdf">
                <FilePdfOutlined style={{ marginRight: '8px', color: '#ff4d4f' }} />
                PDF - Landscape (Recommended)
              </Radio>
            </div>
          </Radio.Group>
        </div>
        <div style={{ flex: 1 }} />
        <Divider style={{ margin: '12px 0' }} />
        <Space style={{ width: '100%', justifyContent: 'flex-end', gap: '10px' }}>
          <Button size="large" onClick={closeModal}>Cancel</Button>
          <Button
            type="primary"
            size="large"
            icon={<DownloadOutlined />}
            onClick={handleExport}
            style={{ backgroundColor: '#003366', borderColor: '#003366' }}
          >Download</Button>
        </Space>
      </div>
    </Drawer>
  );
}
