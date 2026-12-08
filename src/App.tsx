
import { Routes, Route } from "react-router-dom";

import DepartmentLayout from "./layouts/DepartmentLayout";

import Dashboard from "./pages/dashboard";
import Students from "./pages/Students";
import Staff from "./pages/Staff";
import Requests from "./pages/Requests";
import Login from "./pages/login";

import PublicRoute from "./components/PublicRoute";

function App() {
  return (
    <Routes>
      <Route element={<PublicRoute />}>
        <Route path="/login" element={<Login />} />
      </Route>
        <Route element={<DepartmentLayout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/students" element={<Students />} />
          <Route path="/staff" element={<Staff />} />
          <Route path="/requests" element={<Requests />} />
        </Route>

    </Routes>
  );
}

export default App;
