import { useState } from "react";
import { useParams, useLocation } from "wouter";
import { useGetService, useCreateBooking } from "@workspace/api-client-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Calendar as CalendarIcon, MapPin, Star, Clock, Info } from "lucide-react";
import { motion } from "framer-motion";
import { addDays, format, differenceInDays } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export function ServiceDetail() {
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const { user } = useAuth();
  const { toast } = useToast();
  
  const { data: service, isLoading } = useGetService(id!);
  const createBooking = useCreateBooking();

  const [date, setDate] = useState<{ from: Date; to?: Date } | undefined>({
    from: new Date(),
    to: addDays(new Date(), 3),
  });
  const [quantity, setQuantity] = useState(1);
  const [notes, setNotes] = useState("");

  if (isLoading) {
    return <div className="container py-10 px-4 animate-pulse">Loading...</div>;
  }

  if (!service) {
    return <div className="container py-10 px-4">Service not found</div>;
  }

  const handleBooking = () => {
    if (!user) {
      toast({ title: "Login required", description: "Please login to book this service." });
      setLocation("/login");
      return;
    }
    
    if (!date?.from || !date?.to) {
      toast({ title: "Dates required", description: "Please select start and end dates.", variant: "destructive" });
      return;
    }

    createBooking.mutate(
      {
        data: {
          serviceId: service.id,
          startDate: date.from.toISOString(),
          endDate: date.to.toISOString(),
          quantity,
          notes,
        }
      },
      {
        onSuccess: (booking) => {
          toast({ title: "Booking successful!", description: "Your booking has been created." });
          setLocation(`/dashboard/bookings/${booking.id}`);
        },
        onError: (err) => {
          toast({ title: "Booking failed", description: err.message, variant: "destructive" });
        }
      }
    );
  };

  const days = date?.from && date?.to ? differenceInDays(date.to, date.from) : 0;
  const totalAmount = service.price * quantity * (days > 0 ? days : 1);

  return (
    <div className="container py-10 px-4 md:px-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        <div className="md:col-span-2 space-y-6">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {service.imageUrl ? (
              <img src={service.imageUrl} alt={service.title} className="w-full h-[400px] object-cover rounded-xl" />
            ) : (
              <div className="w-full h-[400px] bg-muted rounded-xl flex items-center justify-center">No image</div>
            )}
          </motion.div>
          
          <div>
            <div className="flex justify-between items-start">
              <h1 className="text-3xl font-bold">{service.title}</h1>
              <Badge className="capitalize text-lg py-1">{service.category}</Badge>
            </div>
            
            <div className="flex items-center gap-4 mt-4 text-muted-foreground">
              <span className="flex items-center"><Star className="w-4 h-4 mr-1 text-yellow-500" /> {service.rating?.toFixed(1) || 'New'} ({service.reviewCount} reviews)</span>
              <span className="flex items-center"><MapPin className="w-4 h-4 mr-1" /> {service.location}</span>
              <span className="flex items-center"><Info className="w-4 h-4 mr-1" /> {service.vendorName}</span>
            </div>
          </div>
          
          <Separator />
          
          <div>
            <h2 className="text-xl font-semibold mb-2">About this service</h2>
            <p className="text-muted-foreground whitespace-pre-wrap">{service.description}</p>
          </div>
        </div>
        
        <div>
          <Card className="sticky top-24">
            <CardContent className="p-6 space-y-6">
              <div className="text-2xl font-bold">
                ${service.price} <span className="text-sm text-muted-foreground font-normal">/{service.priceUnit.replace('per_', '')}</span>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Dates</label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        id="date"
                        variant={"outline"}
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !date && "text-muted-foreground"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date?.from ? (
                          date.to ? (
                            <>
                              {format(date.from, "LLL dd, y")} -{" "}
                              {format(date.to, "LLL dd, y")}
                            </>
                          ) : (
                            format(date.from, "LLL dd, y")
                          )
                        ) : (
                          <span>Pick a date</span>
                        )}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        initialFocus
                        mode="range"
                        defaultMonth={date?.from}
                        selected={date}
                        onSelect={setDate as any}
                        numberOfMonths={2}
                      />
                    </PopoverContent>
                  </Popover>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Quantity</label>
                  <Input 
                    type="number" 
                    min={1} 
                    value={quantity} 
                    onChange={(e) => setQuantity(Number(e.target.value))} 
                  />
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Notes (optional)</label>
                  <Textarea 
                    placeholder="Any special requests?" 
                    value={notes} 
                    onChange={(e) => setNotes(e.target.value)} 
                  />
                </div>
              </div>
              
              <Separator />
              
              <div className="flex justify-between font-semibold">
                <span>Total</span>
                <span>${totalAmount}</span>
              </div>
              
              <Button 
                className="w-full" 
                size="lg" 
                onClick={handleBooking}
                disabled={createBooking.isPending}
              >
                {createBooking.isPending ? "Booking..." : "Book Now"}
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
