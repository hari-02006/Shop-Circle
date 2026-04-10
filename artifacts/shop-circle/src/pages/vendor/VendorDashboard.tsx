import { useGetVendorDashboard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, ShoppingBag, Calendar, CheckCircle2, Clock, CheckCircle } from "lucide-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";

export function VendorDashboard() {
  const { data: dashboard, isLoading } = useGetVendorDashboard();

  if (isLoading) {
    return <div className="p-8">Loading dashboard...</div>;
  }

  if (!dashboard) return null;

  return (
    <div className="flex-1 p-8 pt-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-3xl font-bold tracking-tight">Vendor Overview</h2>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${dashboard.totalRevenue}</div>
            <p className="text-xs text-muted-foreground">
              ${dashboard.monthlyRevenue} this month
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Bookings</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard.totalBookings}</div>
            <p className="text-xs text-muted-foreground flex gap-2 mt-1">
              <span className="text-yellow-500">{dashboard.pendingBookings} pending</span>
              <span className="text-blue-500">{dashboard.confirmedBookings} confirmed</span>
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Services</CardTitle>
            <ShoppingBag className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard.activeServices}</div>
            <p className="text-xs text-muted-foreground">
              out of {dashboard.totalServices} total
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed Bookings</CardTitle>
            <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard.completedBookings}</div>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Recent Bookings</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboard.recentBookings && dashboard.recentBookings.length > 0 ? (
                dashboard.recentBookings.map(booking => (
                  <div key={booking.id} className="flex items-center justify-between border-b pb-4 last:border-0 last:pb-0">
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">{booking.serviceName}</p>
                      <p className="text-sm text-muted-foreground">
                        {booking.userName} • {format(new Date(booking.startDate), "MMM d")}
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="font-medium">${booking.totalAmount}</div>
                      <Badge variant="outline" className={
                        booking.status === 'pending' ? 'text-yellow-500 border-yellow-500/50' : 
                        booking.status === 'confirmed' ? 'text-blue-500 border-blue-500/50' : 
                        'text-green-500 border-green-500/50'
                      }>
                        {booking.status}
                      </Badge>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-sm text-muted-foreground text-center py-4">No recent bookings</div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
