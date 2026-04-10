import { useListBookings } from "@workspace/api-client-react";
import { Link } from "wouter";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Calendar, ShoppingBag } from "lucide-react";

export function UserDashboard() {
  const { data: bookings, isLoading } = useListBookings();

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-500/10 text-yellow-500 hover:bg-yellow-500/20 border-yellow-500/20";
      case "confirmed": return "bg-blue-500/10 text-blue-500 hover:bg-blue-500/20 border-blue-500/20";
      case "completed": return "bg-green-500/10 text-green-500 hover:bg-green-500/20 border-green-500/20";
      case "cancelled":
      case "rejected": return "bg-red-500/10 text-red-500 hover:bg-red-500/20 border-red-500/20";
      default: return "";
    }
  };

  return (
    <div className="flex-1 p-8 pt-6">
      <div className="flex items-center justify-between space-y-2 mb-8">
        <h2 className="text-3xl font-bold tracking-tight">My Bookings</h2>
      </div>

      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map(i => <div key={i} className="h-48 bg-muted animate-pulse rounded-xl" />)}
        </div>
      ) : bookings && bookings.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {bookings.map(booking => (
            <Link key={booking.id} href={`/dashboard/bookings/${booking.id}`}>
              <Card className="hover:border-primary/50 transition-colors cursor-pointer h-full">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <CardTitle className="text-lg line-clamp-1">{booking.serviceName}</CardTitle>
                    <Badge variant="outline" className={getStatusColor(booking.status)}>
                      {booking.status}
                    </Badge>
                  </div>
                  <div className="text-sm text-muted-foreground capitalize flex items-center gap-1">
                    <ShoppingBag className="h-3 w-3" /> {booking.serviceCategory}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>
                        {format(new Date(booking.startDate), "MMM d, yyyy")}
                        {booking.startDate !== booking.endDate && ` - ${format(new Date(booking.endDate), "MMM d, yyyy")}`}
                      </span>
                    </div>
                    <div className="flex justify-between items-center pt-2 border-t">
                      <span className="font-medium">Total</span>
                      <span className="font-bold text-lg">${booking.totalAmount}</span>
                    </div>
                    {booking.paymentStatus === 'unpaid' && booking.status === 'confirmed' && (
                      <Badge variant="destructive" className="w-full justify-center">Payment Required</Badge>
                    )}
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      ) : (
        <Card className="flex flex-col items-center justify-center py-12">
          <Calendar className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-medium">No bookings yet</h3>
          <p className="text-muted-foreground mb-4">You haven't booked any services.</p>
          <Link href="/services">
            <Badge className="px-4 py-2 cursor-pointer hover:bg-primary/90 text-sm">Browse Services</Badge>
          </Link>
        </Card>
      )}
    </div>
  );
}
