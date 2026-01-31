import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Login from "./pages/LoginPage";
import UserDashboard from "./pages/UserDashboard";
import DirectorDashboard from "./pages/DirectorDashboard";
import 'antd/dist/reset.css';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/dashboard" element={<UserDashboard />} />
        <Route path="/director-dashboard" element={<DirectorDashboard />} />
      </Routes>
    </Router>
  );
}

export default App;
