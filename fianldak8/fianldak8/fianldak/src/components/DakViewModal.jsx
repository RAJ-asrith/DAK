import React from "react";
import { Input, Tag, Typography, Button, Row, Col, Drawer } from "antd";
import {
  FileTextOutlined,
  CalendarOutlined,
  UserOutlined,
  TeamOutlined,
  FileOutlined,
  CheckCircleOutlined,
  CloseOutlined,
} from "@ant-design/icons";

const { Text, Title } = Typography;

export default function DakViewModal({ open, data, closeModal }) {
  if (!data) return null;

  const formatOfficer = (officer) => {
    if (!officer) return "N/A";
    if (typeof officer === "string") return officer;
    if (typeof officer === "object") {
      return `${officer.name || "N/A"}${officer.designation ? ` (${officer.designation})` : ""}`;
    }
    return "N/A";
  };

  const getFileUrl = (filePath) => {
    if (!filePath) return null;
    return `http://localhost:8080/api/files/${filePath}`;
  };

  const SectionCard = ({ children, icon, title }) => (
    <div style={{
      backgroundColor: "#ffffff",
      padding: "28px",
      borderRadius: "12px",
      marginBottom: "24px",
      border: "1px solid #e8f1ff",
      boxShadow: "0 4px 16px rgba(24, 144, 255, 0.08)",
      transition: "all 0.3s ease",
      background: "linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)"
    }}
    onMouseEnter={(e) => {
      e.currentTarget.style.boxShadow = "0 6px 24px rgba(24, 144, 255, 0.12)";
      e.currentTarget.style.transform = "translateY(-2px)";
    }}
    onMouseLeave={(e) => {
      e.currentTarget.style.boxShadow = "0 4px 16px rgba(24, 144, 255, 0.08)";
      e.currentTarget.style.transform = "translateY(0)";
    }}>
      {title && (
        <div style={{
          color: "#1890ff",
          marginBottom: "28px",
          fontSize: "15px",
          fontWeight: "700",
          display: "flex",
          alignItems: "center",
          gap: "10px",
          paddingBottom: "16px",
          borderBottom: "2px solid #e8f1ff"
        }}>
          {icon}
          {title}
        </div>
      )}
      {children}
    </div>
  );

  const FormField = ({ label, value, icon, span = 24 }) => (
    <Col xs={24} lg={span} style={{ marginBottom: "20px" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <Text strong style={{
          fontSize: "13px",
          color: "#1890ff",
          marginBottom: "10px",
          letterSpacing: "0.5px",
          textTransform: "uppercase",
          fontWeight: "700"
        }}>
          {label}
        </Text>
        <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
          {icon && (
            <span style={{
              position: "absolute",
              left: "14px",
              color: "#1890ff",
              fontSize: "15px",
              zIndex: 1
            }}>
              {icon}
            </span>
          )}
          <input
            value={value}
            disabled
            style={{
              width: "100%",
              backgroundColor: "#f5f9ff",
              border: "1.5px solid #d9e8ff",
              color: "#262626",
              fontSize: "14px",
              fontWeight: "500",
              paddingLeft: icon ? "38px" : "14px",
              paddingRight: "14px",
              paddingTop: "10px",
              paddingBottom: "10px",
              borderRadius: "8px",
              transition: "all 0.2s",
              cursor: "default",
              height: "42px",
              fontFamily: "inherit",
              boxSizing: "border-box"
            }}
            onMouseEnter={(e) => {
              e.target.style.borderColor = "#1890ff";
              e.target.style.backgroundColor = "#fcfeff";
              e.target.style.boxShadow = "0 0 0 3px rgba(24, 144, 255, 0.1)";
            }}
            onMouseLeave={(e) => {
              e.target.style.borderColor = "#d9e8ff";
              e.target.style.backgroundColor = "#f5f9ff";
              e.target.style.boxShadow = "none";
            }}
          />
        </div>
      </div>
    </Col>
  );

  const TextAreaField = ({ label, value, span = 24 }) => (
    <Col xs={24} lg={span} style={{ marginBottom: "20px" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <Text strong style={{
          fontSize: "13px",
          color: "#1890ff",
          marginBottom: "10px",
          letterSpacing: "0.5px",
          textTransform: "uppercase",
          fontWeight: "700"
        }}>
          {label}
        </Text>
        <textarea
          value={value}
          disabled
          rows={value === data.directorRemarks ? 4 : 2}
          style={{
            width: "100%",
            backgroundColor: "#f5f9ff",
            border: "1.5px solid #d9e8ff",
            color: "#262626",
            fontSize: "14px",
            fontWeight: "500",
            padding: "14px",
            borderRadius: "8px",
            transition: "all 0.2s",
            cursor: "default",
            fontFamily: "inherit",
            boxSizing: "border-box",
            resize: "none"
          }}
          onMouseEnter={(e) => {
            e.target.style.borderColor = "#1890ff";
            e.target.style.backgroundColor = "#fcfeff";
            e.target.style.boxShadow = "0 0 0 3px rgba(24, 144, 255, 0.1)";
          }}
          onMouseLeave={(e) => {
            e.target.style.borderColor = "#d9e8ff";
            e.target.style.backgroundColor = "#f5f9ff";
            e.target.style.boxShadow = "none";
          }}
        />
      </div>
    </Col>
  );

  const AttachmentField = ({ label, path, name, span = 24 }) => (
    <Col xs={24} lg={span} style={{ marginBottom: "20px" }}>
      <div style={{ display: "flex", flexDirection: "column" }}>
        <Text strong style={{
          fontSize: "13px",
          color: "#1890ff",
          marginBottom: "10px",
          letterSpacing: "0.5px",
          textTransform: "uppercase",
          fontWeight: "700"
        }}>
          {label}
        </Text>
        <div style={{
          padding: "12px 14px",
          backgroundColor: "#f5f9ff",
          borderRadius: "8px",
          border: "1.5px solid #d9e8ff",
          minHeight: "42px",
          display: "flex",
          alignItems: "center",
          transition: "all 0.2s"
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.borderColor = "#1890ff";
          e.currentTarget.style.backgroundColor = "#fcfeff";
          e.currentTarget.style.boxShadow = "0 0 0 3px rgba(24, 144, 255, 0.1)";
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.borderColor = "#d9e8ff";
          e.currentTarget.style.backgroundColor = "#f5f9ff";
          e.currentTarget.style.boxShadow = "none";
        }}>
          {path ? (
            <a
              href={getFileUrl(path)}
              target="_blank"
              rel="noopener noreferrer"
              style={{
                color: "#1890ff",
                fontSize: "14px",
                fontWeight: "600",
                textDecoration: "none",
                display: "flex",
                alignItems: "center",
                gap: "8px",
                transition: "color 0.3s"
              }}
              onMouseEnter={(e) => e.target.style.color = "#0050b3"}
              onMouseLeave={(e) => e.target.style.color = "#1890ff"}
            >
              <FileOutlined />
              {name || "View Attachment"}
            </a>
          ) : (
            <Text style={{ fontSize: "14px", color: "#95a5a6", fontStyle: "italic" }}>No attachment</Text>
          )}
        </div>
      </div>
    </Col>
  );

  return (
    <Drawer
      open={open}
      onClose={closeModal}
      title={
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <FileTextOutlined style={{ fontSize: "22px", color: "#1890ff" }} />
          <span style={{ fontSize: "18px", fontWeight: "700", color: "#262626" }}>
            DAK Details - {data.dakNo || ""}
          </span>
        </div>
      }
      width="100vw"
      placement="right"
      closeIcon={<CloseOutlined style={{ fontSize: "16px", color: "#ff4d4f" }} />}
      bodyStyle={{
        padding: "36px",
        backgroundColor: "#f0f5ff",
        overflow: "auto",
        background: "linear-gradient(135deg, #f0f5ff 0%, #e6f2ff 100%)"
      }}
      headerStyle={{
        borderBottom: "2px solid #e8f1ff",
        backgroundColor: "#ffffff",
        padding: "20px 24px"
      }}
      footer={
        <div style={{
          display: "flex",
          justifyContent: "flex-end",
          gap: "12px",
          paddingTop: "16px",
          borderTop: "2px solid #e8f1ff"
        }}>
          <Button
            onClick={closeModal}
            size="large"
            style={{
              height: "40px",
              fontSize: "14px",
              fontWeight: "600",
              borderRadius: "8px",
              backgroundColor: "#ff4d4f",
              borderColor: "#ff4d4f",
              color: "#ffffff"
            }}
            onMouseEnter={(e) => {
              e.target.style.backgroundColor = "#ff7875";
              e.target.style.borderColor = "#ff7875";
            }}
            onMouseLeave={(e) => {
              e.target.style.backgroundColor = "#ff4d4f";
              e.target.style.borderColor = "#ff4d4f";
            }}
          >
            Close
          </Button>
        </div>
      }
    >
      {/* Basic Information Section */}
      <SectionCard icon={<FileTextOutlined />} title="Basic Information">
        <Row gutter={[0, 0]}>
          <FormField
            label="Date Of Receipt"
            value={data.recDate ? new Date(data.recDate).toLocaleDateString("en-IN") : "N/A"}
            icon={<CalendarOutlined />}
            span={8}
          />

          <FormField
            label="DAK No"
            value={data.dakNo || "N/A"}
            icon={<FileTextOutlined />}
            span={8}
          />

          <Col xs={24} lg={8} style={{ marginBottom: "20px" }}>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <Text strong style={{
                fontSize: "13px",
                color: "#1890ff",
                marginBottom: "10px",
                letterSpacing: "0.5px",
                textTransform: "uppercase",
                fontWeight: "700"
              }}>
                Status
              </Text>
              <div style={{
                padding: "10px 14px",
                backgroundColor: "#f5f9ff",
                borderRadius: "8px",
                border: "1.5px solid #d9e8ff",
                display: "flex",
                alignItems: "center",
                height: "42px"
              }}>
                <Tag
                  color={data.status?.toLowerCase() === "completed" ? "success" : "warning"}
                  style={{
                    margin: 0,
                    fontSize: "13px",
                    fontWeight: "600",
                    padding: "4px 14px",
                    borderRadius: "6px"
                  }}
                >
                  {data.status || "Pending"}
                </Tag>
              </div>
            </div>
          </Col>

          <FormField
            label="Origin Of Correspondence"
            value={
              typeof data.orgOrCorresp === "object"
                ? data.orgOrCorresp.name || "N/A"
                : data.orgOrCorresp || "N/A"
            }
            span={12}
          />

          <FormField
            label="Nomenclature"
            value={data.nomenclature || "N/A"}
            span={12}
          />

          <FormField
            label="Probable Date Of Completion"
            value={
              data.dateOfComp
                ? new Date(data.dateOfComp).toLocaleDateString("en-IN")
                : "N/A"
            }
            icon={<CalendarOutlined />}
            span={12}
          />
        </Row>
      </SectionCard>

      {/* Responsible Personnel Section */}
      <SectionCard icon={<TeamOutlined />} title="Responsible Personnel">
        <Row gutter={[0, 0]}>
          <FormField
            label="Responsible Officer"
            value={formatOfficer(data.responsibleOfficer)}
            icon={<UserOutlined />}
            span={12}
          />

          <FormField
            label="Coordinator"
            value={formatOfficer(data.coordinator)}
            icon={<UserOutlined />}
            span={12}
          />

          <TextAreaField
            label="Other Responsible Officers"
            value={
              Array.isArray(data.otherResponsibleOfficers) && data.otherResponsibleOfficers.length > 0
                ? data.otherResponsibleOfficers
                    .map((o) => formatOfficer(o.officer || o))
                    .filter(Boolean)
                    .join(", ")
                : "N/A"
            }
            span={24}
          />
        </Row>
      </SectionCard>

      {/* Completion Details Section */}
      <SectionCard icon={<CheckCircleOutlined />} title="Completion Details">
        <Row gutter={[0, 0]}>
          <FormField
            label="Mode Of Reply"
            value={data.modeOfReply || "N/A"}
            span={12}
          />

          <FormField
            label="Actual Date Of Completion"
            value={
              data.actDateOfComp
                ? new Date(data.actDateOfComp).toLocaleDateString("en-IN")
                : "N/A"
            }
            icon={<CalendarOutlined />}
            span={12}
          />

          <FormField
            label="ION Letter No"
            value={data.ionLetterNo || "N/A"}
            span={24}
          />

          <TextAreaField
            label="Remarks"
            value={data.remarks || "N/A"}
            span={12}
          />

          <TextAreaField
            label="Director Remarks"
            value={data.directorRemarks || "N/A"}
            span={12}
          />
        </Row>
      </SectionCard>

      {/* Attachments Section */}
      <SectionCard icon={<FileOutlined />} title="Attachments">
        <Row gutter={[0, 0]}>
          <AttachmentField
            label="DAK Attachment"
            path={data.dakAttachmentPath}
            name={data.originalDakAttachmentName}
            span={12}
          />

          <AttachmentField
            label="Response Attachment"
            path={data.resAttachmentPath}
            name={data.originalResAttachmentName}
            span={12}
          />
        </Row>
      </SectionCard>
    </Drawer>
  );
}
