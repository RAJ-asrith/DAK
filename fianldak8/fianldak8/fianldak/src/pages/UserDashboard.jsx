import React, { useEffect, useState } from "react";
import { fetchScientists, fetchDaks } from "../api/api";
import "./UserDashboard.css";
import { message, Select, Button, DatePicker } from "antd";
import { EditOutlined, FileOutlined, CaretUpOutlined, CaretDownOutlined, CloseCircleOutlined } from "@ant-design/icons";
import dayjs from 'dayjs';

const BACKEND_BASE_URL = "http://localhost:8080";
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function getUserRoleInDak(user, dak) {
  if (dak.responsibleOfficer && dak.responsibleOfficer.name === user.name) {
    return "responsible";
  }
  if (dak.coordinator && dak.coordinator.name === user.name) {
    return "coordinator";
  }
  if (Array.isArray(dak.otherResponsibleOfficers) && 
      dak.otherResponsibleOfficers.some(oro => oro.officer && oro.officer.name === user.name)) {
    return "monitoring";
  }
  return null;
}

function HighlightText({ text, query }) {
  if (!query || !text) return <span>{text}</span>;
  
  const q = query.toLowerCase();
  const t = String(text);
  const idx = t.toLowerCase().indexOf(q);
  
  if (idx === -1) return <span>{text}</span>;
  
  return (
    <span>
      {t.substring(0, idx)}
      <span style={{ backgroundColor: '#fbbf24', fontWeight: '600', padding: '2px 0' }}>
        {t.substring(idx, idx + q.length)}
      </span>
      {t.substring(idx + q.length)}
    </span>
  );
}

function HighlightTextWithDates({ text, query }) {
  if (!query || !text) return <span>{text}</span>;
  
  const q = query.toLowerCase();
  const t = String(text);
  const idx = t.toLowerCase().indexOf(q);
  
  if (idx !== -1) {
    return (
      <span>
        {t.substring(0, idx)}
        <span style={{ backgroundColor: '#fbbf24', fontWeight: '600', padding: '2px 0' }}>
          {t.substring(idx, idx + q.length)}
        </span>
        {t.substring(idx + q.length)}
      </span>
    );
  }
  
  return <span>{text}</span>;
}

function globalSearchMatch(dak, query) {
  const q = query.toLowerCase().trim();
  if (!q) return true;

  const formatDateMultiple = (dateStr) => {
    if (!dateStr) return [];
    try {
      const date = new Date(dateStr);
      const day = String(date.getDate()).padStart(2, '0');
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const year = date.getFullYear();
      return [
        `${day}/${month}/${year}`,
        `${day}-${month}-${year}`,
        `${day}${month}${year}`,
        `${month}/${day}/${year}`,
        `${month}-${day}-${year}`,
        `${year}-${month}-${day}`,
      ];
    } catch (e) {
      return [];
    }
  };

  const searchFields = [
    dak.dakNo || '',
    dak.orgOrCorresp || '',
    dak.nomenclature || '',
    dak.responsibleOfficer?.name || '',
    dak.coordinator?.name || '',
    dak.remarks || '',
    dak.directorRemarks || '',
    dak.ionLetterNo || '',
    dak.modeOfReply || '',
    (dak.status || '').toLowerCase(),
    dak.originalDakAttachmentName || '',
    dak.originalResAttachmentName || '',
  ];

  if (dak.recDate) searchFields.push(...formatDateMultiple(dak.recDate));
  if (dak.dateOfComp) searchFields.push(...formatDateMultiple(dak.dateOfComp));
  if (dak.ionLetterDate) searchFields.push(...formatDateMultiple(dak.ionLetterDate));
  if (dak.actDateOfComp) searchFields.push(...formatDateMultiple(dak.actDateOfComp));

  if (dak.otherResponsibleOfficers && Array.isArray(dak.otherResponsibleOfficers)) {
    dak.otherResponsibleOfficers.forEach(oro => {
      if (oro.officer?.name) searchFields.push(oro.officer.name);
    });
  }

  return searchFields.some(field => 
    String(field).toLowerCase().includes(q)
  );
}

function TableSection({ title, daks, currentUser, onEdit, pageSize, setPageSize, currentPage, setCurrentPage, searchQuery }) {
  const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

  const totalRecords = daks.length;
  
  const sortedDaks = React.useMemo(() => {
    let sortableDaks = [...daks];
    const isCompleted = title.includes('Completed');
    
    // ✅ AUTO-SORT LOGIC FOR BOTH TABLES
    if (isCompleted) {
      // COMPLETED TABLE: Sort by actDateOfComp DESC (newest first = MOST RECENT AT TOP)
      sortableDaks.sort((a, b) => {
        const aDate = a.actDateOfComp ? new Date(a.actDateOfComp).getTime() : 0;
        const bDate = b.actDateOfComp ? new Date(b.actDateOfComp).getTime() : 0;
        return bDate - aDate; // DESC order (newest first)
      });
    } else {
      // ✅ PENDING TABLE: Sort by dakEntryDate DESC (SYSTEM DATE - newest added first)
      sortableDaks.sort((a, b) => {
        const aDate = a.dakEntryDate ? new Date(a.dakEntryDate).getTime() : 0;
        const bDate = b.dakEntryDate ? new Date(b.dakEntryDate).getTime() : 0;
        return bDate - aDate; // DESC order (newest entry first)
      });
    }
    
    // Then apply custom sorting if user clicks column headers
    if (sortConfig.key) {
      sortableDaks.sort((a, b) => {
        let aVal, bVal;
        
        switch(sortConfig.key) {
          case 'dakNo':
            aVal = a.dakNo || '';
            bVal = b.dakNo || '';
            break;
          case 'organization':
            aVal = a.orgOrCorresp || '';
            bVal = b.orgOrCorresp || '';
            break;
          case 'nomenclature':
            aVal = a.nomenclature || '';
            bVal = b.nomenclature || '';
            break;
          case 'receiptDate':
            aVal = a.recDate ? new Date(a.recDate).getTime() : 0;
            bVal = b.recDate ? new Date(b.recDate).getTime() : 0;
            break;
          case 'respOfficer':
            aVal = a.responsibleOfficer?.name || '';
            bVal = b.responsibleOfficer?.name || '';
            break;
          case 'coordinator':
            aVal = a.coordinator?.name || '';
            bVal = b.coordinator?.name || '';
            break;
          case 'completionDate':
            aVal = a.dateOfComp ? new Date(a.dateOfComp).getTime() : 0;
            bVal = b.dateOfComp ? new Date(b.dateOfComp).getTime() : 0;
            break;
          case 'actCompletionDate':
            aVal = a.actDateOfComp ? new Date(a.actDateOfComp).getTime() : 0;
            bVal = b.actDateOfComp ? new Date(b.actDateOfComp).getTime() : 0;
            break;
          case 'letterNo':
            aVal = a.ionLetterNo || '';
            bVal = b.ionLetterNo || '';
            break;
          case 'letterDate':
            aVal = a.ionLetterDate ? new Date(a.ionLetterDate).getTime() : 0;
            bVal = b.ionLetterDate ? new Date(b.ionLetterDate).getTime() : 0;
            break;
          default:
            return 0;
        }
        
        if (aVal < bVal) {
          return sortConfig.direction === 'asc' ? -1 : 1;
        }
        if (aVal > bVal) {
          return sortConfig.direction === 'asc' ? 1 : -1;
        }
        return 0;
      });
    }
    
    return sortableDaks;
  }, [daks, sortConfig, title]);

  const totalPages = Math.ceil(totalRecords / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedDaks = sortedDaks.slice(startIndex, endIndex);

  const isCompleted = title.includes('Completed');

  const handleSort = (key) => {
    let direction = 'asc';
    if (sortConfig.key === key && sortConfig.direction === 'asc') {
      direction = 'desc';
    }
    setSortConfig({ key, direction });
  };

  const getSortIcon = (key) => {
    if (sortConfig.key !== key) {
      return <CaretUpOutlined style={{ fontSize: '8px', color: '#9ca3af', marginLeft: '2px' }} />;
    }
    return sortConfig.direction === 'asc' ? 
      <CaretUpOutlined style={{ fontSize: '8px', color: '#003366', marginLeft: '2px' }} /> :
      <CaretDownOutlined style={{ fontSize: '8px', color: '#003366', marginLeft: '2px' }} />;
  };

  return (
    <div style={{ marginBottom: '64px' }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between', 
        alignItems: 'center', 
        padding: '24px 28px',
        backgroundColor: '#003366',
        borderRadius: '12px 12px 0 0',
        gap: '24px',
        minHeight: '80px',
        position: 'relative',
        zIndex: 10,
        overflow: 'visible'
      }}>
        <div style={{ flex: 1 }}>
          <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#fff', margin: '0', letterSpacing: '0.5px' }}>
            {title} <span style={{ fontSize: '15px', color: '#b8d1e8', fontWeight: '500' }}>({daks.length} records)</span>
          </h3>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexShrink: 0, position: 'relative', zIndex: 100 }}>
          <label style={{ fontSize: '13px', color: '#b8d1e8', fontWeight: '600', margin: '0', whiteSpace: 'nowrap' }}>Rows per page:</label>
          <Select
            value={pageSize}
            onChange={(val) => {
              setPageSize(val);
              setCurrentPage(1);
            }}
            size="small"
            style={{ width: '70px' }}
            getPopupContainer={(triggerNode) => triggerNode.parentNode}
            dropdownStyle={{ zIndex: 1100 }}
            options={[
              { label: '05', value: 5 },
              { label: '10', value: 10 },
              { label: '15', value: 15 },
              { label: '20', value: 20 },
              { label: '25', value: 25 },
            ]}
          />
        </div>
      </div>

      {daks.length === 0 ? (
        <div style={{ padding: '48px', textAlign: 'center', backgroundColor: '#fafbfc', borderRadius: '0 0 12px 12px', border: '1px solid #d1d5db', borderTop: 'none' }}>
          <p style={{ color: '#6b7280', fontSize: '14px', fontWeight: '500' }}>No records found</p>
        </div>
      ) : (
        <>
          <div style={{ 
            width: '100%',
            border: '1px solid #d1d5db',
            borderTop: 'none',
            borderRadius: '0 0 12px 12px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
            overflowX: 'auto'
          }}>
            <table style={{
              width: '100%',
              borderCollapse: 'collapse',
              backgroundColor: '#fff',
              tableLayout: 'fixed'
            }}>
              <thead>
                <tr style={{ backgroundColor: '#f3f4f6', borderBottom: '2px solid #d1d5db' }}>
                  <th onClick={() => handleSort('dakNo')} style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none', width: '8%' }}>
                    DAK No {getSortIcon('dakNo')}
                  </th>
                  <th onClick={() => handleSort('organization')} style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none', width: '10%' }}>
                    Organization {getSortIcon('organization')}
                  </th>
                  <th onClick={() => handleSort('nomenclature')} style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none', width: '10%' }}>
                    Nomenclature {getSortIcon('nomenclature')}
                  </th>
                  <th onClick={() => handleSort('receiptDate')} style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none', width: '5.5%' }}>
                    Rec. Date {getSortIcon('receiptDate')}
                  </th>
                  <th onClick={() => handleSort('respOfficer')} style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none', width: '9%' }}>
                    Officer {getSortIcon('respOfficer')}
                  </th>
                  <th onClick={() => handleSort('coordinator')} style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none', width: '9%' }}>
                    Coordinator {getSortIcon('coordinator')}
                  </th>
                  <th style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', whiteSpace: 'nowrap', width: '5%' }}>Monitor</th>
                  <th onClick={() => handleSort('completionDate')} style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none', width: '5.5%' }}>
                    Comp. Date {getSortIcon('completionDate')}
                  </th>
                  {!isCompleted && (
                    <th style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', width: '11%' }}>Dir. Remarks</th>
                  )}
                  <th style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', width: '8%' }}>DAK Att.</th>
                  {isCompleted && (
                    <>
                      <th onClick={() => handleSort('actCompletionDate')} style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none', width: '5.5%' }}>
                        Act. Date {getSortIcon('actCompletionDate')}
                      </th>
                      <th onClick={() => handleSort('letterNo')} style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none', width: '6%' }}>
                        Ltr No {getSortIcon('letterNo')}
                      </th>
                      <th onClick={() => handleSort('letterDate')} style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', whiteSpace: 'nowrap', cursor: 'pointer', userSelect: 'none', width: '5.5%' }}>
                        Ltr Date {getSortIcon('letterDate')}
                      </th>
                      <th style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', width: '5%' }}>Mode</th>
                      <th style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', width: '11%' }}>Remarks</th>
                      <th style={{ padding: '12px 8px', textAlign: 'left', color: '#374151', fontWeight: '700', fontSize: '11px', borderRight: '1px solid #e5e7eb', width: '8%' }}>Res. Att.</th>
                    </>
                  )}
                  {!isCompleted && (
                    <th style={{ padding: '12px 8px', textAlign: 'center', color: '#374151', fontWeight: '700', fontSize: '11px', width: '4%' }}>Act</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {paginatedDaks.map((dak, idx) => {
                  const userRole = getUserRoleInDak(currentUser, dak);
                  const showCoordinator = userRole === "coordinator" || userRole === "monitoring";
                  const showMonitoring = userRole === "monitoring";
                  const canUpdate = userRole === "responsible" && !isCompleted;

                  return (
                    <tr key={dak.dakId} style={{ 
                      backgroundColor: idx % 2 === 0 ? '#ffffff' : '#f8fafb',
                      borderBottom: '1px solid #e5e7eb',
                      verticalAlign: 'top'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#f0f4ff'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = idx % 2 === 0 ? '#ffffff' : '#f8fafb'}
                    >
                      <td style={{ padding: '10px 8px', fontSize: '11px', fontWeight: '600', color: '#003366', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                        <HighlightText text={dak.dakNo} query={searchQuery} />
                      </td>
                      <td style={{ padding: '10px 8px', fontSize: '11px', color: '#374151', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                        <HighlightText text={dak.orgOrCorresp} query={searchQuery} />
                      </td>
                      <td style={{ padding: '10px 8px', fontSize: '11px', color: '#374151', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                        <HighlightText text={dak.nomenclature} query={searchQuery} />
                      </td>
                      <td style={{ padding: '10px 8px', fontSize: '11px', color: '#374151', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                        {dak.recDate ? (
                          <HighlightTextWithDates 
                            text={new Date(dak.recDate).toLocaleDateString('en-IN')} 
                            query={searchQuery} 
                          />
                        ) : 'N/A'}
                      </td>
                      <td style={{ padding: '10px 8px', fontSize: '11px', color: '#374151', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                        <HighlightText text={dak.responsibleOfficer?.name} query={searchQuery} />
                      </td>
                      <td style={{ padding: '10px 8px', fontSize: '11px', color: showCoordinator ? '#374151' : '#d1d5db', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                        {showCoordinator ? <HighlightText text={dak.coordinator?.name} query={searchQuery} /> : '—'}
                      </td>
                      <td style={{ padding: '10px 8px', fontSize: '10px', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                        {showMonitoring ? (
                          dak.otherResponsibleOfficers && dak.otherResponsibleOfficers.length > 0 ? (
                            <span style={{
                              backgroundColor: '#dbeafe',
                              color: '#0c4a6e',
                              padding: '2px 6px',
                              borderRadius: '3px',
                              fontSize: '10px',
                              fontWeight: '600',
                              whiteSpace: 'normal',
                              display: 'inline-block',
                              wordBreak: 'break-word',
                              wordWrap: 'break-word'
                            }}>
                              <HighlightText text={dak.otherResponsibleOfficers[0]?.officer?.name} query={searchQuery} />
                            </span>
                          ) : (
                            <span style={{ color: '#9ca3af' }}>—</span>
                          )
                        ) : (
                          <span style={{ color: '#d1d5db' }}>—</span>
                        )}
                      </td>
                      <td style={{ padding: '10px 8px', fontSize: '11px', color: '#374151', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                        {dak.dateOfComp ? (
                          <HighlightTextWithDates 
                            text={new Date(dak.dateOfComp).toLocaleDateString('en-IN')} 
                            query={searchQuery} 
                          />
                        ) : 'N/A'}
                      </td>
                      {!isCompleted && (
                        <td style={{ padding: '10px 8px', fontSize: '10px', borderRight: '1px solid #e5e7eb', backgroundColor: '#ffffff', color: '#374151', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word', lineHeight: '1.4', minHeight: '44px' }} title={dak.directorRemarks || ''}>
                          {dak.directorRemarks ? <HighlightText text={dak.directorRemarks} query={searchQuery} /> : '—'}
                        </td>
                      )}
                      <td style={{ padding: '10px 8px', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                        {dak.dakAttachmentPath ? (
                          <a
                            href={`${BACKEND_BASE_URL}/api/files/${dak.dakAttachmentPath}?filename=${encodeURIComponent(dak.originalDakAttachmentName || 'attachment')}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            style={{
                              color: '#003366',
                              textDecoration: 'none',
                              fontSize: '10px',
                              fontWeight: '600',
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '3px',
                              wordBreak: 'break-word',
                              wordWrap: 'break-word'
                            }}
                            title={dak.originalDakAttachmentName || 'View attachment'}
                          >
                            <FileOutlined style={{ fontSize: '11px', flexShrink: 0, marginTop: '2px' }} />
                            <span style={{ wordBreak: 'break-word', wordWrap: 'break-word' }}>
                              {(dak.originalDakAttachmentName || 'attachment')}
                            </span>
                          </a>
                        ) : (
                          <span style={{ color: '#d1d5db', fontSize: '10px' }}>—</span>
                        )}
                      </td>
                      {isCompleted && (
                        <>
                          <td style={{ padding: '10px 8px', fontSize: '11px', color: '#374151', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                            {dak.actDateOfComp ? (
                              <HighlightTextWithDates 
                                text={new Date(dak.actDateOfComp).toLocaleDateString('en-IN')} 
                                query={searchQuery} 
                              />
                            ) : '—'}
                          </td>
                          <td style={{ padding: '10px 8px', fontSize: '11px', color: '#374151', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                            <HighlightText text={dak.ionLetterNo} query={searchQuery} />
                          </td>
                          <td style={{ padding: '10px 8px', fontSize: '11px', color: '#374151', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                            {dak.ionLetterDate ? (
                              <HighlightTextWithDates 
                                text={new Date(dak.ionLetterDate).toLocaleDateString('en-IN')} 
                                query={searchQuery} 
                              />
                            ) : '—'}
                          </td>
                          <td style={{ padding: '10px 8px', fontSize: '11px', color: '#374151', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                            <HighlightText text={dak.modeOfReply} query={searchQuery} />
                          </td>
                          <td style={{ padding: '10px 8px', fontSize: '10px', color: '#374151', borderRight: '1px solid #e5e7eb', backgroundColor: '#ffffff', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word', lineHeight: '1.4', minHeight: '44px' }} title={dak.remarks || ''}>
                            {dak.remarks ? <HighlightText text={dak.remarks} query={searchQuery} /> : '—'}
                          </td>
                          <td style={{ padding: '10px 8px', borderRight: '1px solid #e5e7eb', whiteSpace: 'normal', wordBreak: 'break-word', wordWrap: 'break-word' }}>
                            {dak.resAttachmentPath ? (
                              <a 
  href={(() => {
    const pathSegments = dak.resAttachmentPath.split('/');
    const encodedSegments = pathSegments.map(segment => encodeURIComponent(segment));
    const encodedPath = encodedSegments.join('/');
    return `${BACKEND_BASE_URL}/api/files/${encodedPath}`;
  })()}
  target="_blank"
  rel="noopener noreferrer"
  style={{
    color: '#059669',
    textDecoration: 'none',
    fontSize: '10px',
    fontWeight: 600,
    display: 'flex',
    alignItems: 'flex-start',
    gap: '3px',
    wordBreak: 'break-word',
    wordWrap: 'break-word'
  }}
  title={dak.originalResAttachmentName}
>
                                <FileOutlined style={{ fontSize: '11px', flexShrink: 0, marginTop: '2px' }} />
                                <span style={{ wordBreak: 'break-word', wordWrap: 'break-word' }}>
                                  {(dak.originalResAttachmentName || 'response')}
                                </span>
                              </a>
                            ) : (
                              <span style={{ color: '#d1d5db', fontSize: '10px' }}>—</span>
                            )}
                          </td>
                        </>
                      )}
                      {!isCompleted && (
                        <td style={{ padding: '10px 8px', textAlign: 'center' }}>
                          {canUpdate && <Button type="text" icon={<EditOutlined />} onClick={() => onEdit(dak)} style={{ color: '#059669', padding: '2px 4px', fontSize: '14px' }} size="small" />}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginTop: '20px',
              padding: '16px 20px',
              backgroundColor: '#f8fafb',
              borderRadius: '8px',
              border: '1px solid #d1d5db',
              gap: '12px',
              flexWrap: 'wrap'
            }}>
              <span style={{ fontSize: '12px', color: '#4b5563', fontWeight: '600' }}>{startIndex + 1}–{Math.min(endIndex, totalRecords)} of {totalRecords}</span>
              <div style={{ display: 'flex', gap: '4px' }}>
                <Button disabled={currentPage === 1} onClick={() => setCurrentPage(1)} size="small" style={{ padding: '6px 10px', fontSize: '12px', color: '#003366', borderColor: '#d1d5db' }}>⏮</Button>
                <Button disabled={currentPage === 1} onClick={() => setCurrentPage(prev => prev - 1)} size="small" style={{ padding: '6px 10px', fontSize: '12px', color: '#003366', borderColor: '#d1d5db' }}>◀</Button>
                {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                  let pageNum;
                  if (totalPages <= 5) pageNum = i + 1;
                  else if (currentPage <= 3) pageNum = i + 1;
                  else if (currentPage >= totalPages - 2) pageNum = totalPages - 4 + i;
                  else pageNum = currentPage - 2 + i;
                  return (
                    <Button key={pageNum} type={currentPage === pageNum ? 'primary' : 'default'} onClick={() => setCurrentPage(pageNum)} size="small" style={{ minWidth: '30px', padding: '6px 10px', backgroundColor: currentPage === pageNum ? '#003366' : '#fff', color: currentPage === pageNum ? '#fff' : '#003366', borderColor: '#d1d5db', fontWeight: '600', fontSize: '12px' }}>{pageNum}</Button>
                  );
                })}
                <Button disabled={currentPage === totalPages} onClick={() => setCurrentPage(prev => prev + 1)} size="small" style={{ padding: '6px 10px', fontSize: '12px', color: '#003366', borderColor: '#d1d5db' }}>▶</Button>
                <Button disabled={currentPage === totalPages} onClick={() => setCurrentPage(totalPages)} size="small" style={{ padding: '6px 10px', fontSize: '12px', color: '#003366', borderColor: '#d1d5db' }}>⏭</Button>
              </div>
              <span style={{ fontSize: '12px', color: '#4b5563', fontWeight: '600' }}>Page {currentPage} of {totalPages}</span>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function UserDashboard({ currentUserId }) {
  const [scientist, setScientist] = useState(null);
  const [myDaks, setMyDaks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingDak, setEditingDak] = useState(null);
  const [form, setForm] = useState({
    letter_no: "",
    letter_date: null,
    mode_of_reply: "",
    remarks: "",
    user_attachment: null
  });

  const [searchQuery, setSearchQuery] = useState("");
  const [pendingPageSize, setPendingPageSize] = useState(5);
  const [completedPageSize, setCompletedPageSize] = useState(10);
  const [pendingPage, setPendingPage] = useState(1);
  const [completedPage, setCompletedPage] = useState(1);

  const CURRENT_USER_ID = currentUserId || 353;

  useEffect(() => {
    setLoading(true);
    setError("");
    async function load() {
      try {
        const scientistResponse = await fetchScientists();
        const scientistList = scientistResponse.data;
        let user = scientistList.find(s => s.id === CURRENT_USER_ID || Number(s.id) === Number(CURRENT_USER_ID));
        if (!user) throw new Error(`User with ID ${CURRENT_USER_ID} not found!`);
        setScientist(user);

        const daksResponse = await fetchDaks();
        const daks = daksResponse.data;
        setMyDaks(daks);
      } catch (e) {
        console.error('Error:', e);
        setError(e.message || 'Failed to load data.');
      }
      setLoading(false);
    }
    load();
  }, [CURRENT_USER_ID]);

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#f8fafb' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px' }}>⏳</div>
        <p style={{ color: '#6b7280', fontSize: '14px', fontWeight: '500' }}>Loading...</p>
      </div>
    </div>
  );
  
  if (error) return (
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', backgroundColor: '#fff5f5' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: '48px', marginBottom: '16px', color: '#dc2626' }}>⚠️</div>
        <p style={{ color: '#7f1d1d', fontSize: '14px', fontWeight: '500' }}>{error}</p>
      </div>
    </div>
  );
  
  if (!scientist) return null;

  let allFilteredDaks = myDaks;
  if (searchQuery.trim()) {
    allFilteredDaks = allFilteredDaks.filter(dak => globalSearchMatch(dak, searchQuery));
  }

  const pendingDaks = allFilteredDaks.filter(d => d.status?.toLowerCase() === 'pending');
  const completedDaks = allFilteredDaks.filter(d => d.status?.toLowerCase() === 'completed');

  function handleUpdateClick(dak) {
    let letterDate = null;
    if (dak.ionLetterDate) {
      try {
        letterDate = dayjs(dak.ionLetterDate);
      } catch (e) {
        letterDate = null;
      }
    }
    setEditingDak(dak);
    setForm({
      letter_no: dak.ionLetterNo || "",
      letter_date: letterDate,
      mode_of_reply: dak.modeOfReply || "",
      remarks: dak.remarks || "",
      user_attachment: null
    });
  }

  function handleFormChange(e) {
    const { name, value, type, files } = e.target;
    if (type === "file" && files && files[0]) {
      const file = files[0];
      
      if (file.type !== 'application/pdf') {
        message.error('Only PDF files are allowed!');
        return;
      }
      
      if (file.size > MAX_FILE_SIZE) {
        const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
        message.error(`File size is ${sizeMB}MB. Maximum allowed size is 10MB!`);
        return;
      }
      
      setForm(f => ({ ...f, [name]: file }));
    } else {
      setForm(f => ({ ...f, [name]: value }));
    }
  }

  function handleDateChange(date) {
    setForm(f => ({ ...f, letter_date: date }));
  }

  function handleClear(e) {
    if (e) e.preventDefault();
    setEditingDak(null);
    setForm({ letter_no: "", letter_date: null, mode_of_reply: "", remarks: "", user_attachment: null });
  }

  async function handleSubmit(e) {
  e.preventDefault();
  
  console.log('🚀 ========== FORM SUBMISSION STARTED ==========');
  console.log('📋 Editing DAK:', editingDak);
  console.log('📝 Form State:', form);
  
  try {
    const formData = new FormData();
    const currentDate = new Date().toISOString().split('T')[0];
    const letterDate = form.letter_date ? form.letter_date.format('YYYY-MM-DD') : null;
    
    console.log('📅 Current Date:', currentDate);
    console.log('📅 Letter Date (formatted):', letterDate);
    console.log('📝 Letter No (from form):', form.letter_no);
    console.log('📝 Mode of Reply (from form):', form.mode_of_reply);
    console.log('📝 Remarks (from form):', form.remarks);
    console.log('📎 Attachment:', form.user_attachment);
    
    // ✅ FIXED: Include ALL existing DAK fields + updated fields
    const dakData = {
      // ✅ Keep all existing data from editingDak
      dakNo: editingDak.dakNo,
      orgOrCorresp: editingDak.orgOrCorresp || null,
      nomenclature: editingDak.nomenclature || null,
      directorRemarks: editingDak.directorRemarks || null,
      dakInt: editingDak.dakInt || null,
      modeOfRcv: editingDak.modeOfRcv || null,
      recDate: editingDak.recDate || null,
      dateOfComp: editingDak.dateOfComp || null,
      resIntDate: editingDak.resIntDate || null,
      dakEntryDate: editingDak.dakEntryDate || null,
      deleteFlag: editingDak.deleteFlag || 'N',
      originalDakAttachmentName: editingDak.originalDakAttachmentName || '',
      createdByScientistId: editingDak.createdByScientistId || null,
      createdDate: editingDak.createdDate || null,
      
      // ✅ Update these specific fields from the form
      ionLetterNo: form.letter_no?.trim() || null,
      ionLetterDate: letterDate,
      modeOfReply: form.mode_of_reply || null,
      remarks: form.remarks?.trim() || null,
      status: "Completed",
      actDateOfComp: currentDate,
      
      // ✅ Keep relationships
      responsibleOfficer: editingDak.responsibleOfficer || null,
      coordinator: editingDak.coordinator || null,
      otherResponsibleOfficers: editingDak.otherResponsibleOfficers || [],
      
      // ✅ Preserve existing response attachment name if no new file uploaded
      originalResAttachmentName: form.user_attachment instanceof File 
        ? form.user_attachment.name 
        : (editingDak.originalResAttachmentName || '')
    };
    
    console.log('📦 ========== COMPLETE DAK DATA OBJECT ==========');
    console.log(JSON.stringify(dakData, null, 2));
    console.log('================================================');
    
    console.log('🔍 CHECKING CRITICAL FIELDS:');
    console.log('   ionLetterNo:', dakData.ionLetterNo, '(Type:', typeof dakData.ionLetterNo + ')');
    console.log('   ionLetterDate:', dakData.ionLetterDate, '(Type:', typeof dakData.ionLetterDate + ')');
    console.log('   modeOfReply:', dakData.modeOfReply, '(Type:', typeof dakData.modeOfReply + ')');
    console.log('   remarks:', dakData.remarks, '(Type:', typeof dakData.remarks + ')');
    console.log('   actDateOfComp:', dakData.actDateOfComp, '(Type:', typeof dakData.actDateOfComp + ')');
    
    formData.append("dakData", JSON.stringify(dakData));
    
    if (form.user_attachment instanceof File) {
      console.log('📎 Appending file to FormData:', form.user_attachment.name);
      formData.append("responseFile", form.user_attachment);
    } else {
      console.log('📎 No file attached');
    }
    
    const updateUrl = `${BACKEND_BASE_URL}/api/daks/${editingDak.dakId}/with-file`;
    console.log('🌐 UPDATE URL:', updateUrl);
    console.log('📤 Sending PUT request...');
    
    const response = await fetch(updateUrl, { method: "PUT", body: formData });
    
    console.log('📥 Response Status:', response.status);
    console.log('📥 Response OK:', response.ok);
    
    if (response.ok) {
      const responseData = await response.json();
      console.log('✅ Response Data:', responseData);
      
      message.success(`DAK ${editingDak.dakNo} updated successfully!`);
      handleClear();
      setLoading(true);
      const daksResponse = await fetchDaks();
      setMyDaks(daksResponse.data);
      setCompletedPage(1);
      setLoading(false);
      
      // Scroll to completed table
      setTimeout(() => {
        document.getElementById('completed-section')?.scrollIntoView({ 
          behavior: 'smooth',
          block: 'start'
        });
      }, 500);
    } else {
      const errorText = await response.text();
      console.error('❌ Error Response:', errorText);
      throw new Error(`Update failed: ${response.status} - ${errorText}`);
    }
  } catch (err) {
    console.error('💥 ========== ERROR ==========');
    console.error('Error Message:', err.message);
    console.error('Error Stack:', err.stack);
    console.error('================================');
    alert(`Update failed: ${err.message}`);
  }
  
  console.log('🏁 ========== FORM SUBMISSION ENDED ==========');
}

  return (
    <div style={{ backgroundColor: '#f8fafb', minHeight: '100vh', paddingTop: '24px', paddingBottom: '32px' }}>
      <section style={{ backgroundColor: '#fff', marginBottom: '40px', borderBottom: '2px solid #e5e7eb', paddingBottom: '24px' }}>
        <div style={{ maxWidth: '100%', margin: '0 auto', paddingLeft: '24px', paddingRight: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '50px', height: '50px', borderRadius: '50%', backgroundColor: '#003366', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', fontWeight: 'bold' }}>
              {scientist.name.charAt(0).toUpperCase()}
            </div>
            <div>
              <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#003366', margin: '0 0 4px 0' }}>Welcome, {scientist.name}</h1>
              <p style={{ fontSize: '13px', color: '#6b7280', margin: '0' }}>{scientist.designation}</p>
            </div>
          </div>
        </div>
      </section>

      <section style={{ maxWidth: '100%', margin: '0 auto', paddingLeft: '24px', paddingRight: '24px' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center', marginBottom: '44px', padding: '16px 20px', backgroundColor: '#fff', borderRadius: '10px', border: '1px solid #e5e7eb', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
          <input 
            type="text" 
            placeholder="Search all fields (DAK No, Date, Name, Organization, etc.)..." 
            value={searchQuery} 
            onChange={e => { setSearchQuery(e.target.value); setPendingPage(1); setCompletedPage(1); }} 
            style={{ 
              padding: '10px 14px', 
              border: '1px solid #d1d5db', 
              borderRadius: '8px', 
              flex: 1, 
              minWidth: '200px', 
              fontSize: '13px', 
              fontWeight: '500', 
              outline: 'none',
              color: '#1f2937',
              backgroundColor: '#fff'
            }} 
            onFocus={(e) => e.target.style.borderColor = '#003366'} 
            onBlur={(e) => e.target.style.borderColor = '#d1d5db'} 
          />
        </div>

        <div id="pending-section">
          <TableSection title="📋 Pending DAKs" daks={pendingDaks} currentUser={scientist} onEdit={handleUpdateClick} pageSize={pendingPageSize} setPageSize={setPendingPageSize} currentPage={pendingPage} setCurrentPage={setPendingPage} searchQuery={searchQuery} />
        </div>
        
        <div id="completed-section">
          <TableSection title="✅ Completed DAKs" daks={completedDaks} currentUser={scientist} onEdit={handleUpdateClick} pageSize={completedPageSize} setPageSize={setCompletedPageSize} currentPage={completedPage} setCurrentPage={setCompletedPage} searchQuery={searchQuery} />
        </div>
      </section>
      
      {editingDak && (
        <div style={{ position: 'fixed', top: '0', left: '0', right: '0', bottom: '0', backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: '1000' }} onClick={handleClear}>
          <form onSubmit={handleSubmit} onClick={(e) => e.stopPropagation()} style={{ backgroundColor: '#fff', borderRadius: '12px', padding: '32px', width: '90%', maxWidth: '600px', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 20px 60px rgba(0,0,0,0.3)', position: 'relative' }}>
            <button 
              type="button" 
              onClick={handleClear} 
              style={{
                position: 'absolute',
                top: '16px',
                right: '16px',
                background: 'none',
                border: 'none',
                padding: '0',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                zIndex: 10
              }}
              title="Close"
            >
              <CloseCircleOutlined style={{ fontSize: '28px', color: '#dc2626' }} />
            </button>
            
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', paddingRight: '40px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#003366', margin: '0' }}>Update DAK {editingDak.dakNo}</h2>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
              <div>
                <label style={{ display: 'block', fontWeight: '600', color: '#003366', marginBottom: '6px', fontSize: '13px' }}>Letter No *</label>
                <input 
                  type="text" 
                  name="letter_no" 
                  value={form.letter_no} 
                  onChange={handleFormChange} 
                  required 
                  style={{ 
                    width: '100%', 
                    padding: '10px 12px', 
                    border: '1px solid #d1d5db', 
                    borderRadius: '8px', 
                    fontSize: '13px', 
                    boxSizing: 'border-box',
                    color: '#1f2937'
                  }} 
                />
              </div>
              <div>
                <label style={{ display: 'block', fontWeight: '600', color: '#003366', marginBottom: '6px', fontSize: '13px' }}>Letter Date *</label>
                <DatePicker
                  value={form.letter_date}
                  onChange={handleDateChange}
                  format="DD-MM-YYYY"
                  style={{ 
                    width: '100%', 
                    height: '38px'
                  }}
                  required
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontWeight: '600', color: '#003366', marginBottom: '6px', fontSize: '13px' }}>Mode of Reply *</label>
                <select name="mode_of_reply" value={form.mode_of_reply} onChange={handleFormChange} required style={{ width: '100%', padding: '10px 12px', border: '1px solid #d1d5db', borderRadius: '8px', fontSize: '13px', boxSizing: 'border-box', color: '#1f2937', backgroundColor: '#fff' }}>
                  <option value="">Select Mode</option>
                  <option value="drona">Drona</option>
                  <option value="post">Post</option>
                  <option value="byhand">By Hand</option>
                  <option value="email">Email</option>
                </select>
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontWeight: '600', color: '#003366', marginBottom: '6px', fontSize: '13px' }}>Remarks</label>
                <textarea 
                  name="remarks" 
                  value={form.remarks} 
                  onChange={handleFormChange} 
                  style={{ 
                    width: '100%', 
                    padding: '10px 12px', 
                    border: '1px solid #d1d5db', 
                    borderRadius: '8px', 
                    fontSize: '13px', 
                    boxSizing: 'border-box', 
                    minHeight: '100px', 
                    fontFamily: 'inherit', 
                    color: '#1f2937',
                    backgroundColor: '#ffffff'
                  }} 
                />
              </div>
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ display: 'block', fontWeight: '600', color: '#003366', marginBottom: '6px', fontSize: '13px' }}>Attachment - PDF only (Max 10MB)</label>
                <input 
                  type="file" 
                  name="user_attachment" 
                  onChange={handleFormChange}
                  id="dakFileInput"
                  accept=".pdf"
                  style={{ display: 'none' }}
                />
                <div style={{ 
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  justifyContent: 'space-between'
                }}>
                  <button
                    type="button"
                    onClick={() => document.getElementById('dakFileInput').click()}
                    style={{
                      flex: 1,
                      padding: '10px 12px',
                      border: '1px solid #d1d5db',
                      borderRadius: '8px',
                      fontSize: '13px',
                      boxSizing: 'border-box',
                      backgroundColor: '#fff',
                      color: '#374151',
                      fontWeight: '600',
                      cursor: 'pointer',
                      textAlign: 'center'
                    }}
                  >
                    Choose PDF File
                  </button>
                  {form.user_attachment && (
                    <div style={{ 
                      display: 'flex', 
                      alignItems: 'center', 
                      gap: '8px', 
                      flex: 1, 
                      backgroundColor: '#dcfce7', 
                      padding: '10px 12px', 
                      borderRadius: '8px', 
                      border: '1px solid #86efac' 
                    }}>
                      <span style={{ 
                        color: '#166534', 
                        fontSize: '12px', 
                        fontWeight: '600', 
                        overflow: 'hidden', 
                        textOverflow: 'ellipsis', 
                        whiteSpace: 'nowrap', 
                        flex: 1 
                      }}>
                        ✅ {form.user_attachment.name} ({(form.user_attachment.size / (1024 * 1024)).toFixed(2)}MB)
                      </span>
                      <button
                        type="button"
                        onClick={() => setForm(f => ({ ...f, user_attachment: null }))}
                        style={{
                          background: 'none',
                          border: 'none',
                          fontSize: '16px',
                          color: '#dc2626',
                          cursor: 'pointer',
                          padding: '0',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                          fontWeight: 'bold'
                        }}
                        title="Remove file"
                      >
                        ×
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'flex-end' }}>
              <button type="button" onClick={handleClear} style={{ padding: '10px 20px', border: '1px solid #d1d5db', borderRadius: '8px', backgroundColor: '#fff', color: '#374151', fontWeight: '600', cursor: 'pointer', fontSize: '13px' }}>Cancel</button>
              <button type="submit" style={{ padding: '10px 20px', border: 'none', borderRadius: '8px', backgroundColor: '#003366', color: '#fff', fontWeight: '600', cursor: 'pointer', fontSize: '13px' }}>Update DAK</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
