import React, { useEffect, useState } from 'react';
import {
  Modal,
  Form,
  Input,
  DatePicker,
  message,
  Button,
  Spin,
  Upload,
  notification,
  Select,
  Space,
  Typography,
  Progress,
  Popconfirm
} from 'antd';
import {
  UploadOutlined,
  FileTextOutlined,
  CalendarOutlined,
  UserOutlined,
  TeamOutlined,
  DownloadOutlined,
  ExclamationCircleOutlined,
  DeleteOutlined
} from '@ant-design/icons';
import dayjs from 'dayjs';
// 🔧 FIXED: Import required dayjs plugins to handle timezone and UTC formats
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import axios from 'axios';
import { createDak, updateDak, fetchDaks } from '../api/dakApi';
import { EyeOutlined } from '@ant-design/icons';


// Import the CSS file
import './DakFormModal.css';

// 🔧 FIXED: Extend dayjs with required plugins
dayjs.extend(utc);
dayjs.extend(timezone);
dayjs.extend(isSameOrBefore);

const { Text } = Typography;

// 🔧 BACKEND CONFIGURATION
const BACKEND_BASE_URL = "http://localhost:8080";

// 🆕 File upload configuration
const FILE_UPLOAD_CONFIG = {
  maxSize: 10 * 1024 * 1024, // 10MB
  timeout: 60000, // 60 seconds
  retryAttempts: 3,
  retryDelay: 2000, // 2 seconds
  chunkSize: 1024 * 1024 // 1MB chunks for large files
};



// --- Enhanced Helper Functions ---
function transformInitialValues(initialValues) {
  if (!initialValues) return {};
  
  console.log('🔄 Starting transformation of:', initialValues);
  
  const result = { ...initialValues };

  // Map all possible date fields to dayjs objects
  const dateFields = ['EC_DATE', 'DATE_OF_COMP', 'recDate', 'dateOfComp', 'ACT_DATE_OF_COMP', 'actDateOfComp', 'RES_INT_DATE', 'resIntDate', 'ION_LETTER_DATE', 'ionLetterDate'];
  dateFields.forEach(field => {
    if (result[field]) {
      result[field] = dayjs(result[field]);
    }
  });

  // FIXED: Handle Date of Receipt mapping - ENSURE EC_DATE is set
  if (result.recDate && !result.EC_DATE) {
    result.EC_DATE = dayjs(result.recDate);
    console.log('✅ Mapped recDate to EC_DATE:', result.EC_DATE);
  }

  // FIXED: Handle Date of Completion mapping - ENSURE DATE_OF_COMP is set
  if (result.dateOfComp && !result.DATE_OF_COMP) {
    result.DATE_OF_COMP = dayjs(result.dateOfComp);
    console.log('✅ Mapped dateOfComp to DATE_OF_COMP:', result.DATE_OF_COMP);
  }

  // Handle other date completion field variations
  const dateCompletionFields = ['dateOfComp', 'DATE_OF_COMP', 'dateOfCompletion', 'probableDateOfCompletion', 'completionDate', 'probable_date_of_completion', 'date_of_completion', 'probableCompletionDate', 'targetCompletionDate'];
  
  for (const field of dateCompletionFields) {
    if (result[field] && !result.DATE_OF_COMP) {
      console.log(`Mapping ${field} to DATE_OF_COMP:`, result[field]);
      result.DATE_OF_COMP = dayjs(result[field]);
      break;
    }
  }

  // FIXED: Handle DAK No mapping - ENSURE DAK_NO is set
  if (result.dakNo && !result.DAK_NO) {
    result.DAK_NO = result.dakNo;
    console.log('✅ Mapped dakNo to DAK_NO:', result.DAK_NO);
  }

  // FIXED: Handle Origin of Correspondence mapping - ENSURE orgOrCorresp is properly mapped
  result.orgOrCorresp = result.orgOrCorresp || result.origin || result.ORG_OR_CORRESP || result.orgOfCorresp || '';
  console.log('✅ orgOrCorresp value:', result.orgOrCorresp);

  // FIXED: Handle Nomenclature mapping - ENSURE NOMENCLATURE is set
  if (result.nomenclature && !result.NOMENCLATURE) {
    result.NOMENCLATURE = result.nomenclature;
    console.log('✅ Mapped nomenclature to NOMENCLATURE:', result.NOMENCLATURE);
  }
  result.NOMENCLATURE = result.NOMENCLATURE || result.nomenclature || result.NOMEN || '';

  // Handle Director Remarks mapping
  if (result.directorRemarks && !result.DIRECTOR_REMARKS) {
    result.DIRECTOR_REMARKS = result.directorRemarks;
    console.log('✅ Mapped directorRemarks to DIRECTOR_REMARKS:', result.DIRECTOR_REMARKS);
  }

  // Handle Attachment mapping
  if (result.dakAttachmentPath && !result.DAK_ATTACHEMENT) {
    result.DAK_ATTACHEMENT = result.dakAttachmentPath;
    console.log('✅ Mapped dakAttachmentPath to DAK_ATTACHEMENT:', result.DAK_ATTACHEMENT);
  }
  if (result.dakAttachement && !result.DAK_ATTACHEMENT) {
    result.DAK_ATTACHEMENT = result.dakAttachement;
  }

  // FIXED: Convert related scientist objects to their IDs for form fields
  if (result.responsibleOfficer && typeof result.responsibleOfficer === 'object' && result.responsibleOfficer.id) {
    result.RESP_OFFICER = result.responsibleOfficer.id;
    console.log('✅ Mapped responsibleOfficer.id to RESP_OFFICER:', result.RESP_OFFICER);
  }

  if (result.coordinator && typeof result.coordinator === 'object' && result.coordinator.id) {
    result.CO_ORD = result.coordinator.id;
    console.log('✅ Mapped coordinator.id to CO_ORD:', result.CO_ORD);
  }

  // FIXED: Handle monitoring officers / other responsible officers
  if (Array.isArray(result.otherResponsibleOfficers) && result.otherResponsibleOfficers.length > 0) {
    if (typeof result.otherResponsibleOfficers[0] === 'object') {
      if (result.otherResponsibleOfficers[0].officer && result.otherResponsibleOfficers[0].officer.id) {
        result.MONITORING_OFFICERS = result.otherResponsibleOfficers.map(oro => oro.officer.id);
      } else if (result.otherResponsibleOfficers[0].id) {
        result.MONITORING_OFFICERS = result.otherResponsibleOfficers.map(oro => oro.id);
      }
    } else {
      result.MONITORING_OFFICERS = result.otherResponsibleOfficers;
    }
    console.log('✅ Mapped otherResponsibleOfficers to MONITORING_OFFICERS:', result.MONITORING_OFFICERS);
  }

  // Handle additional fields
  const additionalFieldMappings = [
    ['dakInt', 'DAK_INT'],
    ['modeOfReply', 'MODE_OF_REPLY'],
    ['modeOfRcv', 'MODE_OF_RCV'],
    ['remarks', 'REMARKS'],
    ['ionLetterNo', 'ION_LETTER_NO'],
    ['resAttachmentPath', 'RES_ATTACHEMENT'],
    ['originalDakAttachmentName', 'ORIGINAL_DAK_ATTACHMENT_NAME'],
    ['originalResAttachmentName', 'ORIGINAL_RES_ATTACHMENT_NAME']
  ];

  additionalFieldMappings.forEach(([source, target]) => {
    if (result[source] && !result[target]) {
      result[target] = result[source];
    }
  });

  console.log('🎯 Final transformed result:', result);
  return result;
}

// 🆕 Enhanced file validation
// 🆕 Enhanced file validation - PDF ONLY
const validateFile = (file) => {
  const errors = [];
  
  // ✅ Check file type - PDF ONLY
  const isPdf = file.type === 'application/pdf';
  const hasPdfExtension = file.name.toLowerCase().endsWith('.pdf');
  
  if (!isPdf && !hasPdfExtension) {
    errors.push('Only PDF files are allowed. Please select a PDF file.');
  }
  
  // Check file size
  if (file.size > FILE_UPLOAD_CONFIG.maxSize) {
    errors.push(`File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds maximum limit of ${FILE_UPLOAD_CONFIG.maxSize / 1024 / 1024}MB`);
  }
  
  // Check file name
  if (file.name.length > 255) {
    errors.push('File name is too long (maximum 255 characters)');
  }
  
  return errors;
};


// 🆕 Sleep utility for retry delays
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// 🔧 FIXED: Enhanced date parsing function to handle different date formats
const parseDate = (dateString) => {
  if (!dateString) return null;
  
  try {
    // Handle different date formats from server
    let parsedDate;
    
    if (typeof dateString === 'string') {
      // Handle ISO date with timezone (e.g., "2025-07-22T17:22:01.000+00:00")
      if (dateString.includes('T') && (dateString.includes('+') || dateString.includes('Z'))) {
        parsedDate = dayjs.utc(dateString).local();
      } 
      // Handle simple date formats
      else {
        parsedDate = dayjs(dateString);
      }
    } else {
      // Handle Date objects or other formats
      parsedDate = dayjs(dateString);
    }
    
    // Validate the parsed date
    if (!parsedDate.isValid()) {
      console.warn('⚠️ Invalid date parsed:', dateString);
      return null;
    }
    
    return parsedDate;
  } catch (error) {
    console.error('💥 Error parsing date:', dateString, error);
    return null;
  }
};

// --- React Component ---
export default function DakFormModal({ open, initialValues, isUpdate, isViewMode, closeModal, onRefresh }) {
  const [form] = Form.useForm();
  useEffect(() => {
  if (initialValues) {
    form.setFieldsValue(initialValues);
  }
}, [initialValues]);
const confirmRemoveFile = async () => {
  setRemovingFile(true);
  try {
    await axios.delete(`${BACKEND_BASE_URL}/api/daks/${initialValues.dakId}/attachment`);
    setUploadedFile(null);
    setFileRemoved(true);
    setExistingAttachment(null);
    message.success('File removed successfully.');
  } catch (error) {
    console.error('Failed to remove file', error);
    message.error('Failed to remove file.');
  } finally {
    setRemovingFile(false);
  }
};

 // ========================================
// STATE DECLARATIONS
// ========================================
const [loading, setLoading] = useState(false);
const [fileUrl, setFileUrl] = useState('');
const [uploading, setUploading] = useState(false);
const [uploadProgress, setUploadProgress] = useState(0);
const [uploadStatus, setUploadStatus] = useState('');
const [scientists, setScientists] = useState([]);
const [entryMode, setEntryMode] = useState('dakTable');
const [nomenData, setNomenData] = useState([]);
const [dateData, setDateData] = useState([]);
const [selectedNomenclature, setSelectedNomenclature] = useState('');
const [isModeSelected, setIsModeSelected] = useState(false);
const [loadingNomenData, setLoadingNomenData] = useState(false);

const [currentDakNumber, setCurrentDakNumber] = useState('');
const [existingAttachment, setExistingAttachment] = useState(null);
const [uploadedFile, setUploadedFile] = useState(null);
const [uploadError, setUploadError] = useState(null);

const [uploadedFilePath, setUploadedFilePath] = useState('');
const [fileRemoved, setFileRemoved] = useState(false);
const [removingFile, setRemovingFile] = useState(false);

// ✅ SIMPLIFIED: Just use state, no Form.useWatch for EC_DATE
const [receiptDate, setReceiptDate] = useState(null);

// Watch other form fields
const selectedResp = Form.useWatch('RESP_OFFICER', form) || null;
const selectedCoord = Form.useWatch('CO_ORD', form) || null;
const selectedMonitors = Form.useWatch('MONITORING_OFFICERS', form) || [];


// ========================================
// ✅ NEW: Sync watched receipt date to state
// ========================================


// ========================================
// GET FILTERED METADATA FUNCTION
// ========================================
const getFilteredMetadata = (dateToFilter = receiptDate) => {
  try {
    // ✅ CRITICAL FIX: Use parameter dateToFilter, not state receiptDate
    if (!dateToFilter || !nomenData || nomenData.length === 0) {
      return [];
    }

    const selectedDate = dayjs(dateToFilter);
    console.log('🔍 Filtering metadata for date:', selectedDate.format('DD-MM-YY'));

    // Filter for EXACT date match
    const filteredItems = nomenData.filter(item => {
      const itemDate = parseDate(item.recDate);
      const isSameDate = itemDate.isSame(selectedDate, 'day');
      //console.log(`Item ${item.slno}: ${itemDate.format('DD-MM-YY')} === ${selectedDate.format('DD-MM-YY')} = ${isSameDate}`);
      return isSameDate;
    });

    console.log('✅ Filtered items count:', filteredItems.length);

    if (filteredItems.length === 0) {
      return [];
    }

    // Sort by date (most recent first)
    const sortedItems = filteredItems.sort((a, b) => {
      const dateA = parseDate(a.recDate);
      const dateB = parseDate(b.recDate);
      return dateB.diff(dateA);
    });

    // Format for display
    const formattedItems = sortedItems.map((item, index) => {
      const itemDate = parseDate(item.recDate);
      const formattedDate = itemDate.format('DD-MM-YY');
      const orgName = item.orgOrCorsp || `Item ${index + 1}`;
      
      const recFrom = item.recFrom;
      const letterNo = item.letterNo ? `No: ${item.letterNo}` : '';
      const letterDate = item.letterDate ? `Date: ${parseDate(item.letterDate).format('DD-MM-YY')}` : '';
      
      const originDisplayText = `${recFrom} ${letterNo} ${letterDate} ${orgName} ${formattedDate}`;

      return {
        ...item,
        displayText: originDisplayText.trim(),
        formattedDate: formattedDate,
        sortDate: itemDate.format('YYYY-MM-DD'),
      };
    });

    console.log(formattedItems, "formatdfsdfdsfsdfsdfdsfd");
    return formattedItems;
  } catch (error) {
    console.error('💥 Critical error in getFilteredMetadata:', error);
    return [];
  }
};
  // Helper functions
  const getAllSelectedOfficerIds = () => {
    const selected = [];
    if (selectedResp) selected.push(selectedResp);
    if (selectedCoord) selected.push(selectedCoord);
    if (selectedMonitors && selectedMonitors.length > 0) {
      selected.push(...selectedMonitors);
    }
    return selected.filter(id => id !== null && id !== undefined);
  };

  function getFilteredScientistOptions(excludeIds = [], forField = '') {
    const excludeArray = Array.isArray(excludeIds) ? excludeIds : [excludeIds];
    const validExcludeIds = excludeArray.filter(id => id !== null && id !== undefined);
    
    return scientists
      .filter(sc => !validExcludeIds.includes(sc.id))
      .map(sc => ({
        label: `${sc.name}${sc.designation ? ` (${sc.designation})` : ''}`,
        value: sc.id
      }));
  }

  const validateOfficerSelection = () => {
    return {
      validator: async (_, value) => {
        const allSelected = getAllSelectedOfficerIds();
        const duplicates = allSelected.filter((id, index) => allSelected.indexOf(id) !== index);
        
        if (duplicates.length > 0) {
          const duplicateNames = duplicates.map(id => {
            const officer = scientists.find(s => s.id === id);
            return officer ? officer.name : 'Unknown';
          }).join(', ');
          
          throw new Error(`Officer(s) ${duplicateNames} cannot be selected in multiple roles`);
        }
        
        return Promise.resolve();
      }
    };
  };

  // 🔧 ENHANCED: Handle file removal with immediate backend update
  // 🔧 ENHANCED: Handle file removal with backend delete + UI update






  // Fetch scientists from backend API
  useEffect(() => {
  if (open) {
    axios
      .get(`${BACKEND_BASE_URL}/pers`)
      .then(res => {
        const mappedScientists = res.data.map(p => ({
          id: p.persNo,                 // 🔑 KEY FIX
          name: p.name,
          designation: p.designation
        }));
        setScientists(mappedScientists);
      })
      .catch(() => setScientists([]));
  }
}, [open]);


  // 🔧 FIXED: Enhanced metadata fetching with proper error handling
  useEffect(() => {
    if (open && entryMode === 'dakTable') {
      console.log('📋 Starting metadata fetch...');
      setLoadingNomenData(true);
      setNomenData([]); // Reset data first
      setDateData([]);
      
      


      axios
        .get(`${BACKEND_BASE_URL}/dakdir`)
        .then(res => {
          console.log('📋 Raw metadata response:', res.data);
          
          // Validate response structure
          if (res.data && Array.isArray(res.data)) {
            console.log('✅ Valid metadata array received:', res.data.length, 'items');
            setNomenData(res.data);
          } else {
            console.warn('⚠️ Invalid metadata response structure:', res.data);
            setNomenData([]);
            message.warning('Received invalid metadata format from server');
          }
          
          setLoadingNomenData(false);
        })
        .catch((error) => {
          console.error('💥 Error fetching metadata:', error);
          setNomenData([]);
          setLoadingNomenData(false);
          
          let errorMessage = 'Failed to fetch metadata.';
          if (error.response?.status === 404) {
            errorMessage = 'Metadata endpoint not found. Please check server configuration.';
          } else if (error.response?.status === 500) {
            errorMessage = 'Server error while fetching metadata. Please try again later.';
          } else if (error.code === 'ECONNABORTED') {
            errorMessage = 'Request timeout while fetching metadata.';
          } else if (error.message.includes('Network Error')) {
            errorMessage = 'Network error. Please check your connection.';
          }
          
          message.error(errorMessage);
        });
    }
    
    if (entryMode === 'manual') {
      setNomenData([]);
      setSelectedNomenclature('');
      if (isModeSelected) {
        form.setFieldsValue({ orgOrCorresp: '', NOMENCLATURE: '' });
      }
    }
  }, [open, entryMode, form, isModeSelected]);

  // Generate DAK Number function
const generateDAKNo = async () => {
  try {
    const response = await axios.get(`${BACKEND_BASE_URL}/api/daks/generate-number`);
    
    if (response.data && response.data.dakNo) {
      return response.data.dakNo;
    } else {
      console.warn("⚠️ Backend returned no dakNo. Falling back to timestamp method.");
      return "DAK-" + Date.now();
    }

  } catch (error) {
    console.error("❌ Failed to generate DAK number from backend:", error);
    return "DAK-" + Date.now(); // fallback
  }
};


// const onOriginSelect = async (selectedSlno) => {
//   try {
//     console.log('📝 Selected origin slno:', selectedSlno);

//     if (!selectedSlno) return;

//     if (entryMode === 'dakTable') {
//       const filteredList = getFilteredMetadata(receiptDate);
//       console.log('📋 Filtered Metadata:', filteredList);

//       // ✅ FIND BY SLNO - SIMPLE AND RELIABLE!
//       const selected = filteredList.find(item => String(item.slno) === String(selectedSlno));

//       if (selected) {
//         console.log('✅ Matched metadata item:', selected);

//         const currentReceiptDate = receiptDate;
//         console.log('🕓 Preserving receipt date:', currentReceiptDate?.format('DD-MM-YYYY'));

//         const slnoFromMetadata = String(selected.slno || '');
//         const subjectFromMetadata = selected.subject || '';
//         const recFromMetadata = selected.recFrom || '';

//         const fieldsToSet = {
//           DAK_NO: slnoFromMetadata,
//           NOMENCLATURE: subjectFromMetadata,
//           orgOrCorresp: recFromMetadata,
//           EC_DATE: currentReceiptDate,
//         };

//         console.log('📝 Setting form fields:', fieldsToSet);
//         form.setFieldsValue(fieldsToSet);

//         setSelectedNomenclature(subjectFromMetadata);

//         message.success('Selected origin of correspondence');
//       } else {
//         console.error('❌ No matching metadata record found for slno:', selectedSlno);
//         message.warning('No matching metadata record found. Please try again.');
//       }
//     } else {
//       console.log('✏️ Manual entry mode — generating new DAK number');
//       const newDakNumber = await generateDAKNo();

//       form.setFieldsValue({
//         DAK_NO: newDakNumber,
//         NOMENCLATURE: '',
//         orgOrCorresp: '',
//       });

//       setSelectedNomenclature('');

//       notification.info({
//         message: 'Manual Entry Mode',
//         description: `New DAK number generated: ${newDakNumber}`,
//         duration: 3,
//         placement: 'topRight'
//       });
//     }
//   } catch (error) {
//     console.error('💥 Error in onOriginSelect:', error);
//     message.error('Error processing selected origin. Please try again.');
//   }
// };


const onOriginSelect = (selectedDisplayText) => {
  try {
    console.log('📝 Selected origin display text:', selectedDisplayText);
    
    if (!selectedDisplayText) {
      console.log('⚠️ No display text selected');
      return;
    }
    
    // Find the actual metadata item by matching the display text
    const filteredMetadata = getFilteredMetadata();
    const selected = filteredMetadata.find(item => item.displayText === selectedDisplayText);
    
    if (selected) {
      console.log('✅ Selected metadata item:', selected);
      
      const dakIdAsString = String(selected.dakId || '');
      console.log('🔢 Using dakId as DAK_NO:', dakIdAsString);
      
      // 🔧 ENHANCED: Parse the selected item's date and automatically update receipt date
      const parsedRecDate = parseDate(selected.recDate);
      
      const fieldsToSet = {
        orgOrCorresp: selected.recFrom || '-',
        NOMENCLATURE: selected.subject || '-',
        //EC_DATE: parsedRecDate && parsedRecDate.isValid() ? parsedRecDate : receiptDate,
        //DAK_NO: dakIdAsString
        DAK_NO: selected.slno || '-'
      };
      
      console.log('📝 Setting form fields:', fieldsToSet);
      console.log('🔧 AUTOMATIC DATE UPDATE: Setting EC_DATE to item date:', parsedRecDate?.format('DD-MM-YYYY'));
      
      form.setFieldsValue(fieldsToSet);
      setSelectedNomenclature(selected.nomenclature || '');

      const subjectField = 'subject'; // the field you want to access

const subjects = nomenData.map(item => item[subjectField]);

console.log(selected,"Sub Selected");


console.log(selected.subject,"slno Selected");
    
    const nomenclatureFromSubject = selected.subject || '';
    document.getElementById('nomenclature').value=nomenclatureFromSubject;
   // setSelectedNomenclature(nomenclatureFromSubject);
      
      // 🆕 Show notification about automatic date update
      if (parsedRecDate && parsedRecDate.isValid()) {
        notification.info({
          message: 'Date Updated Automatically',
          description: `Receipt date has been set to ${parsedRecDate.format('DD-MM-YYYY')} to match the selected metadata record.`,
          duration: 3,
          placement: 'topRight'
        });
      }
      
      setTimeout(() => {
        form.setFieldValue('DAK_NO', dakIdAsString);
        console.log('🔧 Force set DAK_NO to dakId:', dakIdAsString);
      }, 100);
      
    } else {
      console.log('⚠️ No matching metadata item found, generating new DAK number');
      const generateNewDakNumber = async () => {
        try {
          const newDakNumber = await generateDAKNo();
          form.setFieldsValue({
            orgOrCorresp: '',
            NOMENCLATURE: '',
            EC_DATE: receiptDate || dayjs(),
            DAK_NO: newDakNumber
          });
          setSelectedNomenclature('');
          
          setTimeout(() => {
            form.setFieldValue('DAK_NO', newDakNumber);
          }, 100);
        } catch (error) {
          console.error('💥 Error generating new DAK number:', error);
        }
      };
      
      generateNewDakNumber();
    }
  } catch (error) {
    console.error('💥 Error in onOriginSelect:', error);
    message.error('Error processing selected origin. Please try again.');
  }
};


  // 🆕 Handle receipt date change to clear origin selection when date changes
const onReceiptDateChange = (date) => {
  try {
    console.log('📅 User manually changed receipt date to:', date?.format('DD-MM-YYYY'));
    form.setFieldsValue({ EC_DATE: date });
    setReceiptDate(date); // ✅ ADD THIS LINE!
    setIsModeSelected(true);
    form.validateFields(['EC_DATE']);
    console.log('✅ Receipt date updated and locked');
  } catch (error) {
    console.error('💥 Error handling receipt date change:', error);
  }
};
  // Form initialization
  useEffect(() => {
    const initializeForm = async () => {
      if (open) {
        if (isUpdate && initialValues) {
          console.log('✏️ UPDATE MODE - Raw initialValues received:', initialValues);
          
          const transformedValues = transformInitialValues(initialValues);
          console.log('🔄 After transformation:', transformedValues);
          
          setTimeout(() => {
            form.setFieldsValue(transformedValues);
            console.log('✅ Form fields set with transformed values');
            
            setTimeout(() => {
              const criticalFields = {
                EC_DATE: transformedValues.EC_DATE,
                DAK_NO: transformedValues.DAK_NO,
                orgOrCorresp: transformedValues.orgOrCorresp,
                NOMENCLATURE: transformedValues.NOMENCLATURE,
                DATE_OF_COMP: transformedValues.DATE_OF_COMP,
                RESP_OFFICER: transformedValues.RESP_OFFICER,
                CO_ORD: transformedValues.CO_ORD,
                MONITORING_OFFICERS: transformedValues.MONITORING_OFFICERS,
                DIRECTOR_REMARKS: transformedValues.DIRECTOR_REMARKS
              };
              
              Object.entries(criticalFields).forEach(([key, value]) => {
                if (value !== undefined && value !== null) {
                  form.setFieldValue(key, value);
                }
              });
              
              console.log('🔧 Force updated critical fields');
              
            }, 100);
          }, 50);
          
          const attachmentPath = initialValues.dakAttachmentPath || 
                                 initialValues.dakAttachement || 
                                 initialValues.DAK_ATTACHEMENT || 
                                 transformedValues.DAK_ATTACHEMENT || '';
          
          const attachmentName = initialValues.originalDakAttachmentName || 
                                 initialValues.ORIGINAL_DAK_ATTACHMENT_NAME || 
                                 (attachmentPath ? attachmentPath.split('/').pop() : '') || 
                                 'Attached File';
          
          setFileUrl(attachmentPath);
          
          if (attachmentPath) {
            setExistingAttachment({
              path: attachmentPath,
              name: attachmentName,
              url: attachmentPath
            });
          } else {
            setExistingAttachment(null);
          }
          
          // 🆕 Reset file removal state
          setFileRemoved(false);
          
          setEntryMode('dakTable'); // ✅ CHANGED: Default to metadata table
          setSelectedNomenclature(transformedValues.NOMENCLATURE || initialValues.nomenclature || '');
          setIsModeSelected(true);
          
        } else {
  console.log('🆕 NEW DAK MODE - Auto-activating Manual Entry');
  const dakNumber = await generateDAKNo();
  
  form.setFieldsValue({
    DAK_NO: dakNumber,  // ✅ FIXED: Use DAK_NO not DAKNO
  });
  
  setCurrentDakNumber(dakNumber);
  setEntryMode('manual');
  setSelectedNomenclature('');
  setIsModeSelected(true); // ✅ Auto-enable Manual mode!
  setFileUrl('');
  setExistingAttachment(null);
  setUploadedFile(null);
  setUploadedFilePath('');
  setFileRemoved(false);
  
  console.log('✅ Manual Entry mode activated with DAK number:', dakNumber);
}
      } else {
        // Reset when modal is closed
        form.resetFields();
        setFileUrl('');
        setLoading(false);
        setEntryMode('manual');
        setSelectedNomenclature('');
        setIsModeSelected(false);
        setExistingAttachment(null);
        setCurrentDakNumber('');
        setUploadedFile(null);
        setUploadError(null);
        setUploadProgress(0);
        setUploadStatus('');
        setUploadedFilePath(''); // 🆕 Reset uploaded file path
        setFileRemoved(false); // 🆕 Reset file removal state
        setRemovingFile(false);
      }
    };

    initializeForm();
  }, [open, isUpdate, initialValues, form]);

  // 🔧 ENHANCED: Robust file upload with retry mechanism and better error handling
  // ✅ FIXED: Simplified file upload - store file, don't upload to temp!
const customFileUpload = async ({ file }) => {
  setUploading(true);
  setUploadProgress(0);
  setUploadStatus('Preparing file upload...');
  setUploadError(null);
  
  try {
    console.log('📤 File selected:', file.name, 'Size:', file.size, 'bytes');
    
    // ✅ Validate file
    const validationErrors = validateFile(file);
    if (validationErrors.length > 0) {
      throw new Error(validationErrors.join('; '));
    }
    
    setUploadProgress(50);
    setUploadStatus('File validated successfully!');
    
    // ✅ CRITICAL: Just store the file object - DON'T upload to temp server!
    setUploadedFile(file);
    setFileUrl(file.name);
    
    setUploadProgress(100);
    setUploadStatus('File ready for upload');
    
    message.success('File uploaded successfully');
    
    // ✅ Return false to prevent default upload behavior
    return false;
    
  } catch (error) {
    console.error('💥 File selection failed:', error);
    
    let errorMessage = 'File validation failed: ';
    if (error.message.includes('File size')) {
      errorMessage += error.message;
    } else if (error.message.includes('File type')) {
      errorMessage += error.message;
    } else if (error.message.includes('File name')) {
      errorMessage += error.message;
    } else {
      errorMessage += error.message || 'Unknown error';
    }
    
    setUploadError(errorMessage);
    setUploadStatus('File validation failed');
    
    notification.error({ 
      message: 'File Selection Failed',
      description: errorMessage,
      duration: 5
    });
    
    return false;
  } finally {
    setUploading(false);
  }
};

const resetForm = () => {
  form.resetFields();
  setUploadedFile(null);
  setUploadError(null);
  setUploadProgress(0);
  setUploadStatus('');
  setUploadedFilePath('');
  setFileRemoved(false);
  setExistingAttachment(null);
};

const onModalClose = () => {
  closeModal();
  setEntryMode('manual');
  setIsModeSelected(false);
};

const handleFinish = async (values) => {
  try {
    setLoading(true);
    console.log('📝 Form values on submit:', values);

    // Generate DAK number if needed
    let dakNumber = values.DAK_NO;
    if (!dakNumber) {
      const timestamp = Date.now();
      dakNumber = `DAK-${timestamp}`;
    }

    // Build DAK data payload
    const dakData = {
      orgOrCorresp: values.orgOrCorresp?.trim() || '',
      nomenclature: values.NOMENCLATURE?.trim() || '',
      dakNo: dakNumber,
      directorRemarks: values.DIRECTOR_REMARKS?.trim() || null,
      dakInt: values.DAK_INT?.trim() || null,
      modeOfReply: values.MODE_OF_REPLY?.trim() || null,
      modeOfRcv: values.MODE_OF_RCV?.trim() || null,
      remarks: values.REMARKS?.trim() || null,

      recDate: values.EC_DATE ? values.EC_DATE.format('YYYY-MM-DD') : dayjs().format('YYYY-MM-DD'),
      dateOfComp: values.DATE_OF_COMP ? values.DATE_OF_COMP.format('YYYY-MM-DD') : null,
      actDateOfComp: values.ACT_DATE_OF_COMP ? values.ACT_DATE_OF_COMP.format('YYYY-MM-DD') : null,
      resIntDate: values.RES_INT_DATE ? values.RES_INT_DATE.format('YYYY-MM-DD') : null,
      ionLetterDate: values.ION_LETTER_DATE ? values.ION_LETTER_DATE.format('YYYY-MM-DD') : null,
      dakEntryDate: dayjs().format('YYYY-MM-DD'),

      status: 'Pending',
      deleteFlag: 'N',

     responsibleOfficer: values.RESP_OFFICER
  ? { id: values.RESP_OFFICER }
  : null,

coordinator: values.CO_ORD
  ? { id: values.CO_ORD }
  : null,

otherResponsibleOfficers: (values.MONITORING_OFFICERS || []).map(id => ({
  officer: { id }
})),

      ionLetterNo: values.ION_LETTER_NO?.trim() || null,
      originalResAttachmentName: values.ORIGINAL_RES_ATTACHMENT_NAME || '',
      originalDakAttachmentName: uploadedFile ? uploadedFile.name : '',

      createdByScientistId: initialValues?.createdByScientistId || null,
      createdDate: initialValues?.createdDate || null,
    };

    console.log('📤 SENDING DAK Data (JSON):', JSON.stringify(dakData, null, 2));

    let dakId;

    // In update mode
if (isUpdate && initialValues?.dakId) {
  console.log('🔄 UPDATE MODE - Updating existing DAK');

  // 1️⃣ File removed and no replacement → update metadata only
  if (!uploadedFile && fileRemoved) {
    const response = await updateDak(initialValues.dakId, dakData);
    dakId = response.dakId || initialValues.dakId;
    console.log('✅ DAK updated without file (file removed), ID:', dakId);

  // 2️⃣ File replaced → use NEW update-attachment API + update metadata
  } else if (uploadedFile) {
    console.log("📎 Updating DAK attachment:", uploadedFile.name);

    // --- Replace only the attachment ---
    const attachFormData = new FormData();
    attachFormData.append("file", uploadedFile);

    await axios.put(
      `${BACKEND_BASE_URL}/api/daks/${initialValues.dakId}/update-attachment`,
      attachFormData,
      {
        headers: { "Content-Type": "multipart/form-data" }
      }
    );

    console.log("✅ Attachment updated successfully");

    // --- Then update metadata (no file) ---
    const response = await updateDak(initialValues.dakId, dakData);
    dakId = response.dakId || initialValues.dakId;

    console.log("✅ DAK updated with new file, ID:", dakId);

  // 3️⃣ No file changes → normal metadata update
  } else {
    const response = await updateDak(initialValues.dakId, dakData);
    dakId = response.dakId || initialValues.dakId;
    console.log('✅ DAK updated without file (unchanged), ID:', dakId);
  }
}
else {
      // Create mode
      console.log('🆕 CREATE MODE - Creating new DAK');

      if (uploadedFile) {
        console.log('📎 Uploading DAK with file:', uploadedFile.name);
        const fileFormData = new FormData();
        fileFormData.append('dakData', JSON.stringify(dakData));
        fileFormData.append('file', uploadedFile);

        try {
          const response = await axios.post(
            `${BACKEND_BASE_URL}/api/daks/with-file`,
            fileFormData,
            { headers: { 'Content-Type': 'multipart/form-data' } }
          );

          dakId = response.data.dakId || response.data.DAK_ID;
          console.log('✅ DAK created with file successfully, ID:', dakId);

        } catch (fileError) {
          console.error('❌ File upload failed:', fileError);
          message.error('File upload failed: ' + (fileError.response?.data?.message || fileError.message));
          throw fileError;
        }

      } else {
        console.log('📝 Creating DAK without file');

        try {
          const response = await createDak(dakData);
          dakId = response.dakId || response.DAK_ID;
          console.log('✅ DAK created without file, ID:', dakId);
        } catch (error) {
          console.error('❌ DAK creation failed:', error);
          throw error;
        }
      }
    }

    // Show success notification
    message.success(`Dak created Successfully`);

    // Clean up and close modal
    resetForm();
    onModalClose();

    // Refresh parent component data safely
    if (onRefresh && typeof onRefresh === 'function') {
      onRefresh();
    }

  } catch (error) {
    console.error('💥 Error:', error);
    const errorMsg = error.response?.data?.message || error.message || 'Unknown error';
    notification.error({
      message: 'Failed',
      description: errorMsg,
      duration: 5,
    });
  } finally {
    setLoading(false);
    setUploadProgress(0);
    setUploadStatus('');
  }
};




  return (
    <Modal
      open={open}
      title={<span className="modal-title">{isUpdate ? '✨ Update DAK' : '🚀 Add New DAK'}</span>}
      onCancel={() => {
        form.resetFields();
        setUploadedFile(null);
        setUploadError(null);
        setUploadProgress(0);
        setUploadStatus('');
        setUploadedFilePath(''); // 🆕 Reset uploaded file path
        setFileRemoved(false); // 🆕 Reset file removal state
        closeModal();
        setEntryMode('manual');
        setIsModeSelected(false);
      }}
      footer={null}
      maskClosable={false}
      width="100vw"
      className="dak-form-modal"
      styles={{ 
        body: { minHeight: '100vh', overflow: 'auto', padding: 0, borderRadius: 0, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'center' },
        header: {
          background: 'rgba(255, 255, 255, 0.1)',
          backdropFilter: 'blur(20px)',
          border: 'none',
          borderBottom: '1px solid rgba(255, 255, 255, 0.1)',
          padding: '24px 32px'
        },
        content: {
          background: 'transparent',
          borderRadius: '24px',
          overflow: 'hidden',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
          border: '1px solid rgba(255, 255, 255, 0.1)'
        }
      }}
      destroyOnHidden
    >
      <div className="form-container">
        <div className="form-container-before"></div>
        <Spin spinning={loading}>
          <Form
            layout="vertical"
            form={form}
            onFinish={handleFinish}
            autoComplete="off"
            disabled={isViewMode}
            className="dak-form-grid"
            validateTrigger={['onChange', 'onBlur']}
          >
            {/* 🔧 ENHANCED: Date of Receipt - Now always enabled, with automatic updates */}
            <Form.Item
              name="EC_DATE"
              label={<span className="form-label"><CalendarOutlined />Date of Receipt</span>}
              rules={[{ required: true, message: 'Please select date of receipt' }]}
              className="form-item"
            >
              <DatePicker 
                className="input-field full-width" 
                placeholder="Select receipt date"
                format="DD-MM-YYYY"
                allowClear={false}
                onChange={onReceiptDateChange} // 🆕 Handle date changes to clear selections
              />
            </Form.Item>

            {/* DAK No */}
            {/* <Form.Item
  label="DAK No"
  name="DAK_NO"  // ✅ Must match the field name in setFieldsValue
  rules={[{ required: true, message: 'DAK number is required' }]}
>
  <Input 
    placeholder="Auto-generated DAK number"
    readOnly  // ✅ CHANGED: readOnly instead of disabled
    style={{ 
      backgroundColor: '#f5f5f5',
      cursor: 'not-allowed'
    }}
    value={currentDakNumber}  // ✅ ADDED: Bind to state
  />
</Form.Item> */}

<Form.Item
              name="DAK_NO"
              label={<span className="form-label"><FileTextOutlined />DAK No</span>}
              rules={[{ required: true }]}
              className="form-item"
            >
              <Input 
                className="read-only-input-field" 
                readOnly
                placeholder="Auto-generated DAK number"
              />
            </Form.Item>


{/* 🔧 FIXED: Entry Mode buttons with error handling */}
{!isUpdate && (
  <Form.Item className="form-item-full-width no-margin-bottom">
    <Space>
<Button
  type={entryMode === 'manual' ? 'primary' : 'default'}
  onClick={async () => {
    try {
      console.log('🔄 Switching to Manual Entry mode');
      
      setEntryMode('manual');
      setIsModeSelected(true);
      
      // ✅ Generate DAK Number ONLY for manual mode
      const dakNumber = await generateDAKNo();
      console.log('✅ Generated DAK number:', dakNumber);
      
      setCurrentDakNumber(dakNumber);
      
      // ✅ KEEP the current date if already selected
      const currentDate = form.getFieldValue('EC_DATE'); // FIXED: EC_DATE not ECDATE
      
      form.setFieldsValue({
        orgOrCorresp: '',
        NOMENCLATURE: '',
        DAK_NO: dakNumber,  // FIXED: DAK_NO not DAKNO
        // ✅ Keep the date if already selected
        EC_DATE: currentDate || null,
      });
      
      message.success(`Manual Entry: DAK No ${dakNumber} generated`);
      
    } catch (error) {
      console.error('❌ Error:', error);
      message.error('Error switching to manual mode');
    }
  }}
>
  Manual Entry
</Button>
      <Button
  type={entryMode === 'dakTable' ? 'primary' : 'default'}
  onClick={async () => {
    try {
      // ✅ CHECK: Date must be selected first!
      const selectedDate = form.getFieldValue('EC_DATE'); // FIXED: EC_DATE not ECDATE
      
      if (!selectedDate) {
        // ❌ NO DATE SELECTED - Show error prompt
        message.warning('⚠️ Please select receipt date first!');
        return; // Stop execution
      }
      
      // ✅ DATE IS SELECTED - Proceed with metadata mode
      console.log('📅 Date selected:', selectedDate.format('DD-MM-YYYY'));
      console.log('🔄 Switching to Metadata Table mode');
      
      setEntryMode('dakTable');
      setIsModeSelected(true); // Enable metadata mode
      
      // ✅ FIXED: Convert dayjs to string format for setReceiptDate
      const formattedDate = selectedDate.format('DD-MM-YYYY');
      setReceiptDate(selectedDate); // ✅ CHANGED: Use dayjs object, not string
      
      // Clear only metadata-related fields (keep date!)
      form.setFieldsValue({
        orgOrCorresp: '',
        NOMENCLATURE: '',
        DAK_NO: '', // FIXED: DAK_NO not DAKNO - Will be set when origin is selected
        // ✅ DON'T RESET EC_DATE - Keep the selected date!
      });

      
      setCurrentDakNumber('');
      setSelectedNomenclature('');
      
      message.success('Select origin of correspondence from metadata');
      
    } catch (error) {
      console.error('❌ Error:', error);
      message.error('Failed to switch to metadata mode');
    }
  }}
>
  From Metadata Table
</Button>

    </Space>
  </Form.Item>
)}


            {/* 🔧 FIXED: Origin of Correspondence with robust error handling */}
            {/* <Form.Item
              name="orgOrCorresp"
              label={<span className="form-label"><FileTextOutlined />Origin of Correspondence</span>}
              rules={[{ required: true, message: 'Please enter origin of correspondence' }]}
              className="form-item"
            >
              {entryMode === 'manual' ? (
                <Input 
                  className="input-field" 
                  placeholder="Enter the origin of correspondence" 
                  disabled={!isModeSelected && !isUpdate} 
                  maxLength={500}
                />
              ) : (
                <Select
  placeholder={
    !receiptDate 
      ? 'Please select Date of Receipt first' 
      : loadingNomenData 
        ? 'Loading metadata...' 
        : getFilteredMetadata(receiptDate).length === 0 
          ? 'No metadata found for date' 
          : '🔍 Search origin...'
  }
  showSearch
  optionFilterProp="label"
  onSelect={onOriginSelect}  // ✅ Will receive slno now!
  filterOption={(inputValue, option) => {
    const searchText = inputValue.toLowerCase();
    const optionLabel = option?.label?.toLowerCase() || '';
    return optionLabel.includes(searchText);
  }}
  allowClear
  disabled={!isModeSelected || isUpdate || !receiptDate || loadingNomenData}
  loading={loadingNomenData}
  notFoundContent={
    loadingNomenData 
      ? <Spin size="small" /> 
      : !receiptDate 
        ? 'Please select Date of Receipt first' 
        : 'No metadata found for selected date'
  }
  className="input-field no-padding"
  options={getFilteredMetadata(receiptDate).map((item, index) => ({
    label: `${item.recFrom || 'N/A'} | No: ${item.letterNo || ''} Date: ${item.letterDate ? parseDate(item.letterDate).format('DD-MM-YY') : ''} | ${item.subject || 'N/A'} | ${item.recDate ? parseDate(item.recDate).format('DD-MM-YY') : ''}`,
    value: String(item.slno),  // ✅ USE SLNO AS UNIQUE VALUE!
    key: `metadata-${item.slno || index}`,
  }))}
/>
      )}
            </Form.Item> */}

<Form.Item
              name="orgOrCorresp"
              label={<span className="form-label"><FileTextOutlined />Origin of Correspondence</span>}
              rules={[{ required: true, message: 'Please enter origin of correspondence' }]}
              className="form-item"
            >
              {entryMode === 'manual' ? (
                <Input 
                  className="input-field" 
                  placeholder="Enter the origin of correspondence" 
                  disabled={!isModeSelected && !isUpdate} 
                  maxLength={500}
                />
              ) : (
                <Select
                  placeholder={
                    !receiptDate 
                      ? "Please select Date of Receipt first" 
                      : loadingNomenData
                      ? "Loading metadata..."
                      : getFilteredMetadata().length === 0
                      ? `No metadata found for ${dayjs(receiptDate).format('DD-MM-YY')} and earlier dates`
                      : "Select Origin of Correspondence from Metadata"
                  }
                  showSearch
                  optionFilterProp="children"
                  onChange={onOriginSelect}
                  filterOption={(input, option) => {
                    try {
                      return option?.children?.props?.children?.[0]?.toLowerCase?.().includes(input.toLowerCase()) || false;
                    } catch (error) {
                      console.error('Filter error:', error);
                      return false;
                    }
                  }}
                  allowClear
                  disabled={(!isModeSelected && !isUpdate) || !receiptDate || loadingNomenData}
                  loading={loadingNomenData}
                  notFoundContent={
                    loadingNomenData 
                      ? <Spin size="small" /> 
                      : !receiptDate
                      ? 'Please select Date of Receipt first'
                      : 'No metadata found for selected date range'
                  }
                  className="input-field no-padding"
                >
                  {getFilteredMetadata().map((item, index) => {
                    try {
                      return (
                        <Select.Option 
                          key={`metadata-${item.dakId || index}`} 
                          value={item.displayText}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ flex: 0.2 }}>{item.recFrom || 'Unknown'}</span>
                            <span style={{ flex: 0.2 }}>{item.letterNo || ''}</span>
                            <span style={{ flex: 0.2 }}>{item.letterDate || 'Unknown'}</span>
                            <span style={{ 
                              color: '#666', 
                              fontSize: '12px', 
                              marginLeft: '8px',
                              backgroundColor: '#f5f5f5',
                              padding: '2px 6px',
                              borderRadius: '3px'
                            }}>
                              {item.formattedDate || 'N/A'}
                            </span>
                          </div>
                        </Select.Option>
                      );
                    } catch (error) {
                      console.error('Error rendering option:', item, error);
                      return null;
                    }
                  })}
                </Select>
              )}
            </Form.Item>

            {/* 🔧 ENHANCED: Show date filter info when in metadata mode with user guidance */}
            {!isUpdate && entryMode === 'dakTable' && receiptDate && !loadingNomenData && (
              <Form.Item className="form-item-full-width no-margin-bottom">
                <div style={{
                  padding: '8px 12px',
                  backgroundColor: '#e6f7ff',
                  border: '1px solid #91d5ff',
                  borderRadius: '6px',
                  fontSize: '13px',
                  color: '#096dd9'
                }}>
                  📅 Showing metadata for <strong>{dayjs(receiptDate).format('DD-MM-YYYY')}</strong> and earlier dates only.
                  Found <strong>{getFilteredMetadata().length}</strong> matching records.
                  {getFilteredMetadata().length > 0 && (
                    <div style={{ marginTop: '4px', fontSize: '12px', color: '#722ed1' }}>
                      💡 Selecting an origin will automatically update the receipt date to match the record.
                    </div>
                  )}
                </div>
              </Form.Item>
            )}

            {/* Nomenclature */}
            <Form.Item
              name="NOMENCLATURE"
              label={<span className="form-label"><FileTextOutlined />Nomenclature</span>}
              rules={[{ required: true, message: 'Please enter nomenclature' }]}
              className="form-item"
            >
              {entryMode === 'manual' ? (
                <Input 
                  className="input-field" 
                  placeholder="Enter nomenclature" 
                  disabled={!isModeSelected && !isUpdate} 
                  maxLength={500}
                />
              ) : (
                <Input
                  className="input-field disabled-background"
                  readOnly
                  disabled={!isModeSelected && !isUpdate}
                  placeholder="Auto-filled from selected metadata"
                />
              )}
            </Form.Item>

            {/* Responsible Officer */}
            <Form.Item
              name="RESP_OFFICER"
              label={<span className="form-label"><UserOutlined />Responsible Officer</span>}
              rules={[
                { required: true, message: "Please select Responsible Officer" },
                validateOfficerSelection()
              ]}
              className="form-item"
            >
              <Select
                showSearch
                allowClear
                placeholder="Select a responsible officer"
                options={getFilteredScientistOptions([
                  selectedCoord,
                  ...(selectedMonitors || [])
                ].filter(Boolean), 'RESP_OFFICER')}
                filterOption={(input, option) =>
                  option?.label?.toLowerCase().includes(input.toLowerCase())
                }
                className="input-field no-padding"
                onChange={(value) => {
                  const currentMonitors = form.getFieldValue('MONITORING_OFFICERS') || [];
                  const filteredMonitors = currentMonitors.filter(id => id !== value);
                  if (filteredMonitors.length !== currentMonitors.length) {
                    form.setFieldValue('MONITORING_OFFICERS', filteredMonitors);
                    message.info('Conflicting officers removed from Other Responsible Officers');
                  }
                }}
              />
            </Form.Item>

            {/* Coordinator */}
            <Form.Item
              name="CO_ORD"
              label={<span className="form-label"><UserOutlined />Coordinator</span>}
              rules={[
                { required: true, message: "Please select a Coordinator" },
                validateOfficerSelection()
              ]}
              className="form-item"
            >
              <Select
                showSearch
                allowClear
                placeholder="Select a coordinator"
                options={getFilteredScientistOptions([
                  selectedResp,
                  ...(selectedMonitors || [])
                ].filter(Boolean), 'CO_ORD')}
                filterOption={(input, option) =>
                  option?.label?.toLowerCase().includes(input.toLowerCase())
                }
                className="input-field no-padding"
                onChange={(value) => {
                  const currentMonitors = form.getFieldValue('MONITORING_OFFICERS') || [];
                  const filteredMonitors = currentMonitors.filter(id => id !== value);
                  if (filteredMonitors.length !== currentMonitors.length) {
                    form.setFieldValue('MONITORING_OFFICERS', filteredMonitors);
                    message.info('Conflicting officers removed from Other Responsible Officers');
                  }
                }}
              />
            </Form.Item>

            {/* Probable Date of Completion */}
            <Form.Item
              name="DATE_OF_COMP"
              label={<span className="form-label"><CalendarOutlined />Probable Date of Completion</span>}
              rules={[{ required: true, message: 'Please select the probable date of completion' }]}
              className="form-item"
            >
              <DatePicker
                className="input-field full-width"
                placeholder="Select completion date"
                format="DD-MM-YYYY"
                allowClear={false}
                disabledDate={date => {
                  const ecDate = form.getFieldValue('EC_DATE');
                  if (!ecDate) return false;
                  return date.isBefore(dayjs(ecDate), 'day');
                }}
              />
            </Form.Item>

            {/* Director Remarks */}
            <Form.Item
              name="DIRECTOR_REMARKS"
              label={<span className="form-label"><FileTextOutlined />Director Remarks</span>}
              className="form-item"
            >
              <Input.TextArea
                rows={3}
                placeholder="Enter director remarks..."
                className="input-field"
                maxLength={1000}
                showCount
              />
            </Form.Item>

            {/* Other Responsible Officers */}
            <Form.Item
              name="MONITORING_OFFICERS"
              label={<span className="form-label"><TeamOutlined />Other Responsible Officers</span>}
              className="form-item form-item-wide"
              rules={[validateOfficerSelection()]}
            >
              <Select
                mode="multiple"
                showSearch
                allowClear
                placeholder="Select additional officers"
                options={getFilteredScientistOptions([
                  selectedResp,
                  selectedCoord
                ].filter(Boolean), 'MONITORING_OFFICERS')}
                filterOption={(input, option) =>
                  option?.label?.toLowerCase().includes(input.toLowerCase())
                }
                className="input-field no-padding multiple-select"
                maxTagCount="responsive"
                onChange={(values) => {
                  const filteredValues = (values || []).filter(id => 
                    id !== selectedResp && id !== selectedCoord
                  );
                  if (filteredValues.length !== (values || []).length) {
                    form.setFieldValue('MONITORING_OFFICERS', filteredValues);
                    message.info('Cannot select officers who are already assigned as Responsible Officer or Coordinator');
                  }
                }}
                tagRender={(props) => {
                  const { label, closable, onClose } = props;
                  return (
                    <span className="custom-tag">
                      {label}
                      {closable && (
                        <span className="custom-tag-close" onClick={onClose}>
                          ×
                        </span>
                      )}
                    </span>
                  );
                }}
              />
            </Form.Item>

            {/* 🔧 ENHANCED: Attachment by Director with Immediate Backend File Remove */}
{/* 🔧 ENHANCED: Attachment by Director - PDF ONLY */}
<Form.Item  
  name="DAK_ATTACHEMENT"
  label={<span className="form-label"><UploadOutlined />Attachment by Director (PDF Only)</span>}
  className="form-item"
>
  <div>
    <Upload
      customRequest={customFileUpload}
      showUploadList={false}
      accept=".pdf"  // ✅ CHANGED: PDF only
      className="full-width"
      disabled={uploading || loading}
      beforeUpload={(file) => {
        // ✅ NEW: Check if file is PDF
        const isPdf = file.type === 'application/pdf';
        const hasPdfExtension = file.name.toLowerCase().endsWith('.pdf');
        
        if (!isPdf && !hasPdfExtension) {
          message.error('Only PDF files are allowed!');
          return false;
        }
        
        // ✅ Check file size (keep existing validation)
        const validationErrors = validateFile(file);
        if (validationErrors.length > 0) {
          message.error(validationErrors.join('; '));
          return false;
        }
        
        return true;
      }}
    >
      <Button className="upload-button" loading={uploading} disabled={uploading || loading}>
        <UploadOutlined />
        {uploading ? 'Uploading PDF...' : 'Choose PDF File to Attach'}
      </Button>
    </Upload>


    {/* 🔧 FIXED: Hide upload progress during form submission */}
    {uploading && !loading && (
      <div style={{ marginTop: '12px' }}>
        <Progress 
          percent={uploadProgress} 
          size="small" 
          status={uploadError ? "exception" : "active"}
          showInfo={true}
        />
        <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>
          {uploadStatus}
        </div>
      </div>
    )}

    {/* 🔧 FIXED: Hide upload error during form submission */}
    {uploadError && !loading && (
      <div style={{ 
        marginTop: '12px', 
        padding: '12px', 
        border: '1px solid #ff4d4f', 
        borderRadius: '6px', 
        backgroundColor: '#fff2f0' 
      }}>
        <div style={{ 
          color: '#ff4d4f', 
          fontSize: '14px', 
          fontWeight: '600',
          display: 'flex',
          alignItems: 'center',
          gap: '6px',
          marginBottom: '8px'
        }}>
          <ExclamationCircleOutlined />
          Upload Failed
        </div>
        <div style={{ fontSize: '12px', color: '#a8071a', whiteSpace: 'pre-line' }}>
          {uploadError}
        </div>
        <div style={{ 
          marginTop: '8px', 
          fontSize: '11px', 
          color: '#a8071a',
          fontStyle: 'italic'
        }}>
          💡 The file will be uploaded when you submit the DAK, or you can try uploading again.
        </div>
      </div>
    )}
    
    {/* 🔧 ENHANCED: Existing attachment with immediate backend removal */}
    {isUpdate && existingAttachment && !uploadedFile && !loading && !fileRemoved && (
      <div className="existing-attachment" style={{ marginTop: '12px', padding: '12px', border: '1px solid #d9d9d9', borderRadius: '6px', backgroundColor: '#fafafa' }}>
        <Text strong style={{ color: '#1890ff', marginBottom: '8px', display: 'block' }}>
          📎 Currently Attached File:
        </Text>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FileTextOutlined style={{ color: '#667eea', fontSize: '16px' }} />
          <Text style={{ flex: 1 }}>{existingAttachment.name}</Text>
          <Button 
  size="small"
  icon={<EyeOutlined />}
  onClick={() => {
    if (existingAttachment.path.startsWith('blob:')) {
      // Use DAK-specific endpoint for blob URLs
      const viewUrl = `${BACKEND_BASE_URL}/api/daks/${initialValues?.dakId}/attachment`;
      window.open(viewUrl, '_blank', 'noopener,noreferrer');
    } else {
      // ✅ FIXED: Properly encode each path segment
      const pathSegments = existingAttachment.path.split('/');
      const encodedSegments = pathSegments.map(segment => encodeURIComponent(segment));
      const encodedPath = encodedSegments.join('/');
      
      const viewUrl = `${BACKEND_BASE_URL}/api/files/${encodedPath}`;
      console.log('📂 Opening file:', viewUrl);
      window.open(viewUrl, '_blank', 'noopener,noreferrer');
    }
  }}
>
  View
</Button>
          {/* 🔧 ENHANCED: Remove File Button with immediate backend call */}
          <Popconfirm
            title="Remove File"
            description="Are you sure you want to permanently remove this file attachment? This action cannot be undone."
            onConfirm={confirmRemoveFile}
            okText="Yes, Remove"
            cancelText="Cancel"
            okType="danger"
            placement="topRight"
          >
            <Button 
              size="small" 
              danger
              icon={<DeleteOutlined />}
              title="Remove File"
              loading={removingFile}
              disabled={removingFile}
            >
              {removingFile ? 'Removing...' : 'Remove'}
            </Button>
          </Popconfirm>
        </div>
      </div>
    )}

    {/* 🆕 Show message when file is removed */}
    {isUpdate && fileRemoved && !uploadedFile && !loading && (
      <div style={{
        marginTop: '12px', 
        padding: '12px', 
        border: '1px solid #52c41a', 
        borderRadius: '6px', 
        backgroundColor: '#f6ffed'
      }}>
        <Text style={{ color: '#389e0d', fontWeight: '600' }}>
          ✅ File Removed Successfully
        </Text>
        <div style={{ color: '#237804', fontSize: '12px', marginTop: '4px' }}>
          The file attachment has been permanently removed from the backend. You can upload a new file if needed.
        </div>
      </div>
    )}
    
    {/* ✅ ENHANCED: Uploaded file preview with REMOVE button */}
{uploadedFile && !uploadError && !loading && (
  <div
    className="file-preview"
    style={{
      marginTop: '12px',
      padding: '12px',
      border: '2px solid #52c41a',
      borderRadius: '6px',
      backgroundColor: '#f6ffed',
      position: 'relative', // ✅ ADDED for positioning remove button
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
      <FileTextOutlined style={{ color: '#52c41a', fontSize: '18px' }} />
      <div style={{ flex: 1 }}>
        <Text strong style={{ color: '#52c41a' }}>
          {uploadedFilePath
            ? 'File uploaded successfully!'
            : isUpdate
            ? 'New file selected'
            : 'File ready to upload'}
        </Text>
        <div style={{ color: '#666', fontSize: '13px' }}>
          {uploadedFile.name}
          {uploadedFile.size && ` • ${(uploadedFile.size / 1024).toFixed(1)} KB`}
          {' • Ready'}
        </div>
        {uploadedFilePath && (
          <div style={{ color: '#52c41a', fontSize: '11px', marginTop: '2px' }}>
            Server path: {uploadedFilePath}
          </div>
        )}
      </div>
      
      {/* ✅ NEW: Remove/Cancel Button with Cross Icon */}
      <Popconfirm
        title="Remove File"
        description="Are you sure you want to remove this file? You can upload a new one."
        onConfirm={() => {
          console.log('🗑️ User removed uploaded file');
          
          // Clear the uploaded file
          setUploadedFile(null);
          setFileUrl('');
          setUploadedFilePath('');
          setUploadError(null);
          setUploadProgress(0);
          setUploadStatus('');
          
          // Clear form field
          form.setFieldsValue({ DAKATTACHEMENT: null });
          
          message.success('File removed successfully. You can upload a new file.');
        }}
        okText="Yes, Remove"
        cancelText="Cancel"
        okType="danger"
        placement="topRight"
      >
        <Button
          size="small"
          danger
          icon={<DeleteOutlined />}
          style={{
            position: 'absolute',
            top: '8px',
            right: '8px',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
          title="Remove file"
        >
          Remove
        </Button>
      </Popconfirm>
    </div>
  </div>
)}
  </div>
</Form.Item>


            {/* Submit / Cancel buttons */}
            <div className="form-actions-container">
              <div className="button-group">
                {isViewMode ? (
  // 👁️ View Mode (Completed DAK) → Only Close button visible
  <Button
    size="large"
    onClick={() => {
      form.resetFields();
      setUploadedFile(null);
      setUploadError(null);
      setUploadProgress(0);
      setUploadStatus('');
      setUploadedFilePath('');
      setFileRemoved(false);
      closeModal();
      setEntryMode('manual');
      setIsModeSelected(false);
    }}
    className="secondary-button"
  >
    Close
  </Button>
) : (
  // ✏️ Edit / Add Mode → Cancel + Submit buttons
  <>
    <Button
      size="large"
      onClick={() => {
        form.resetFields();
        setUploadedFile(null);
        setUploadError(null);
        setUploadProgress(0);
        setUploadStatus('');
        setUploadedFilePath('');
        setFileRemoved(false);
        closeModal();
        setEntryMode('manual');
        setIsModeSelected(false);
      }}
      className="secondary-button"
      disabled={loading}
    >
      Cancel
    </Button>
    <Button
      type="primary"
      size="large"
      htmlType="submit"
      className="primary-button"
      loading={loading}
      disabled={loading || uploading}
    >
      {isUpdate ? '🔄 Update DAK' : '✨ Submit DAK'}
    </Button>
  </>
)}
              </div>
            </div>
          </Form>
        </Spin>
      </div>
    </Modal>
  );
}
