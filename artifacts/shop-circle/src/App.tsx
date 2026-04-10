import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/hooks/use-auth";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import NotFound from "@/pages/not-found";

// Pages
import { Home } from "@/pages/Home";
import { Services } from "@/pages/Services";
import { ServiceDetail } from "@/pages/ServiceDetail";
import { Login } from "@/pages/auth/Login";
import { Register } from "@/pages/auth/Register";

// User Pages
import { UserDashboard } from "@/pages/dashboard/UserDashboard";
import { BookingDetail } from "@/pages/dashboard/BookingDetail";

// Vendor Pages
import { VendorDashboard } from "@/pages/vendor/VendorDashboard";
import { VendorServices } from "@/pages/vendor/VendorServices";
import { CreateService } from "@/pages/vendor/CreateService";
import { VendorEditService } from "@/pages/vendor/VendorEditService";
import { VendorBookings } from "@/pages/vendor/VendorBookings";

// Admin Pages
import { AdminDashboard } from "@/pages/admin/AdminDashboard";
import { AdminUsers } from "@/pages/admin/AdminUsers";
import { AdminServices } from "@/pages/admin/AdminServices";
import { AdminTransactions } from "@/pages/admin/AdminTransactions";

const queryClient = new QueryClient();

function Router() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Navbar />
      <div className="flex-1 flex">
        <Switch>
          {/* Public routes */}
          <Route path="/" component={Home} />
          <Route path="/services" component={Services} />
          <Route path="/services/:id" component={ServiceDetail} />
          <Route path="/login" component={Login} />
          <Route path="/register" component={Register} />
          
          {/* Authenticated routes */}
          <Route path="/dashboard*">
            {() => (
              <>
                <Sidebar />
                <Switch>
                  <Route path="/dashboard" component={UserDashboard} />
                  <Route path="/dashboard/bookings/:id" component={BookingDetail} />
                </Switch>
              </>
            )}
          </Route>
          
          <Route path="/vendor*">
            {() => (
              <>
                <Sidebar />
                <Switch>
                  <Route path="/vendor" component={VendorDashboard} />
                  <Route path="/vendor/services" component={VendorServices} />
                  <Route path="/vendor/services/new" component={CreateService} />
                  <Route path="/vendor/services/:id/edit" component={VendorEditService} />
                  <Route path="/vendor/bookings" component={VendorBookings} />
                </Switch>
              </>
            )}
          </Route>

          <Route path="/admin*">
            {() => (
              <>
                <Sidebar />
                <Switch>
                  <Route path="/admin" component={AdminDashboard} />
                  <Route path="/admin/users" component={AdminUsers} />
                  <Route path="/admin/services" component={AdminServices} />
                  <Route path="/admin/transactions" component={AdminTransactions} />
                </Switch>
              </>
            )}
          </Route>

          <Route component={NotFound} />
        </Switch>
      </div>
    </div>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
          <AuthProvider>
            <Router />
          </AuthProvider>
        </WouterRouter>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
