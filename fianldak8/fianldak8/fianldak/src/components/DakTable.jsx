import React, { useState, useMemo } from 'react';
import { Table, Tag, Popconfirm, message, Tooltip, Button, Input, Select, Drawer, Divider, DatePicker } from 'antd';
import { EditOutlined, DeleteOutlined, EyeOutlined, SearchOutlined, FilterOutlined, ClearOutlined, FileExcelOutlined } from '@ant-design/icons';
import { deleteDak } from '../api/dakApi';
import DakFormModal from './DakFormModal';
import DakViewModal from './DakViewModal';
import DakExportModal from './DakExportModal';
import dayjs from 'dayjs';

// HighlightText utility for color search/highlight
function HighlightText({ text, query }) {
  if (!query || !text) return <span>{text}</span>;

  const q = query.toLowerCase();
  const t = String(text);
  const idx = t.toLowerCase().indexOf(q);

  if (idx === -1) return <span>{text}</span>;

  return (
    <span>
      {t.substring(0, idx)}
      <span style={{ backgroundColor: '#fbbf24', fontWeight: 600, padding: '2px 0' }}>
        {t.substring(idx, idx + q.length)}
      </span>
      {t.substring(idx + q.length)}
    </span>
  );
}

export default function DakTable({ daks, refreshDaks, currentFilter }) {
  const [selectedDak, setSelectedDak] = useState(null);
  const [isViewMode, setIsViewMode] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [filterDrawerOpen, setFilterDrawerOpen] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [pageSize, setPageSize] = useState(10);

  const [tempStatusFilter, setTempStatusFilter] = useState(null);
  const [tempOrgFilter, setTempOrgFilter] = useState(null);
  const [tempNomenclatureFilter, setTempNomenclatureFilter] = useState(null);
  const [tempScientistFilter, setTempScientistFilter] = useState(null);
  const [tempDateRange, setTempDateRange] = useState(null);

  const [statusFilter, setStatusFilter] = useState(null);
  const [orgFilter, setOrgFilter] = useState(null);
  const [nomenclatureFilter, setNomenclatureFilter] = useState(null);
  const [scientistFilter, setScientistFilter] = useState(null);
  const [dateRange, setDateRange] = useState(null);

  const uniqueOrgs = Array.from(new Set(daks.map(d => d.orgOrCorresp).filter(Boolean))).sort();
  const uniqueNomenclatures = Array.from(new Set(daks.map(d => d.nomenclature).filter(Boolean))).sort();

  const uniqueScientists = Array.from(new Set(
    daks.flatMap(d => {
      const names = [];
      if (d.responsibleOfficer?.name) names.push(d.responsibleOfficer.name);
      if (d.coordinator?.name) names.push(d.coordinator.name);
      if (d.otherResponsibleOfficers?.length) {
        d.otherResponsibleOfficers.forEach(o => {
          if (o.officer?.name) names.push(o.officer.name);
        });
      }
      return names;
    })
  )).sort();

  const sortedDaks = useMemo(() => {
    return [...daks].sort((a, b) => {
      const dateA = dayjs(a.dakEntryDate);
      const dateB = dayjs(b.dakEntryDate);
      return dateB.diff(dateA);
    });
  }, [daks]);

  const filteredDaks = useMemo(() => {
    return sortedDaks.filter((dak) => {
      const searchLower = searchText.toLowerCase();

      const recDate = dak.recDate ? dayjs(dak.recDate).format('DD/MM/YYYY') : '';
      const recDateAlt = dak.recDate ? dayjs(dak.recDate).format('DD-MM-YY') : '';

      const compDate = dak.dateOfComp ? dayjs(dak.dateOfComp).format('DD/MM/YYYY') : '';
      const compDateAlt = dak.dateOfComp ? dayjs(dak.dateOfComp).format('DD-MM-YY') : '';

      const actCompDate = dak.actDateOfComp ? dayjs(dak.actDateOfComp).format('DD/MM/YYYY') : '';
      const actCompDateAlt = dak.actDateOfComp ? dayjs(dak.actDateOfComp).format('DD-MM-YY') : '';

      const responsibleOfficer = dak.responsibleOfficer?.name?.toLowerCase() || '';
      const coordinator = dak.coordinator?.name?.toLowerCase() || '';
      const otherOfficers = dak.otherResponsibleOfficers?.map(o => o.officer?.name?.toLowerCase()).join(' ') || '';

      const matchesSearch =
        !searchText ||
        (dak.dakNo || '').toLowerCase().includes(searchLower) ||
        (dak.nomenclature || '').toLowerCase().includes(searchLower) ||
        (dak.orgOrCorresp || '').toLowerCase().includes(searchLower) ||
        (dak.directorRemarks || '').toLowerCase().includes(searchLower) ||
        (dak.modeOfReply || '').toLowerCase().includes(searchLower) ||
        responsibleOfficer.includes(searchLower) ||
        coordinator.includes(searchLower) ||
        otherOfficers.includes(searchLower) ||
        recDate.includes(searchText) ||
        recDateAlt.includes(searchText) ||
        compDate.includes(searchText) ||
        compDateAlt.includes(searchText) ||
        actCompDate.includes(searchText) ||
        actCompDateAlt.includes(searchText);

      const matchesStatus = !statusFilter || (dak.status || '').toLowerCase() === statusFilter.toLowerCase();
      const matchesOrg = !orgFilter || dak.orgOrCorresp === orgFilter;
      const matchesNomenclature = !nomenclatureFilter || dak.nomenclature === nomenclatureFilter;
      const matchesScientist = !scientistFilter ||
        dak.responsibleOfficer?.name === scientistFilter ||
        dak.coordinator?.name === scientistFilter ||
        dak.otherResponsibleOfficers?.some(o => o.officer?.name === scientistFilter);

      let matchesDateRange = true;
      if (dateRange && dateRange[0] && dateRange[1]) {
        const dakDate = new Date(dak.dakEntryDate);
        const startDate = dateRange[0].toDate();
        const endDate = dateRange[1].toDate();
        matchesDateRange = dakDate >= startDate && dakDate <= endDate;
      }

      return matchesSearch && matchesStatus && matchesOrg && matchesNomenclature && matchesScientist && matchesDateRange;
    });
  }, [sortedDaks, searchText, statusFilter, orgFilter, nomenclatureFilter, scientistFilter, dateRange]);

  const openFileInNewTab = (filePath, fileName) => {
    if (filePath) {
      window.open(filePath, '_blank');
    } else {
      message.warning('File path not available');
    }
  };

  // Columns with highlight in relevant places
  const baseColumns = [
    {
      title: 'S.No',
      key: 'serial',
      width: 50,
      render: (text, record, index) => index + 1,
    },
    {
      title: 'DAK No',
      dataIndex: 'dakNo',
      key: 'dakNo',
      width: 70,
      sorter: (a, b) => (a.dakNo || '').localeCompare(b.dakNo || ''),
      render: (text) => <HighlightText text={text || '-'} query={searchText} />,
    },
    {
      title: 'Receipt Date',
      dataIndex: 'recDate',
      key: 'recDate',
      width: 80,
      sorter: (a, b) => dayjs(a.recDate).diff(dayjs(b.recDate)),
      render: (date) => <HighlightText text={date ? dayjs(date).format('DD-MM-YY') : '-'} query={searchText} />,
    },
    {
      title: 'Origin of coorrespondence',
      dataIndex: 'orgOrCorresp',
      key: 'orgOrCorresp',
      width: 95,
      sorter: (a, b) => (a.orgOrCorresp || '').localeCompare(b.orgOrCorresp || ''),
      render: (text) => (
        <Tooltip title={text}>
          <HighlightText text={text && text.length > 20 ? `${text.substring(0, 20)}...` : text || '-'} query={searchText} />
        </Tooltip>
      ),
    },
    {
      title: 'Nomenclature',
      dataIndex: 'nomenclature',
      key: 'nomenclature',
      width: 100,
      sorter: (a, b) => (a.nomenclature || '').localeCompare(b.nomenclature || ''),
      render: (text) => (
        <Tooltip title={text}>
          <HighlightText text={text && text.length > 25 ? `${text.substring(0, 25)}...` : text || '-'} query={searchText} />
        </Tooltip>
      ),
    },
    {
      title: 'Responsible Officer',
      key: 'responsibleOfficer',
      width: 110,
      sorter: (a, b) => (a.responsibleOfficer?.name || '').localeCompare(b.responsibleOfficer?.name || ''),
      render: (text, record) => {
        if (!record.responsibleOfficer) return '-';
        return (
          <Tooltip title={`${record.responsibleOfficer.name} (${record.responsibleOfficer.designation})`}>
            <HighlightText text={`${record.responsibleOfficer.name} (${record.responsibleOfficer.designation?.substring(0, 8)})`} query={searchText} />
          </Tooltip>
        );
      },
    },
    {
      title: 'Coordinator',
      key: 'coordinator',
      width: 110,
      sorter: (a, b) => (a.coordinator?.name || '').localeCompare(b.coordinator?.name || ''),
      render: (text, record) => {
        if (!record.coordinator) return '-';
        return (
          <Tooltip title={`${record.coordinator.name} (${record.coordinator.designation})`}>
            <HighlightText text={`${record.coordinator.name} (${record.coordinator.designation?.substring(0, 8)})`} query={searchText} />
          </Tooltip>
        );
      },
    },
    {
      title: 'Other responsible Officers',
      key: 'otherOfficers',
      width: 140,
      sorter: (a, b) => {
        const aCount = a.otherResponsibleOfficers?.length || 0;
        const bCount = b.otherResponsibleOfficers?.length || 0;
        return aCount - bCount;
      },
      render: (text, record) => {
        if (!record.otherResponsibleOfficers || record.otherResponsibleOfficers.length === 0) return '-';
        return (
          <div style={{ fontSize: '11px' }}>
            {record.otherResponsibleOfficers.map((item, idx) => (
              <Tooltip key={idx} title={`${item.officer?.name} (${item.officer?.designation})`}>
                <HighlightText text={`${item.officer?.name} (${item.officer?.designation?.substring(0, 8)})`} query={searchText} />
              </Tooltip>
            ))}
          </div>
        );
      },
    },
    {
      title: 'Probalble Comp. Date',
      dataIndex: 'dateOfComp',
      key: 'dateOfComp',
      width: 80,
      sorter: (a, b) => dayjs(a.dateOfComp).diff(dayjs(b.dateOfComp)),
      render: (date) => <HighlightText text={date ? dayjs(date).format('DD-MM-YY') : '-'} query={searchText} />,
    },
    {
      title: 'Actual Comp date',
      dataIndex: 'actDateOfComp',
      key: 'actDateOfComp',
      width: 80,
      sorter: (a, b) => dayjs(a.actDateOfComp).diff(dayjs(b.actDateOfComp)),
      render: (date) => <HighlightText text={date ? dayjs(date).format('DD-MM-YY') : '-'} query={searchText} />,
    },
    {
      title: 'Director Remarks',
      dataIndex: 'directorRemarks',
      key: 'directorRemarks',
      width: 100,
      sorter: (a, b) => (a.directorRemarks || '').localeCompare(b.directorRemarks || ''),
      render: (text) => (
        <Tooltip title={text}>
          <HighlightText text={text && text.length > 20 ? `${text.substring(0, 20)}...` : text || '-'} query={searchText} />
        </Tooltip>
      ),
    },
    {
      title: 'Mode Of Reply',
      dataIndex: 'modeOfReply',
      key: 'modeOfReply',
      width: 70,
      sorter: (a, b) => (a.modeOfReply || '').localeCompare(b.modeOfReply || ''),
      render: (text) => <HighlightText text={text || '-'} query={searchText} />,
    },
    {
      title: 'Director Attachement',
      key: 'attachments',
      width: 90,
      render: (text, record) => {
        const hasDAK = record.dakAttachmentPath || record.originalDakAttachmentName;
        const constructFileUrl = (filePath) => {
          if (!filePath) return null;
          const cleanPath = filePath.startsWith('/') ? filePath.substring(1) : filePath;
          return `http://localhost:8080/api/files/${cleanPath}`;
        };
        return (
          <div style={{ fontSize: '11px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
            {hasDAK && (
              <Button
                type="link"
                size="small"
                onClick={() => {
                  const fileUrl = constructFileUrl(record.dakAttachmentPath);
                  if (fileUrl) {
                    window.open(fileUrl, '_blank');
                  } else {
                    message.warning('File path not available');
                  }
                }}
                style={{ padding: 0, height: 'auto', lineHeight: '1.5' }}
              >
                📎 DAK
              </Button>
            )}
            {!hasDAK && <span>-</span>}
          </div>
        );
      },
    },
    {
      title: 'Actions',
      key: 'actions',
      fixed: 'right',
      width: 80,
      render: (_, record) => {
        const isCompleted = record.status?.toLowerCase() === 'completed';
        return (
          <div style={{ display: 'flex', gap: 4 }}>
            <Tooltip title={isCompleted ? 'View' : 'Edit'}>
              <Button
                type="text"
                shape="circle"
                size="small"
                icon={
                  isCompleted ? (
                    <EyeOutlined style={{ color: 'green' }} />
                  ) : (
                    <EditOutlined style={{ color: '#1890ff' }} />
                  )
                }
                onClick={() => {
                  const normalizedData = {
                    ...record,
                    orgOrCorresp: record.orgOrCorresp || record.origin || '',
                    nomenclature: record.nomenclature || record.NOMENCLATURE || '',
                    dakNo: record.dakNo || record.DAK_NO || '',
                    recDate: record.recDate || record.EC_DATE || null,
                    dateOfComp: record.dateOfComp || record.DATE_OF_COMP || null,
                    responsibleOfficer: record.responsibleOfficer || record.RESP_OFFICER || null,
                    coordinator: record.coordinator || record.CO_ORD || null,
                    otherResponsibleOfficers:
                      record.otherResponsibleOfficers || record.MONITORING_OFFICERS || [],
                    directorRemarks: record.directorRemarks || record.DIRECTOR_REMARKS || '',
                    dakAttachmentPath: record.dakAttachmentPath || null,
                    resAttachmentPath: record.resAttachmentPath || null,
                    originalDakAttachmentName: record.originalDakAttachmentName || null,
                    originalResAttachmentName: record.originalResAttachmentName || null,
                    modeOfReply: record.modeOfReply || record.MODE_OF_REPLY || '',
                    actualDateOfCompletion:
                      record.actualDateOfCompletion || record.ACTUAL_DATE_OF_COMPLETION || null,
                  };

                  setSelectedDak(normalizedData);
                  setIsViewMode(isCompleted);
                }}
              />
            </Tooltip>
            {!isCompleted && (
              <Popconfirm
                title="Are you sure to delete this DAK?"
                placement="top"
                onConfirm={async () => {
                  try {
                    await deleteDak(record.dakId);
                    message.success('DAK deleted successfully');
                    refreshDaks();
                  } catch (error) {
                    console.error('Delete failed:', error);
                    message.error('Failed to delete DAK');
                  }
                }}
                okText="Yes"
                cancelText="No"
              >
                <Tooltip title="Delete">
                  <Button
                    type="text"
                    shape="circle"
                    size="small"
                    icon={<DeleteOutlined style={{ color: '#ff4d4f' }} />}
                    aria-label="Delete"
                  />
                </Tooltip>
              </Popconfirm>
            )}
          </div>
        );
      },
    },
  ];

  const columns = currentFilter === 'All'
    ? [
        baseColumns[0],
        baseColumns[1],
        baseColumns[2],
        {
          title: 'Status',
          dataIndex: 'status',
          key: 'status',
          width: 80,
          sorter: (a, b) => (a.status || '').localeCompare(b.status || ''),
          filters: [
            { text: 'Pending', value: 'Pending' },
            { text: 'Completed', value: 'Completed' },
          ],
          onFilter: (value, record) =>
            (record.status || '').toLowerCase().trim() === value.toLowerCase().trim(),
          render: (status) => (
            <Tag color={status?.toLowerCase() === 'completed' ? 'green' : 'orange'}>
              {status?.charAt(0).toUpperCase() + status?.slice(1)}
            </Tag>
          ),
        },
        ...baseColumns.slice(3),
      ]
    : baseColumns;

  const handleApplyFilters = () => {
    setStatusFilter(tempStatusFilter);
    setOrgFilter(tempOrgFilter);
    setNomenclatureFilter(tempNomenclatureFilter);
    setScientistFilter(tempScientistFilter);
    setDateRange(tempDateRange);
    setFilterDrawerOpen(false);
    message.success('Filters applied');
  };

  const handleClearFilters = () => {
    setTempStatusFilter(null);
    setTempOrgFilter(null);
    setTempNomenclatureFilter(null);
    setTempScientistFilter(null);
    setTempDateRange(null);
    setStatusFilter(null);
    setOrgFilter(null);
    setNomenclatureFilter(null);
    setScientistFilter(null);
    setDateRange(null);
    message.info('All filters cleared');
  };

  return (
    <>
      <div style={{ marginBottom: '16px', display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <Input
            placeholder="Search DAK No, Organization, Officer, Date, Remarks..."
            prefix={<SearchOutlined style={{ color: '#1890ff' }} />}
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
            allowClear
            size="large"
            style={{ flex: 1, maxWidth: '450px', borderColor: '#d9e8ff', backgroundColor: '#f5f9ff' }}
          />
          <Button type="default" size="large" icon={<FilterOutlined />} onClick={() => setFilterDrawerOpen(true)} style={{ borderColor: '#1890ff', color: '#1890ff' }}>
            Filter
          </Button>
        </div>
        <Button type="default" size="large" icon={<FileExcelOutlined />} onClick={() => setExportModalOpen(true)} style={{ borderColor: '#52c41a', color: '#52c41a' }}>
          Export
        </Button>
      </div>
      <div style={{ overflowX: 'auto', width: '100%' }}>
        <Table
          columns={columns}
          dataSource={filteredDaks}
          rowKey="dakId"
          pagination={{ pageSize: pageSize, showSizeChanger: false, position: ['bottomCenter'] }}
          scroll={{ x: 'max-content' }}
          bordered
          size="small"
          style={{ width: '100%' }}
        />
      </div>
      <Drawer title="Filter DAKs" placement="right" onClose={() => setFilterDrawerOpen(false)} open={filterDrawerOpen} width={380}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', height: '100%' }}>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#262626' }}>Status</label>
            <Select placeholder="Select Status" style={{ width: '100%' }} size="large" onChange={setTempStatusFilter} value={tempStatusFilter} allowClear
              options={[{ label: 'Pending', value: 'Pending' }, { label: 'Completed', value: 'Completed' }]} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#262626' }}>Origin</label>
            <Select placeholder="Select Organization" style={{ width: '100%' }} size="large" onChange={setTempOrgFilter} value={tempOrgFilter} allowClear showSearch
              filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
              options={uniqueOrgs.map(org => ({ label: org, value: org }))} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#262626' }}>Nomenclature</label>
            <Select placeholder="Select Nomenclature" style={{ width: '100%' }} size="large" onChange={setTempNomenclatureFilter} value={tempNomenclatureFilter} allowClear showSearch
              filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
              options={uniqueNomenclatures.map(nom => ({ label: nom, value: nom }))} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#262626' }}>Scientist</label>
            <Select placeholder="Select Scientist" style={{ width: '100%' }} size="large" onChange={setTempScientistFilter} value={tempScientistFilter} allowClear showSearch
              filterOption={(input, option) => (option?.label ?? '').toLowerCase().includes(input.toLowerCase())}
              options={uniqueScientists.map(scientist => ({ label: scientist, value: scientist }))} />
          </div>
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#262626' }}>Date Range</label>
            <DatePicker.RangePicker style={{ width: '100%' }} size="large" onChange={setTempDateRange} value={tempDateRange} format="DD/MM/YYYY" />
          </div>
          <div style={{ flex: 1 }} />
          <Divider style={{ marginTop: 'auto', marginBottom: '12px' }} />
          <div style={{ display: 'flex', gap: '10px' }}>
            <Button type="primary" size="large" onClick={handleApplyFilters} style={{ flex: 1, backgroundColor: '#1890ff', borderColor: '#1890ff' }}>
              Apply
            </Button>
            <Button type="default" danger size="large" icon={<ClearOutlined />} onClick={handleClearFilters} style={{ flex: 1 }}>
              Clear
            </Button>
          </div>
        </div>
      </Drawer>
      <DakExportModal open={exportModalOpen} data={filteredDaks} closeModal={() => setExportModalOpen(false)} />
      {selectedDak && (
        <>
          {isViewMode ? (
            <DakViewModal open={Boolean(selectedDak)} data={selectedDak} closeModal={() => { setSelectedDak(null); setIsViewMode(false); }} />
          ) : (
            <DakFormModal open={Boolean(selectedDak)} initialValues={selectedDak} isUpdate={true} closeModal={() => { setSelectedDak(null); setIsViewMode(false); refreshDaks(); }} />
          )}
        </>
      )}
    </>
  );
}
