import { useParams } from "wouter";
import { useGetBooking, useInitiatePayment, useConfirmPayment } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Calendar, MapPin, User, FileText, ShoppingBag, CreditCard } from "lucide-react";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { getGetBookingQueryKey } from "@workspace/api-client-react";

export function BookingDetail() {
  const { id } = useParams();
  const { data: booking, isLoading } = useGetBooking(id!);
  const initiatePayment = useInitiatePayment();
  const confirmPayment = useConfirmPayment();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);

  if (isLoading) return <div className="p-8">Loading booking...</div>;
  if (!booking) return <div className="p-8">Booking not found</div>;

  const handlePayment = () => {
    initiatePayment.mutate(
      { data: { bookingId: booking.id, paymentMethod: "card" } },
      {
        onSuccess: (paymentSession) => {
          confirmPayment.mutate(
            {
              data: {
                paymentId: paymentSession.paymentId,
                transactionId: "TXN_" + Date.now(),
              },
            },
            {
              onSuccess: () => {
                toast({ title: "Payment successful", description: "Your booking is now paid." });
                setIsPaymentOpen(false);
                queryClient.invalidateQueries({ queryKey: getGetBookingQueryKey(id!) });
              },
              onError: (err) => {
                toast({ title: "Payment failed", description: err.message, variant: "destructive" });
              }
            }
          );
        },
        onError: (err) => {
          toast({ title: "Payment initiation failed", description: err.message, variant: "destructive" });
        }
      }
    );
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "pending": return "bg-yellow-500/10 text-yellow-500 border-yellow-500/20";
      case "confirmed": return "bg-blue-500/10 text-blue-500 border-blue-500/20";
      case "completed": return "bg-green-500/10 text-green-500 border-green-500/20";
      case "cancelled":
      case "rejected": return "bg-red-500/10 text-red-500 border-red-500/20";
      default: return "";
    }
  };

  return (
    <div className="flex-1 p-8 pt-6 max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-8">
        <h2 className="text-3xl font-bold tracking-tight">Booking Details</h2>
        <div className="flex gap-2">
          <Badge variant="outline" className={getStatusColor(booking.status)}>
            Status: {booking.status}
          </Badge>
          <Badge variant={booking.paymentStatus === 'paid' ? 'default' : 'secondary'}>
            Payment: {booking.paymentStatus}
          </Badge>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <div className="md:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5 text-primary" />
                Service Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-4">
                {booking.serviceImageUrl ? (
                  <img src={booking.serviceImageUrl} alt={booking.serviceName} className="w-24 h-24 object-cover rounded-md" />
                ) : (
                  <div className="w-24 h-24 bg-muted rounded-md flex items-center justify-center text-xs text-muted-foreground">No image</div>
                )}
                <div>
                  <h3 className="font-semibold text-lg">{booking.serviceName}</h3>
                  <p className="text-muted-foreground capitalize">{booking.serviceCategory}</p>
                  <p className="text-sm mt-2 font-medium">Provided by: {booking.vendorName}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" />
                Booking Details
              </CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label className="text-muted-foreground">Start Date</Label>
                <p className="font-medium">{format(new Date(booking.startDate), "MMMM d, yyyy")}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">End Date</Label>
                <p className="font-medium">{format(new Date(booking.endDate), "MMMM d, yyyy")}</p>
              </div>
              <div>
                <Label className="text-muted-foreground">Quantity</Label>
                <p className="font-medium">{booking.quantity}</p>
              </div>
              <div className="sm:col-span-2">
                <Label className="text-muted-foreground flex items-center gap-2"><FileText className="h-4 w-4" /> Notes</Label>
                <p className="font-medium mt-1 bg-muted/50 p-3 rounded-md min-h-[60px]">
                  {booking.notes || "No additional notes provided."}
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5 text-primary" />
                Payment Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex justify-between items-center py-2 border-b">
                <span className="text-muted-foreground">Total Amount</span>
                <span className="font-bold text-2xl">${booking.totalAmount}</span>
              </div>
              
              {booking.status === 'confirmed' && booking.paymentStatus === 'unpaid' ? (
                <Dialog open={isPaymentOpen} onOpenChange={setIsPaymentOpen}>
                  <DialogTrigger asChild>
                    <Button className="w-full mt-4" size="lg">Pay Now</Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-[425px]">
                    <DialogHeader>
                      <DialogTitle>Complete Payment</DialogTitle>
                      <DialogDescription>
                        Enter your card details to pay ${booking.totalAmount} for your booking.
                      </DialogDescription>
                    </DialogHeader>
                    <div className="grid gap-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Name on Card</Label>
                        <Input id="name" placeholder="John Doe" />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="card">Card Number</Label>
                        <Input id="card" placeholder="0000 0000 0000 0000" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label htmlFor="expiry">Expiry Date</Label>
                          <Input id="expiry" placeholder="MM/YY" />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor="cvv">CVV</Label>
                          <Input id="cvv" placeholder="123" />
                        </div>
                      </div>
                    </div>
                    <Button 
                      onClick={handlePayment} 
                      className="w-full"
                      disabled={initiatePayment.isPending || confirmPayment.isPending}
                    >
                      {initiatePayment.isPending || confirmPayment.isPending ? "Processing..." : `Simulate Payment ($${booking.totalAmount})`}
                    </Button>
                  </DialogContent>
                </Dialog>
              ) : booking.paymentStatus === 'paid' ? (
                <div className="bg-green-500/10 text-green-600 p-3 rounded-md text-center font-medium">
                  Payment Completed
                </div>
              ) : (
                <div className="text-sm text-center text-muted-foreground mt-4">
                  Payment is not available until the vendor confirms this booking.
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
