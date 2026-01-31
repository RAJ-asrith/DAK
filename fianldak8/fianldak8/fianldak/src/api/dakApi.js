import axios from 'axios';

// ✅ Base URL of your Spring Boot backend
const BASE_URL = 'http://localhost:8080/api';

// ✅ DAK-related endpoints
const DAK_API = `${BASE_URL}/daks`;
const SCIENTIST_API = `${BASE_URL}/scientists`;
const METADATA_API = `${BASE_URL}/metadata`; // Updated from dak-metadata to metadata
const DAK_METADATA_API = `${BASE_URL}/dak-metadata`; // For the dropdown functionality

// 📥 Get all DAKs
export const fetchDaks = () => axios.get(DAK_API);

// 📥 Get a DAK by ID
export const fetchDakById = (id) => axios.get(`${DAK_API}/${id}`);

// ➕ Create a new DAK
export const createDak = (data) => axios.post(DAK_API, data);

// 🛠️ Update DAK by ID
export const updateDak = (id, data) => axios.put(`${DAK_API}/${id}`, data);

// 🗑️ Delete DAK by ID
export const deleteDak = (id) => axios.delete(`${DAK_API}/${id}`);

// 📥 Fetch scientists (for dropdowns)
export const fetchScientists = () => axios.get(SCIENTIST_API);

// 📥 Get DAK metadata for dropdown (from DakController)
export const fetchDakMetadata = () => axios.get(DAK_METADATA_API);

// 📥 Get all DakMetadata entries (from DakMetadataController)
export const fetchAllMetadata = () => axios.get(METADATA_API);

// 📥 Get metadata count (from DakMetadataController)
export const fetchMetadataCount = () => axios.get(`${METADATA_API}/count`);

// 📥 Test native query (from DakMetadataController)
export const testNativeQuery = () => axios.get(`${METADATA_API}/test-native`);

// 📥 Get database user info (from DakMetadataController)
export const getDatabaseUser = () => axios.get(`${METADATA_API}/whoami`);

// 📥 Get a single DakMetadata by ID (if needed)
export const fetchMetadataById = (id) => axios.get(`${METADATA_API}/${id}`);
