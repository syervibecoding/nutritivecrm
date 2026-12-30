import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Outlet } from "react-router-dom";
import { AuthProvider } from "@/contexts/AuthContext";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { AppLayout } from "@/components/AppLayout";
import { SubscriptionGate } from "@/components/SubscriptionGate";

import Landing from "./pages/Landing";
import Reservations from "./pages/Reservations";
import ReservationPublic from "./pages/ReservationPublic";
import { EntryRedirect } from "./components/EntryRedirect";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import Index from "./pages/Index";
import MasterDashboard from "./pages/MasterDashboard";
import Patients from "./pages/Patients";
import PatientDetail from "./pages/PatientDetail";
import NewPatient from "./pages/NewPatient";
import AnthropometryEditor from "./pages/AnthropometryEditor";
import EnergyEditor from "./pages/EnergyEditor";
import MealPlanEditor from "./pages/MealPlanEditor";
import Foods from "./pages/Foods";
import DocumentEditor from "./pages/DocumentEditor";
import Consultorio from "./pages/Consultorio";
import QuestionnaireEditor from "./pages/QuestionnaireEditor";
import PregnancyEditor from "./pages/PregnancyEditor";
import PatientPortal from "./pages/PatientPortal";
import FoodDiary from "./pages/FoodDiary";
import Recipes from "./pages/Recipes";
import RecipeEditor from "./pages/RecipeEditor";
import Packages from "./pages/Packages";
import Messages from "./pages/Messages";
import Agenda from "./pages/Agenda";
import CycleSettings from "./pages/CycleSettings";
import Assinatura from "./pages/Assinatura";
import Appearance from "./pages/Appearance";
import NotFound from "./pages/NotFound";


const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <ThemeProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/entrar" element={<ProtectedRoute><EntryRedirect /></ProtectedRoute>} />
            <Route path="/reservar/:token" element={<ReservationPublic />} />
            <Route path="/p/:token" element={<PatientPortal />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route path="/assinatura" element={<ProtectedRoute><Assinatura /></ProtectedRoute>} />
            <Route element={<ProtectedRoute><AppLayout /></ProtectedRoute>}>
              <Route path="/reservas" element={<Reservations />} />
              <Route element={<SubscriptionGate><Outlet /></SubscriptionGate>}>

              <Route path="/dashboard" element={<Index />} />
              <Route path="/master" element={<MasterDashboard />} />
              <Route path="/agenda" element={<Agenda />} />
              <Route path="/pacientes" element={<Patients />} />
              <Route path="/pacientes/:id" element={<PatientDetail />} />
              <Route path="/pacientes/:id/antropometria/:assessmentId" element={<AnthropometryEditor />} />
              <Route path="/pacientes/:id/calculo/:calculationId" element={<EnergyEditor />} />
              <Route path="/pacientes/:id/plano/:planId" element={<MealPlanEditor />} />
              <Route path="/alimentos" element={<Foods />} />
              <Route path="/diario" element={<FoodDiary />} />
              <Route path="/receitas" element={<Recipes />} />
              <Route path="/receitas/:recipeId" element={<RecipeEditor />} />
              <Route path="/pacientes/:id/documento/:docId" element={<DocumentEditor />} />
              <Route path="/consultorio" element={<Consultorio />} />
              <Route path="/pacientes/:id/questionario/:responseId" element={<QuestionnaireEditor />} />
              <Route path="/pacientes/:id/gestacao/:pregnancyId" element={<PregnancyEditor />} />
              <Route path="/novo-paciente" element={<NewPatient />} />
              <Route path="/pacotes" element={<Packages />} />
              <Route path="/mensagens" element={<Messages />} />
              <Route path="/configuracoes/ciclo" element={<CycleSettings />} />
              <Route path="/aparencia" element={<Appearance />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
      </ThemeProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
