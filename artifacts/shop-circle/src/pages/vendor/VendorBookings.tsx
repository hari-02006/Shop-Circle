import { useListVendorBookings, useUpdateBookingStatus, getListVendorBookingsQueryKey } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Check, X, Play } from "lucide-react";

export function VendorBookings() {
  const { data: bookings, isLoading } = useListVendorBookings();
  const updateStatus = useUpdateBookingStatus();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const handleUpdateStatus = (bookingId: string, status: "confirmed"|"completed"|"cancelled"|"rejected") => {
    updateStatus.mutate(
      { bookingId, data: { status } },
      {
        onSuccess: () => {
          toast({ title: `Booking ${status}` });
          queryClient.invalidateQueries({ queryKey: getListVendorBookingsQueryKey() });
        },
        onError: (err) => {
          toast({ title: "Update failed", description: err.message, variant: "destructive" });
        }
      }
    );
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending": return <Badge variant="outline" className="text-yellow-500 border-yellow-500/50">Pending</Badge>;
      case "confirmed": return <Badge variant="outline" className="text-blue-500 border-blue-500/50">Confirmed</Badge>;
      case "completed": return <Badge variant="outline" className="text-green-500 border-green-500/50">Completed</Badge>;
      case "cancelled":
      case "rejected": return <Badge variant="outline" className="text-red-500 border-red-500/50 capitalize">{status}</Badge>;
      default: return <Badge>{status}</Badge>;
    }
  };

  return (
    <div className="flex-1 p-8 pt-6">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-3xl font-bold tracking-tight">Booking Management</h2>
      </div>

      <div className="border rounded-md bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Service</TableHead>
              <TableHead>Dates</TableHead>
              <TableHead>Amount</TableHead>
              <TableHead>Payment</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              <TableRow><TableCell colSpan={7} className="text-center py-8">Loading...</TableCell></TableRow>
            ) : bookings && bookings.length > 0 ? (
              bookings.map((booking) => (
                <TableRow key={booking.id}>
                  <TableCell className="font-medium">
                    {booking.userName}
                    <div className="text-xs text-muted-foreground font-normal">{booking.userEmail}</div>
                  </TableCell>
                  <TableCell>
                    {booking.serviceName}
                    <div className="text-xs text-muted-foreground capitalize">{booking.serviceCategory}</div>
                  </TableCell>
                  <TableCell>
                    <div className="text-sm">
                      {format(new Date(booking.startDate), "MMM d")} - {format(new Date(booking.endDate), "MMM d, yyyy")}
                    </div>
                  </TableCell>
                  <TableCell className="font-medium">${booking.totalAmount}</TableCell>
                  <TableCell>
                    <Badge variant={booking.paymentStatus === 'paid' ? 'default' : 'secondary'} className="capitalize text-xs">
                      {booking.paymentStatus}
                    </Badge>
                  </TableCell>
                  <TableCell>{getStatusBadge(booking.status)}</TableCell>
                  <TableCell className="text-right">
                    {booking.status === "pending" && (
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" className="h-8 w-8 p-0 text-green-600 border-green-600 hover:bg-green-50" onClick={() => handleUpdateStatus(booking.id, "confirmed")}>
                          <Check className="h-4 w-4" />
                        </Button>
                        <Button size="sm" variant="outline" className="h-8 w-8 p-0 text-red-600 border-red-600 hover:bg-red-50" onClick={() => handleUpdateStatus(booking.id, "rejected")}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    )}
                    {booking.status === "confirmed" && booking.paymentStatus === "paid" && (
                      <Button size="sm" variant="outline" className="h-8 border-primary text-primary hover:bg-primary/10" onClick={() => handleUpdateStatus(booking.id, "completed")}>
                        Mark Completed
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow><TableCell colSpan={7} className="text-center py-8 text-muted-foreground">No bookings found</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
