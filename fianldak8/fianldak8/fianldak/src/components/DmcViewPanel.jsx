import React, { useState, useEffect } from 'react';
import { Button, Layout, Radio, Input, Table, message, Select } from 'antd';
import { 
  CloseOutlined, 
  FileTextOutlined, 
  SearchOutlined,
  DownloadOutlined 
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { fetchDaks } from '../api/dakApi';
import DakExportModal from './DakExportModal';
import './DmcViewPanel.css';

const { Header, Content } = Layout;
const { Option } = Select;

// HighlightText component for coloring matches:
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

// Base URL for file downloads
const BASE_URL = 'http://localhost:8080/api';

const DmcViewPanel = ({ visible, onClose }) => {
  const [allDaks, setAllDaks] = useState([]);
  const [filteredDaks, setFilteredDaks] = useState([]);
  const [searchText, setSearchText] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(false);
  const [exportModalOpen, setExportModalOpen] = useState(false);
  const [pageSize, setPageSize] = useState(10);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (visible) {
      loadDaks();
    }
  }, [visible]);

  const loadDaks = async () => {
    setLoading(true);
    try {
      const res = await fetchDaks();
      const cleanDaks = res.data.filter(dak => dak.deleteFlag === 'N');
      const sortedDaks = cleanDaks.sort((a, b) => {
        const dateA = a.dakEntryDate ? dayjs(a.dakEntryDate) : dayjs(0);
        const dateB = b.dakEntryDate ? dayjs(b.dakEntryDate) : dayjs(0);
        return dateB.diff(dateA);
      });
      setAllDaks(sortedDaks);
      setFilteredDaks(sortedDaks);
    } catch (error) {
      message.error('Failed to load DAKs!');
    } finally {
      setLoading(false);
    }
  };

  const getDaysDifference = (dak) => {
    if (!dak.dakEntryDate || !dak.recDate) return 0;
    const entryDate = dayjs(dak.dakEntryDate);
    const recDate = dayjs(dak.recDate);
    return entryDate.diff(recDate, 'day');
  };

  useEffect(() => {
    let filtered = allDaks;
    if (statusFilter === 'Completed') {
      filtered = filtered.filter(dak => dak.status === 'Completed');
    } else if (statusFilter === 'Pending') {
      filtered = filtered.filter(dak => dak.status === 'Pending');
    } else if (statusFilter === 'Pending>15') {
      filtered = filtered.filter(dak => {
        if (dak.status !== 'Pending') return false;
        const days = getDaysDifference(dak);
        return days > 15;
      });
    } else if (statusFilter === 'Pending(11-15)') {
      filtered = filtered.filter(dak => {
        if (dak.status !== 'Pending') return false;
        const days = getDaysDifference(dak);
        return days >= 11 && days <= 15;
      });
    } else if (statusFilter === 'Pending(6-10)') {
      filtered = filtered.filter(dak => {
        if (dak.status !== 'Pending') return false;
        const days = getDaysDifference(dak);
        return days >= 6 && days <= 10;
      });
    } else if (statusFilter === 'Pending(1-5)') {
      filtered = filtered.filter(dak => {
        if (dak.status !== 'Pending') return false;
        const days = getDaysDifference(dak);
        return days >= 1 && days <= 5;
      });
    }
    if (searchText) {
      const searchLower = searchText.toLowerCase();
      filtered = filtered.filter(dak => {
        const recDate = dayjs(dak.recDate).format('DD/MM/YYYY');
        const recDateAlt = dayjs(dak.recDate).format('DD-MM-YYYY');
        const compDate = dak.dateOfComp ? dayjs(dak.dateOfComp).format('DD/MM/YYYY') : '';
        const compDateAlt = dak.dateOfComp ? dayjs(dak.dateOfComp).format('DD-MM-YYYY') : '';
        const actCompDate = dak.actDateOfComp ? dayjs(dak.actDateOfComp).format('DD/MM/YYYY') : '';
        const actCompDateAlt = dak.actDateOfComp ? dayjs(dak.actDateOfComp).format('DD-MM-YYYY') : '';
        const entryDate = dak.dakEntryDate ? dayjs(dak.dakEntryDate).format('DD/MM/YYYY') : '';
        const entryDateAlt = dak.dakEntryDate ? dayjs(dak.dakEntryDate).format('DD-MM-YYYY') : '';
        const ionDate = dak.ionLetterDate ? dayjs(dak.ionLetterDate).format('DD/MM/YYYY') : '';
        const ionDateAlt = dak.ionLetterDate ? dayjs(dak.ionLetterDate).format('DD-MM-YYYY') : '';
        const otherOfficers = dak.otherResponsibleOfficers?.map(o =>
          `${o.officer.name} ${o.officer.designation}`
        ).join(' ').toLowerCase() || '';
        return (
          dak.dakNo?.toLowerCase().includes(searchLower) ||
          dak.nomenclature?.toLowerCase().includes(searchLower) ||
          dak.orgOrCorresp?.toLowerCase().includes(searchLower) ||
          dak.status?.toLowerCase().includes(searchLower) ||
          dak.responsibleOfficer?.name?.toLowerCase().includes(searchLower) ||
          dak.responsibleOfficer?.designation?.toLowerCase().includes(searchLower) ||
          dak.coordinator?.name?.toLowerCase().includes(searchLower) ||
          dak.coordinator?.designation?.toLowerCase().includes(searchLower) ||
          dak.modeOfReply?.toLowerCase().includes(searchLower) ||
          dak.ionLetterNo?.toLowerCase().includes(searchLower) ||
          dak.remarks?.toLowerCase().includes(searchLower) ||
          dak.directorRemarks?.toLowerCase().includes(searchLower) ||
          dak.originalDakAttachmentName?.toLowerCase().includes(searchLower) ||
          dak.originalResAttachmentName?.toLowerCase().includes(searchLower) ||
          otherOfficers.includes(searchLower) ||
          recDate.includes(searchText) ||
          recDateAlt.includes(searchText) ||
          compDate.includes(searchText) ||
          compDateAlt.includes(searchText) ||
          actCompDate.includes(searchText) ||
          actCompDateAlt.includes(searchText) ||
          entryDate.includes(searchText) ||
          entryDateAlt.includes(searchText) ||
          ionDate.includes(searchText) ||
          ionDateAlt.includes(searchText)
        );
      });
    }
    setFilteredDaks(filtered);
    setCurrentPage(1);
  }, [statusFilter, searchText, allDaks]);

  const handleExport = () => {
    if (filteredDaks.length === 0) {
      message.warning('No data to export!');
      return;
    }
    setExportModalOpen(true);
  };

  // Table columns with highlight for matching fields:
  const columns = [
    {
      title: 'S.No',
      key: 'sno',
      width: 60,
      render: (_, __, index) => (currentPage - 1) * pageSize + index + 1,
      fixed: 'left'
    },
    {
      title: 'DAK No',
      dataIndex: 'dakNo',
      key: 'dakNo',
      width: 120,
      fixed: 'left',
      sorter: (a, b) => (a.dakNo || '').localeCompare(b.dakNo || ''),
      render: (text) => <HighlightText text={text || '-'} query={searchText} />
    },
    {
      title: 'Received Date',
      dataIndex: 'recDate',
      key: 'recDate',
      width: 120,
      render: (date) => <HighlightText text={date ? dayjs(date).format('DD/MM/YYYY') : '-'} query={searchText} />,
      sorter: (a, b) => dayjs(a.recDate).unix() - dayjs(b.recDate).unix()
    },
    {
      title: 'Nomenclature',
      dataIndex: 'nomenclature',
      key: 'nomenclature',
      width: 200,
      sorter: (a, b) => (a.nomenclature || '').localeCompare(b.nomenclature || ''),
      render: (text) => <HighlightText text={text || '-'} query={searchText} />
    },
    {
      title: 'Organization',
      dataIndex: 'orgOrCorresp',
      key: 'orgOrCorresp',
      width: 200,
      sorter: (a, b) => (a.orgOrCorresp || '').localeCompare(b.orgOrCorresp || ''),
      render: (text) => <HighlightText text={text || '-'} query={searchText} />
    },
    {
      title: 'Responsible Officer',
      dataIndex: 'responsibleOfficer',
      key: 'responsibleOfficer',
      width: 200,
      render: (officer) => officer ? 
        <HighlightText text={`${officer.name} (${officer.designation || '-'})`} query={searchText} />
        : '-',
      sorter: (a, b) => (a.responsibleOfficer?.name || '').localeCompare(b.responsibleOfficer?.name || '')
    },
    {
      title: 'Coordinator',
      dataIndex: 'coordinator',
      key: 'coordinator',
      width: 200,
      render: (coordinator) => coordinator ? 
        <HighlightText text={`${coordinator.name} (${coordinator.designation || '-'})`} query={searchText} />
        : '-',
      sorter: (a, b) => (a.coordinator?.name || '').localeCompare(b.coordinator?.name || '')
    },
    {
      title: 'Other Officers',
      dataIndex: 'otherResponsibleOfficers',
      key: 'otherOfficers',
      width: 250,
      render: (officers) => officers && officers.length > 0 ? 
        officers.map((o, i) => <span key={i}><HighlightText text={`${o.officer.name} (${o.officer.designation})`} query={searchText} />{i < officers.length - 1 ? ', ' : ''}</span>) : '-'
    },
    {
      title: 'Completion Date',
      dataIndex: 'dateOfComp',
      key: 'dateOfComp',
      width: 130,
      render: (date) => <HighlightText text={date ? dayjs(date).format('DD/MM/YYYY') : '-'} query={searchText} />,
      sorter: (a, b) => {
        if (!a.dateOfComp) return 1;
        if (!b.dateOfComp) return -1;
        return dayjs(a.dateOfComp).unix() - dayjs(b.dateOfComp).unix();
      }
    },
    {
      title: 'Actual Completion',
      dataIndex: 'actDateOfComp',
      key: 'actDateOfComp',
      width: 140,
      render: (date) => <HighlightText text={date ? dayjs(date).format('DD/MM/YYYY') : '-'} query={searchText} />,
      sorter: (a, b) => {
        if (!a.actDateOfComp) return 1;
        if (!b.actDateOfComp) return -1;
        return dayjs(a.actDateOfComp).unix() - dayjs(b.actDateOfComp).unix();
      }
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status) => (
        <span className={`dmc-status-badge ${status?.toLowerCase()}`}>
          <HighlightText text={status || '-'} query={searchText} />
        </span>
      ),
      sorter: (a, b) => (a.status || '').localeCompare(b.status || '')
    },
    {
      title: 'Mode of Reply',
      dataIndex: 'modeOfReply',
      key: 'modeOfReply',
      width: 120,
      sorter: (a, b) => (a.modeOfReply || '').localeCompare(b.modeOfReply || ''),
      render: (text) => <HighlightText text={text || '-'} query={searchText} />
    },
    {
      title: 'ION Letter No',
      dataIndex: 'ionLetterNo',
      key: 'ionLetterNo',
      width: 150,
      sorter: (a, b) => (a.ionLetterNo || '').localeCompare(b.ionLetterNo || ''),
      render: (text) => <HighlightText text={text || '-'} query={searchText} />
    },
    {
      title: 'ION Letter Date',
      dataIndex: 'ionLetterDate',
      key: 'ionLetterDate',
      width: 130,
      render: (date) => <HighlightText text={date ? dayjs(date).format('DD/MM/YYYY') : '-'} query={searchText} />,
      sorter: (a, b) => {
        if (!a.ionLetterDate) return 1;
        if (!b.ionLetterDate) return -1;
        return dayjs(a.ionLetterDate).unix() - dayjs(b.ionLetterDate).unix();
      }
    },
    {
      title: 'Remarks',
      dataIndex: 'remarks',
      key: 'remarks',
      width: 200,
      sorter: (a, b) => (a.remarks || '').localeCompare(b.remarks || ''),
      render: (text) => <HighlightText text={text || '-'} query={searchText} />
    },
    {
      title: 'Director Remarks',
      dataIndex: 'directorRemarks',
      key: 'directorRemarks',
      width: 200,
      sorter: (a, b) => (a.directorRemarks || '').localeCompare(b.directorRemarks || ''),
      render: (text) => <HighlightText text={text || '-'} query={searchText} />
    },
    {
      title: 'Entry Date',
      dataIndex: 'dakEntryDate',
      key: 'dakEntryDate',
      width: 120,
      render: (date) => <HighlightText text={date ? dayjs(date).format('DD/MM/YYYY') : '-'} query={searchText} />,
      defaultSortOrder: 'descend',
      sorter: (a, b) => {
        if (!a.dakEntryDate) return 1;
        if (!b.dakEntryDate) return -1;
        return dayjs(a.dakEntryDate).unix() - dayjs(b.dakEntryDate).unix();
      }
    },
    {
      title: 'DAK Attachment',
      dataIndex: 'originalDakAttachmentName',
      key: 'dakAttachment',
      width: 200,
      render: (filename, record) => {
        if (!filename) return '-';
        const filePath = record.dakAttachmentPath;
        const fileUrl = `${BASE_URL}/files/${filePath}`;
        return (
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="dmc-file-link"
          >
             <HighlightText text={filename} query={searchText} />
          </a>
        );
      },
      sorter: (a, b) => (a.originalDakAttachmentName || '').localeCompare(b.originalDakAttachmentName || '')
    },
    {
      title: 'Response Attachment',
      dataIndex: 'originalResAttachmentName',
      key: 'resAttachment',
      width: 200,
      render: (filename, record) => {
        if (!filename) return '-';
        const filePath = record.resAttachmentPath;
        const fileUrl = `${BASE_URL}/files/${filePath}`;
        return (
          <a
            href={fileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="dmc-file-link"
          >
            <HighlightText text={filename} query={searchText} />
          </a>
        );
      },
      sorter: (a, b) => (a.originalResAttachmentName || '').localeCompare(b.originalResAttachmentName || '')
    }
  ];

  if (!visible) return null;

  const stats = {
    total: allDaks.length,
    completed: allDaks.filter(d => d.status === 'Completed').length,
    pending: allDaks.filter(d => d.status === 'Pending').length,
    pendingOver15: allDaks.filter(d => d.status === 'Pending' && getDaysDifference(d) > 15).length,
    pending11to15: allDaks.filter(d => {
      if (d.status !== 'Pending') return false;
      const days = getDaysDifference(d);
      return days >= 11 && days <= 15;
    }).length,
    pending6to10: allDaks.filter(d => {
      if (d.status !== 'Pending') return false;
      const days = getDaysDifference(d);
      return days >= 6 && days <= 10;
    }).length,
    pending1to5: allDaks.filter(d => {
      if (d.status !== 'Pending') return false;
      const days = getDaysDifference(d);
      return days >= 1 && days <= 5;
    }).length
  };

  return (
    <div className="dmc-fullscreen-container">
      <Layout style={{ minHeight: '100vh', background: '#f0f2f5' }}>
        <Header
          style={{
            background: 'linear-gradient(135deg, #1890ff 0%, #096dd9 100%)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0 24px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <FileTextOutlined style={{ fontSize: 28, color: '#fff' }} />
            <h2 style={{ color: '#fff', margin: 0, fontSize: 24 }}>
              📋 DMC View
            </h2>
            <span style={{
              background: 'rgba(255, 255, 255, 0.2)',
              padding: '4px 12px',
              borderRadius: '12px',
              fontSize: 14,
              color: '#fff'
            }}>
              Total: {stats.total} | Completed: {stats.completed} | Pending: {stats.pending}
            </span>
          </div>
          
          <Button 
            icon={<CloseOutlined />}
            onClick={onClose}
            type="primary"
            danger
            size="large"
            style={{ borderRadius: '8px', fontWeight: 600 }}
          >
            Close
          </Button>
        </Header>
        <Content style={{ margin: 24, overflowY: 'auto', maxHeight: 'calc(100vh - 100px)', paddingBottom: 20 }}>
          <div className="dmc-radio-container">
            <Radio.Group 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              buttonStyle="solid"
              size="large"
            >
              <Radio.Button value="All">All DAKs ({stats.total})</Radio.Button>
              <Radio.Button value="Completed">Completed ({stats.completed})</Radio.Button>
              <Radio.Button value="Pending">Pending ({stats.pending})</Radio.Button>
              <Radio.Button value="Pending>15">Pending &gt;15 ({stats.pendingOver15})</Radio.Button>
              <Radio.Button value="Pending(11-15)">Pending (11-15) ({stats.pending11to15})</Radio.Button>
              <Radio.Button value="Pending(6-10)">Pending (6-10) ({stats.pending6to10})</Radio.Button>
              <Radio.Button value="Pending(1-5)">Pending (1-5) ({stats.pending1to5})</Radio.Button>
            </Radio.Group>
          </div>
          <div style={{ 
            background: 'white', 
            padding: '16px 20px', 
            borderRadius: '12px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.1)',
            marginTop: 16,
            marginBottom: 16,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flex: 1 }}>
              <Input
                placeholder="Search by any field, date (DD/MM/YYYY or DD-MM-YYYY)..."
                allowClear
                prefix={<SearchOutlined />}
                size="large"
                style={{ flex: 1, maxWidth: 600 }}
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 14, fontWeight: 500, color: '#595959' }}>
                Rows per page:
              </span>
              <Select
                value={pageSize}
                onChange={(value) => {
                  setPageSize(value);
                  setCurrentPage(1);
                }}
                style={{ width: 80 }}
                size="large"
              >
                <Option value={5}>5</Option>
                <Option value={10}>10</Option>
                <Option value={15}>15</Option>
                <Option value={20}>20</Option>
                <Option value={30}>30</Option>
              </Select>
              <Button 
                type="primary" 
                icon={<DownloadOutlined />}
                size="large"
                onClick={handleExport}
                style={{ background: '#52c41a', borderColor: '#52c41a', fontWeight: 600 }}
              >
                Export
              </Button>
            </div>
          </div>
          <Table
            columns={columns}
            dataSource={filteredDaks}
            rowKey="dakId"
            loading={loading}
            scroll={{ x: 2500 }}
            pagination={{
              current: currentPage,
              pageSize: pageSize,
              total: filteredDaks.length,
              position: ['bottomCenter'],
              showSizeChanger: false,
              showTotal: (total, range) => `${range[0]}-${range[1]} of ${total} records`,
              onChange: (page, size) => {
                setCurrentPage(page);
                setPageSize(size);
              }
            }}
            bordered
            size="small"
            className="dmc-table"
          />
        </Content>
      </Layout>
      <DakExportModal 
        open={exportModalOpen}
        data={filteredDaks}
        closeModal={() => setExportModalOpen(false)}
        currentUser={null}
      />
    </div>
  );
};

export default DmcViewPanel;
