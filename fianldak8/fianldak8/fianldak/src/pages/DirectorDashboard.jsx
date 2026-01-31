import React, { useEffect, useState } from 'react';
import { Button, Layout, Typography, message, Row, Col, Card, Space } from 'antd';
import { 
  PlusOutlined, 
  UserOutlined, 
  FileTextOutlined, 
  CheckCircleOutlined, 
  ClockCircleOutlined,
  EyeOutlined
} from '@ant-design/icons';
import { fetchDaks } from '../api/dakApi';
import DakTable from '../components/DakTable';
import DakFormModal from '../components/DakFormModal';
import DmcViewPanel from '../components/DmcViewPanel';

const { Content, Header } = Layout;
const { Title, Text } = Typography;

export default function DirectorDashboard() {
  const [daks, setDaks] = useState([]);
  const [activeTab, setActiveTab] = useState('All'); // Keep for filtering logic
  const [showModal, setShowModal] = useState(false);
  const [dmcViewVisible, setDmcViewVisible] = useState(false);
  const [selectedDakForDmc, setSelectedDakForDmc] = useState(null);

  const getDaks = async () => {
    try {
      const res = await fetchDaks();
      const cleanDaks = res.data.filter(dak => dak.deleteFlag === 'N');
      console.log("Fetched DAK statuses:", cleanDaks.map(d => d.status));
      setDaks(cleanDaks);
    } catch {
      message.error('Failed to fetch DAKs!');
    }
  };

  useEffect(() => { getDaks(); }, []);

  const filteredDaks = daks.filter(dak =>
    activeTab === 'All' ? true : dak.status === activeTab
  );

  const stats = {
    total: daks.length,
    pending: daks.filter(dak => dak.status === 'Pending').length,
    completed: daks.filter(dak => dak.status === 'Completed').length
  };

  return (
    <Layout style={{ minHeight: '100vh', background: '#f0f2f5' }}>
      <Header
  style={{
    background: '#001529',
    color: '#fff',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '0 24px',
    position: 'relative', // ✅ ADDED
    zIndex: 10 // ✅ ADDED to ensure buttons stay on top
  }}
>
  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
    <UserOutlined style={{ fontSize: 28, color: '#1890ff' }} />
    <Title 
      level={3} 
      style={{ 
        color: '#fff', 
        margin: 0,
        marginBottom: 0, // ✅ ADDED - Remove default margin
        paddingBottom: 0, // ✅ ADDED - Remove default padding
        borderBottom: 'none' // ✅ CRITICAL - Remove the underline decoration
      }}
    >
      DRDL Director Dashboard
    </Title>
  </div>
  
  <Space size="middle"> {/* ✅ CHANGED - Added size prop */}
    <Button 
      type="default" 
      icon={<EyeOutlined />} 
      onClick={() => setDmcViewVisible(true)}
      style={{ 
        background: '#fff',
        borderColor: '#1890ff',
        color: '#1890ff',
        position: 'relative', // ✅ ADDED
        zIndex: 100 // ✅ ADDED - Bring button to front
      }}
    >
      DMC View
    </Button>
    <Button 
      type="primary" 
      icon={<PlusOutlined />} 
      onClick={() => setShowModal(true)}
      style={{
        position: 'relative', // ✅ ADDED
        zIndex: 100 // ✅ ADDED - Bring button to front
      }}
    >
      Add New DAK
    </Button>
  </Space>
</Header>
      <Content style={{ margin: 24 }}>
        {/* ✅ CLICKABLE STAT CARDS */}
        <Row gutter={[24, 24]}>
          <Col xs={24} sm={8}>
            <Card 
              hoverable 
              bordered={false} 
              onClick={() => setActiveTab('All')}
              style={{ 
                borderRadius: 8, 
                boxShadow: activeTab === 'All' 
                  ? '0 4px 12px rgba(19, 194, 194, 0.3)' 
                  : '0 2px 8px rgba(0,0,0,0.1)',
                border: activeTab === 'All' ? '2px solid #13c2c2' : 'none',
                cursor: 'pointer',
                transition: 'all 0.3s'
              }}
            >
              <Space align="center">
                <FileTextOutlined style={{ fontSize: 28, color: '#13c2c2' }} />
                <div>
                  <Text type="secondary">Total DAKs</Text>
                  <Title level={3} style={{ margin: 0 }}>{stats.total}</Title>
                </div>
              </Space>
            </Card>
          </Col>
          
          <Col xs={24} sm={8}>
            <Card 
              hoverable 
              bordered={false} 
              onClick={() => setActiveTab('Pending')}
              style={{ 
                borderRadius: 8, 
                boxShadow: activeTab === 'Pending' 
                  ? '0 4px 12px rgba(250, 173, 20, 0.3)' 
                  : '0 2px 8px rgba(0,0,0,0.1)',
                border: activeTab === 'Pending' ? '2px solid #faad14' : 'none',
                cursor: 'pointer',
                transition: 'all 0.3s'
              }}
            >
              <Space align="center">
                <ClockCircleOutlined style={{ fontSize: 28, color: '#faad14' }} />
                <div>
                  <Text type="secondary">Pending DAKs</Text>
                  <Title level={3} style={{ margin: 0 }}>{stats.pending}</Title>
                </div>
              </Space>
            </Card>
          </Col>
          
          <Col xs={24} sm={8}>
            <Card 
              hoverable 
              bordered={false} 
              onClick={() => setActiveTab('Completed')}
              style={{ 
                borderRadius: 8, 
                boxShadow: activeTab === 'Completed' 
                  ? '0 4px 12px rgba(82, 196, 26, 0.3)' 
                  : '0 2px 8px rgba(0,0,0,0.1)',
                border: activeTab === 'Completed' ? '2px solid #52c41a' : 'none',
                cursor: 'pointer',
                transition: 'all 0.3s'
              }}
            >
              <Space align="center">
                <CheckCircleOutlined style={{ fontSize: 28, color: '#52c41a' }} />
                <div>
                  <Text type="secondary">Completed DAKs</Text>
                  <Title level={3} style={{ margin: 0 }}>{stats.completed}</Title>
                </div>
              </Space>
            </Card>
          </Col>
        </Row>

        {/* ✅ REMOVED TABS - Direct Table */}
        <div style={{ marginTop: 24 }}>
          <DakTable daks={filteredDaks} refreshDaks={getDaks} />
        </div>
      </Content>

      <DakFormModal open={showModal} closeModal={() => { setShowModal(false); getDaks(); }} />
      
      <DmcViewPanel 
        visible={dmcViewVisible}
        onClose={() => setDmcViewVisible(false)}
        dakData={selectedDakForDmc}
      />
    </Layout>
  );
}
